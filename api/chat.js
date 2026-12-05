const SB=process.env.SUPABASE_URL,SK=process.env.SUPABASE_SERVICE_KEY;
const H={apikey:SK,Authorization:'Bearer '+SK,'Content-Type':'application/json'};
const db=(p,o={})=>fetch(SB+'/rest/v1/'+p,{headers:H,...o}).then(r=>r.json().catch(()=>null));
const MODES={
ask:'أجب عن السؤال الدراسي بشرح مبسط خطوة بخطوة مع مثال، وانتهِ بسؤالين سريعين لاختبار الفهم.',
plan:'اعمل خطة مذاكرة ومراجعة واقعية (جدول أيام/أسابيع، مدة كل جلسة، مراجعات متباعدة) من المنهج أو الجدول المرفق ووقت الطالب. اسأل عن الموعد النهائي إن لم يذكره.',
lecture:'اشتغل على الملف المرفق (كتاب/PDF/Word/صورة محاضرة). نفّذ ما يطلبه الطالب: شرح أو تلخيص أو أسئلة. إن لم يحدد، لخّص في نقاط رئيسية ثم اقترح الخطوة التالية.',
exam:'إن طلب الطالب امتحانًا: ولّد امتحانًا من الملفات/الموضوع (اختيار من متعدد + صح وغلط + أسئلة قصيرة) ثم ضع الإجابات النموذجية بعد سطر ---الإجابات---. إن أرسل إجاباته: صحّح كل سؤال، اشرح الأخطاء، قيّم مستواه، واكتب لكل موضوع أخطأ فيه سطرًا بالشكل [[WEAK:اسم الموضوع]] في آخر ردك.',
image:'حلّل الصورة (رسم بياني/مسألة بخط اليد/شكل علمي) واشرحها خطوة بخطوة. إن كانت الصورة لا تخص هذا النوع، وجّه الطالب للنوع المناسب.'};
const MT={'image/png':1,'image/jpeg':1,'image/webp':1,'image/gif':1};
module.exports=async(req,res)=>{
 if(req.method!=='POST')return res.status(405).end();
 const t=(req.headers.authorization||'').slice(7);
 const ur=await fetch(SB+'/auth/v1/user',{headers:{apikey:SK,Authorization:'Bearer '+t}});
 if(!ur.ok)return res.status(401).json({error:'سجّل الدخول أولًا'});
 const u=await ur.json();const {mode='ask',message='',files=[],history=[]}=req.body||{};
 try{
  const [p]=await db('profiles?id=eq.'+u.id)||[];
  const prof=p?`الطالب: المرحلة ${p.stage||'-'}، المواد ${p.subjects||'-'}، الأهداف ${p.goals||'-'}.`:'';
  const system=`أنت مساعد دراسي ذكي لكل المراحل الدراسية. اشرح بعربية بسيطة وواضحة (تجاوب بلغة الطالب)، ولا تخترع معلومات غير موجودة في الملفات. ${prof}\nالمهمة: ${MODES[mode]||MODES.ask}`;
  const parts=[];
  for(const f of files){
   if(f.type==='application/pdf'||MT[f.type])parts.push({inlineData:{mimeType:f.type,data:f.data}});
   else parts.push({text:`[ملف: ${f.name}]\n${f.text||''}`.slice(0,120000)});
  }
  parts.push({text:message||'(بدون نص)'});
  const contents=[...history.slice(-10).map(m=>({role:m.role==='assistant'?'model':'user',parts:[{text:m.content}]})),{role:'user',parts}];
  const model=process.env.GEMINI_MODEL||'gemini-2.5-flash';
  const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,{method:'POST',headers:{'x-goog-api-key':process.env.GEMINI_API_KEY,'content-type':'application/json'},body:JSON.stringify({systemInstruction:{parts:[{text:system}]},contents,generationConfig:{maxOutputTokens:4000}})});
  const j=await r.json();if(!r.ok)throw new Error(j.error?.message||'AI error');
  let reply=(j.candidates?.[0]?.content?.parts||[]).map(x=>x.text||'').join('');
  if(!reply)throw new Error('لم يصل رد من النموذج');
  const weak=[...reply.matchAll(/\[\[WEAK:(.+?)\]\]/g)].map(m=>m[1].trim());
  reply=reply.replace(/\[\[WEAK:.+?\]\]/g,'').trim();
  const warn=[];
  for(const tp of weak){
   const q=`weak_topics?user_id=eq.${u.id}&topic=eq.${encodeURIComponent(tp)}`;
   const [w]=await db(q)||[];
   const n=(w?.misses||0)+1;
   await db(w?q:'weak_topics',{method:w?'PATCH':'POST',headers:{...H,Prefer:'return=minimal'},body:JSON.stringify(w?{misses:n,updated_at:new Date()}:{user_id:u.id,topic:tp,misses:1})});
   if(n>=2)warn.push(`⚠️ **تنبيه:** غلطت في «${tp}» ${n} مرات. ارجع لشرح الموضوع قبل ما تكمل.`);
  }
  if(warn.length)reply+='\n\n'+warn.join('\n');
  await db('events',{method:'POST',headers:{...H,Prefer:'return=minimal'},body:JSON.stringify({user_id:u.id,mode,ok:true})});
  res.json({reply});
 }catch(e){
  await db('events',{method:'POST',headers:{...H,Prefer:'return=minimal'},body:JSON.stringify({user_id:u.id,mode,ok:false,error:String(e.message).slice(0,300)})});
  res.status(500).json({error:'تعذّر الرد الآن، حاول مرة أخرى.'});
 }
};

const SB=process.env.SUPABASE_URL,SK=process.env.SUPABASE_SERVICE_KEY;
const H={apikey:SK,Authorization:'Bearer '+SK};
const cnt=async q=>{const r=await fetch(SB+'/rest/v1/'+q,{method:'HEAD',headers:{...H,Prefer:'count=exact'}});return +(r.headers.get('content-range')||'*/0').split('/')[1]};
module.exports=async(req,res)=>{
 const t=(req.headers.authorization||'').slice(7);
 const ur=await fetch(SB+'/auth/v1/user',{headers:{apikey:SK,Authorization:'Bearer '+t}});
 const u=ur.ok&&await ur.json();
 if(!u||!(process.env.ADMIN_EMAILS||'').split(',').map(s=>s.trim().toLowerCase()).includes((u.email||'').toLowerCase()))return res.status(403).json({error:'غير مصرح'});
 const day=new Date(Date.now()-864e5).toISOString(),d14=new Date(Date.now()-14*864e5).toISOString();
 const ev=await fetch(SB+`/rest/v1/events?created_at=gte.${d14}&select=created_at,mode,ok,error,user_id&order=created_at.desc&limit=5000`,{headers:H}).then(r=>r.json());
 const [users,convs,msgs,up,down]=await Promise.all([cnt('profiles?select=id'),cnt('conversations?select=id'),cnt('messages?select=id'),cnt('messages?rating=eq.1&select=id'),cnt('messages?rating=eq.-1&select=id')]);
 const days={},modes={};ev.forEach(e=>{const k=e.created_at.slice(0,10);days[k]=(days[k]||0)+1;if(e.ok)modes[e.mode]=(modes[e.mode]||0)+1});
 res.json({users,convs,msgs,up,down,today:ev.filter(e=>e.created_at>day).length,activeToday:new Set(ev.filter(e=>e.created_at>day).map(e=>e.user_id)).size,errors24:ev.filter(e=>!e.ok&&e.created_at>day).length,days,modes,errors:ev.filter(e=>!e.ok).slice(0,10)});
};

# مذاكرتي — AI Study Assistant

## التقنيات
Supabase (دخول + قاعدة بيانات) · Vercel (استضافة + Functions) · Claude API (الذكاء الاصطناعي).

## النشر
1. أنشئ مشروع Supabase، وشغّل `schema.sql` في SQL Editor.
2. فعّل Email و Google من Authentication > Providers، وأضف رابط موقعك في Redirect URLs.
3. ضع رابط المشروع والـ anon key في `public/config.js`.
4. ارفع المجلد على Vercel، وأضف Environment Variables:
   - `SUPABASE_URL` · `SUPABASE_SERVICE_KEY` (سري، للسيرفر فقط)
   - `ANTHROPIC_API_KEY` · `ANTHROPIC_MODEL` (اختياري)
   - `ADMIN_EMAILS` (إيميلات الإدارة مفصولة بفاصلة)

## ملاحظات
- حد الرفع حوالي 3 ميجا للملفات مجتمعة (حد Vercel للطلب 4.5MB). PDF والصور تُقرأ مباشرة، وWord/النص يُستخرج في المتصفح.
- التنبيه بتكرار الخطأ: بعد تصحيح الامتحان يسجّل المساعد مواضيع الخطأ، وعند تكرارها مرتين فأكثر يظهر تحذير.

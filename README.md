# ميزانية عائلة مرصاد · Mirssad Family Budget

تطبيق عائلي مشترك (عربي فصحى / English) لإدارة المصاريف، صندوق المنزل، ومال الشهر. يونس هو المدير الوحيد لحركات الأموال، وباقي الأعضاء يرون كل شيء مباشرة.

## التشغيل محلياً

```bash
npm install
npm run dev
```

افتح `http://localhost:5173`. الخادم يعمل على المنفذ 3001.

## البناء

```bash
npm run build
npm start
```

## النشر على Vercel (البيانات في Supabase)

المشروع يدعم Supabase كقاعدة بيانات أساسية. فعّلها هكذا:

1. في Supabase SQL Editor، نفّذ محتوى `supabase/migrations/0001_init.sql` مرة واحدة. الملف آمن لإعادة التشغيل، ويمكن تشغيله كاملاً مرة أخرى إذا توقف في المنتصف.
2. في Vercel → المشروع `mirssad` → Settings → Environment Variables، أضف:
   - `SUPABASE_URL` = `https://mxjyywqchooduwrgkhkn.supabase.co`
   - `SUPABASE_SERVICE_ROLE_KEY` = مفتاح service role (سري — لا تشاركه)
3. أعد النشر (Deployments → آخر نشر → Redeploy). تحقق من `https://mirssad.vercel.app/api/health` — يجب أن يظهر `"storage":"supabase"` و`"persistent":true`.

إذا ظهر في التطبيق تنبيه «الحفظ غير مفعّل» فهذا يعني أن متغيرات Supabase لم تُضبط على بيئة **Production** بعد. في هذه الحالة يرفض الخادم أي حفظ بخطأ `STORAGE_UNAVAILABLE` بدل إضافة حركات مكررة أو وهمية.

> ملاحظة: تخزين ملف JSON المحلي مخصص للتشغيل على جهازك فقط. على Vercel لا يوجد قرص دائم، لذلك لا يُسمح بالحفظ إلا عبر Supabase. بديل GitHub (`GITHUB_TOKEN` + `GITHUB_REPO`) مخصص للاستضافة الذاتية خارج Vercel فقط.

> ملاحظة: على Vercel لا تبقى اتصالات SSE مفتوحة طويلاً، لذلك يعتمد التحديث المباشر على تحديث كل 20 ثانية وعند العودة للصفحة، مع إشعارات Push فورية.

## الإشعارات على الجوال

- افتح التطبيق، ثم اضغط «تفعيل الإشعارات» (الشريط الجانبي أو قائمة الحساب).
- iPhone: افتح في Safari → مشاركة → إضافة إلى الشاشة الرئيسية → افتح التطبيق من الشاشة الرئيسية ثم فعّل الإشعارات.
- الإشعارات تتطلب HTTPS على الجوال (localhost يكفي للتجربة).

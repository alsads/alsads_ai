# بوت السادس AI

يعمل على Cloudflare Workers (مجاني). ملف الكود: `worker.js`.
لا تضع توكن البوت في أي ملف. يُضاف كمتغير سري في إعدادات الـ Worker.

الأوامر: /start /daily /exam /tip /verify /site /contact /help
وينشر كل صباح في القناة (السادسة بتوقيت بغداد) رسالة تحفيز مع العد التنازلي.

## المتغيرات (Settings > Variables and Secrets)
| الاسم | النوع | القيمة |
|---|---|---|
| BOT_TOKEN | Secret | التوكن من BotFather |
| WEBHOOK_SECRET | Secret | كلمة عشوائية طويلة (أحرف وأرقام و _ و - فقط) |
| SETUP_KEY | Secret | كلمة عشوائية أخرى لفتح رابط الإعداد |
| CHANNEL | Text | @alsads_ai |
| SITE_URL | Text | رابط الموقع الكامل https://... |
| EXAM_DATE | Text | تاريخ الامتحان بصيغة 2027-06-10 |
| CONTACT | Text | معرّف التواصل (اختياري) |

## التفعيل
1. أنشئ Worker والصق `worker.js` ثم Deploy.
2. أضف المتغيرات أعلاه.
3. Triggers > Cron: `0 3 * * *` (الساعة 3 بالتوقيت العالمي = 6 صباحًا ببغداد).
4. افتح مرة واحدة: `https://اسم-الworker.workers.dev/setup?key=قيمة_SETUP_KEY`
   فيظهر `{"webhook":true,"commands":true}`.
5. أضف البوت مشرفًا في القناة بصلاحية نشر الرسائل.

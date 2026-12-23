# دليل ربط العيادة مع Google Apps Script والرفع على GitHub Pages

هذا المشروع مجهز ليعمل مباشرة مع **Google Sheets + Google Apps Script** ويُرفع بسهولة على **GitHub Pages**.

## أولًا: إعداد Google Apps Script وقاعدة بيانات Google Sheets
1. افتح حسابك في Google Drive وأنشئ ملف **Google Sheets** جديدًا باسم `حجوزات عيادة د. رضوان`.
2. من القائمة العلوية اختر **الامتدادات (Extensions) ← Apps Script**.
3. احذف الكود الافتراضي والصق محتوى الملف `google-apps-script/Code.gs` بالكامل ثم اضغط حفظ.
4. من القائمة المنسدلة للدوال أعلى المحرر اختر `setupSheet` واضغط **Run** (مرة واحدة فقط) لإنشاء الأعمدة تلقائيًا.
5. اضغط **Deploy ← New deployment**:
   - اختر النوع: **Web app**
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
6. انسخ رابط **Web app URL** الذي يظهر لك (ينتهي بـ `/exec`).

## ثانيًا: ربط الرابط بالموقع قبل الرفع على GitHub
في إعدادات المستودع على GitHub (**Settings ← Secrets and variables ← Actions ← Variables**):
- أضف Variable جديدًا باسم: `VITE_GAS_WEB_APP_URL`
- وضع قيمته رابط Web App URL الذي نسخته من الخطوة السابقة.

> ملاحظة: إذا لم يُضف الرابط بعد، يعمل الموقع تلقائيًا في الوضع التجريبي المحلي باستخدام `localStorage` دون أي أخطاء.

## ثالثًا: تفعيل GitHub Pages
1. ارفع المشروع إلى مستودع GitHub (من خلال زر GitHub في الأعلى).
2. ادخل إلى **Settings ← Pages**.
3. اختر Source: **GitHub Actions**.
4. في كل مرة تدفع فيها تحديثًا إلى الفرع `main`، سيبني الملف `.github/workflows/deploy.yml` الموقع ويربطه برابط `VITE_GAS_WEB_APP_URL` وينشره تلقائيًا.

## رابعًا: التذكير الصوتي قبل الموعد بساعة
الدالة `checkOneHourReminders()` داخل `Code.gs` جاهزة للعمل كـ **Time-driven Trigger** كل 5 دقائق للبحث عن الحجوزات المتبقي عليها ساعة (55 إلى 65 دقيقة). لكي يصل الاتصال الصوتي الفعلي لهاتف المريض يمكنك ربطها بمزود اتصال/رسائل صوتية (مثل Twilio Voice مع رفع رابط ملف الصوت MP3 الخاص بك) وحفظ المفاتيح السرية داخل **Project Settings ← Script Properties** في Apps Script.

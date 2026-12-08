# دليل بناء ونشر تطبيق نولدج (APK & Google Play AAB)

يدعم مجلد `mobile/` بناء **نسختين مختلفتين** من نفس الكود بدون أي تعارض:

1. **نسخة APK مباشرة** (للتجربة أو التحميل المباشر خارج المتجر — بكامل المزايا).
2. **نسخة Google Play Store (`.aab` + نسخة تجربة `.apk`)** — متوافقة 100% مع سياسات متجر جوجل 2026 (Consumption-Only / Reader Mode، حذف الحساب، سياسة الخصوصية، الشروط، وزر الرجوع).

---

## 1. أوامر البناء المتاحة (من داخل `mobile/`)

| الأمر                   | الناتج                                      | وضع المتجر (`VITE_PLAY_STORE_MODE`) | الاستخدام                                                            |
| :---------------------- | :------------------------------------------ | :---------------------------------: | :------------------------------------------------------------------- |
| `npm run apk:debug`     | `mobile/output/noldg-academy-debug.apk`     |               `false`               | تجربة سريعة على الموبايل بكل مزايا الويب                             |
| `npm run apk:release`   | `mobile/output/noldg-academy-release.apk`   |               `false`               | ملف APK نهائي للتوزيع المباشر (مضغوط بـ R8 وموقّع إذا أعددت المفتاح) |
| `npm run apk:play-test` | `mobile/output/noldg-academy-play-test.apk` |               `true`                | ملف APK لتجربة شكل **نسخة جوجل بلاي بالضبط** على موبايلك قبل الرفع   |
| `npm run aab:play`      | `mobile/output/noldg-academy-play.aab`      |               `true`                | الحزمة الرسمية بصيغة **AAB** لرفعها على Google Play Console          |

> ملاحظة: يتم تمرير رابط الخادم الفعلي قبل البناء (في PowerShell):
>
> ```powershell
> $env:VITE_API_BASE_URL="https://YOUR-RAILWAY-API.up.railway.app/api"
> $env:VITE_API_ORIGIN="https://YOUR-RAILWAY-API.up.railway.app"
> $env:VITE_MEDIA_ORIGINS="https://res.cloudinary.com,https://YOUR-BUNNY-PULL-ZONE.b-cdn.net"
> $env:VITE_UPLOAD_ORIGINS="https://api.cloudinary.com,https://video.bunnycdn.com"
> npm run --prefix mobile aab:play
> ```

لتحديث رقم الإصدار عند كل رفع جديد على المتجر، مرّر المتغيرين:

```powershell
$env:NOLDG_ANDROID_VERSION_CODE="2"
$env:NOLDG_ANDROID_VERSION_NAME="1.0.1"
```

---

## 2. إنشاء مفتاح التوقيع الرقمي (Upload Keystore) — مرة واحدة فقط

> تحذير هام جدًا: **احتفظ بملف `.jks` وكلمات المرور في مكان آمن (مثل Password Manager + نسخة احتياطية مشفرة)** ولا ترفعه على GitHub أبدًا (محمي بالفعل في `.gitignore`). فقدان المفتاح يمنعك من تحديث التطبيق دون إعادة تعيين عبر دعم جوجل.

```powershell
keytool -genkeypair -v -storetype PKCS12 `
  -keystore mobile/android/noldg-upload-key.jks `
  -alias noldg-upload `
  -keyalg RSA -keysize 2048 -validity 10000
```

ثم أنشئ ملف `mobile/android/keystore.properties` (لا يُرفع إلى Git):

```properties
storeFile=noldg-upload-key.jks
storePassword=YOUR_STORE_PASSWORD
keyAlias=noldg-upload
keyPassword=YOUR_KEY_PASSWORD
```

(بديلًا عن الملف، يمكنك تمرير متغيرات البيئة `NOLDG_KEYSTORE_PATH`, `NOLDG_KEYSTORE_PASSWORD`, `NOLDG_KEY_ALIAS`, `NOLDG_KEY_PASSWORD`.)

---

## 3. تفعيل إشعارات Firebase (اختياري لكن موصى به)

1. أنشئ مشروع Android في Firebase Console بنفس `applicationId`: `academy.noldg.app`.
2. حمّل `google-services.json` وضعه في:
   `mobile/android/app/google-services.json` (متجاهَل تلقائيًا في `.gitignore`).
3. ضع مفاتيح `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` في متغيرات Railway للباك إند.

---

## 4. قائمة مراجعة Google Play Console قبل الإرسال

1. **الروابط العامة المطلوبة (تعمل مباشرة من موقع الويب بدون تسجيل دخول):**
   - **Privacy Policy URL:** `https://noldg-academy-eg.pages.dev/privacy`
   - **Terms of Service URL:** `https://noldg-academy-eg.pages.dev/terms`
   - **Delete Account URL (في نموذج Data Safety):** `https://noldg-academy-eg.pages.dev/delete-account`
2. **حساب المراجع التجريبي (App Access → Instructions for reviewers):**
   - أنشئ حساب طالب تجريبي على السيرفر وأضف له حصة مجانية/تجريبية + اختبار قصير.
   - أضف رقم هاتف هذا الحساب في متغير الباك إند على Railway:
     `PLAY_REVIEW_DEMO_PHONES=010XXXXXXXX`
     (هذا يعفي حساب المراجع فقط من قفل الجهاز الواحد حتى لا يُحظر المراجع عند الاختبار على أكثر من جهاز).
   - اكتب رقم الهاتف وكلمة المرور في خانة **App Access** في Google Play Console.
3. **نموذج أمان البيانات (Data Safety Form):**
   - **البيانات المجمّعة:** الاسم (`Name`)، رقم الهاتف (`Phone number`)، معرّف المستخدم (`User IDs`)، التفاعل داخل التطبيق (`App interactions`)، ومعرّف الجهاز (`Device or other IDs`).
   - **الغرض:** تشغيل التطبيق (`App functionality`) وإدارة الحساب (`Account management`) ومنع الاحتيال (`Fraud prevention, security, and compliance`).
   - **التشفير:** جميع البيانات مشفّرة أثناء النقل عبر HTTPS (`Data encrypted in transit = Yes`).
   - **المشاركة للإعلانات:** لا يتم بيع أو مشاركة البيانات مع أي شبكات إعلانية (`No`).
   - **حذف البيانات:** نعم (`Yes`) + وضع رابط `/delete-account`.
4. **سياسة المدفوعات (Consumption-Only Mode):**
   - نسخة `aab:play` تُخفي تلقائيًا الأسعار وزر الاشتراك وبيانات فودافون كاش وإنستاباي ولا تحتوي على أي رابط دفع خارجي (متوافق تمامًا مع سياسة Anti-Steering).
5. **الاختبار المغلق (Closed Testing — لحسابات المطور الفردية الجديدة):**
   - تتطلب جوجل لحسابات الأفراد الجديدة اختبار التطبيق مغلقًا لمدة **14 يومًا متصلة** بمشاركة **12 مختبرًا على الأقل** قبل فتح زر النشر للإنتاج (Production).

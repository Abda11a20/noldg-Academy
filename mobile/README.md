# Noldg Academy — Android APK (Capacitor)

غلاف تطبيق الأندرويد المبني بـ **Capacitor** حول نفس بوابة الويب المتجاوبة (`apps/portal`) مع المزايا الأصلية التالية:

- **تجاوز صفحة الترحيب تلقائيًا (`VITE_APP_PLATFORM=native`):** التطبيق يفتح مباشرة على شاشة تسجيل الدخول (`/login`) أو لوحة المستخدم المسجّل.
- **حماية شاشة الفيديو (`FLAG_SECURE`):** تفعيل تلقائي عبر إضافة `NoldgNative` الأصلية لمنع التقاط الشاشة أو تسجيلها أثناء تشغيل حصص الفيديو.
- **تدوير تلقائي بالعرض في ملء الشاشة:** يتحول التطبيق تلقائيًا للوضع الأفقي (`SENSOR_LANDSCAPE`) عند تكبير الفيديو ويعود للوضع الطبيعي عند الخروج.
- **شريط حالة متزامن مع الثيم:** يتبدّل لون شريط الحالة والتنقل السفلي تلقائيًا بين مود **الأخضر** (`#F4EFE4`) ومود **الأزرق السماوي** (`#EEF0F2`).
- **إشعارات Push عبر Firebase (FCM HTTP v1):** قناة `noldg_default` مُهيّأة تلقائيًا، وتُسجَّل أجهزة المستخدمين على `POST /api/notifications/push-tokens` وتُحذف عند تسجيل الخروج.

## بناء نسخة Debug APK

```bash
cd mobile
# للربط بسيرفر محلي على المحاكي (الافتراضي http://10.0.2.2:3000/api)
npm run apk:debug

# أو للربط بسيرفر الإنتاج / شبكة محلية
VITE_API_BASE_URL=https://api.your-domain.com/api npm run apk:debug
```

الملف الناتج يُحفظ في:
`mobile/output/noldg-academy-debug.apk`

## تفعيل إشعارات Push (Firebase)

1. نزّل ملف `google-services.json` من Firebase Console (لحزمة `academy.noldg.app`) وضعه في:
   `mobile/android/app/google-services.json`
2. في الـ Backend أضف متغير البيئة `FIREBASE_SERVICE_ACCOUNT_JSON` (أو `FIREBASE_SERVICE_ACCOUNT_PATH`).
3. أضف `https://localhost` إلى متغير `CLIENT_ORIGIN` في الـ Backend لقبول طلبات التطبيق.
4. أعد تشغيل `npm run apk:debug` أو `npm run apk:release`.

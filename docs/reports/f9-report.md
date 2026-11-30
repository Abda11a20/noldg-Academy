# F9 — تقرير التنفيذ والتحقق والتسليم

## 1. الملخص التنفيذي

اكتمل تنفيذ الخطوة **F9** (الإشعارات الحية عبر Fetch-Stream SSE مع التراجع للـ Polling، حساب المستخدم وتغيير كلمة المرور وأجهزة الطالب، وإدارة الطلاب وطلبات تغيير الأجهزة للأدمن) بالكامل على الفرع `feat/f9-notifications-account` دون إضافة أي dependency جديدة، ودون تشغيل `pnpm install`، ودون تعديل `referencebackend/` أو `pnpm-lock.yaml` أو `apps/portal/scripts/bundle-size-baseline.json`، ودون دمج الفرع (الدمج مسؤولية المالك):

- **B0 الصيانة وتوثيق التشديد الأمني:**
  - التحقق من نظافة `git status` وسلامة الفرع `feat/f9-notifications-account`.
  - إعداد `docs/security-hardening-summary.md` للقراءة فقط ملخّصًا أعمال التشديد المدمجة مسبقًا (`28f4a16`, `8314238`, `cfdc13f` — العناصر `FE-01..FE-19`) مجمّعة حسب المجال مع ربطها بملفات `tools/lint-fixtures/` والاختبارات الحامية.
  - تثبيت خط الأساس لعتبات وتغطية الحزم الثلاث قبل بدء تعديلات F9.
- **B1 العقود المستهدفة وفروقات الباك إند:**
  - تدقيق كل المسارات الفعلية في `referencebackend/` وإعداد `docs/api-target-notifications.md` و`docs/api-target-account.md` وتحديث `docs/contract-differences.md` (مع تصحيح المسار الفعلي `GET /api/users/devices` وتوثيق فروقات SSE و`Notification.data` و`PUT /api/auth/update` وغياب `change-password` و`admin/device-change-requests` و`revoke`).
  - إعداد قراري `docs/decisions/ADR-023-fetch-stream-sse-with-polling-fallback.md` و`docs/decisions/ADR-024-internal-notification-deep-links.md` وتحديث `CONTEXT.md` و`README.md`.
- **B2 طبقة API وعميل البث الحي (`packages/api`):**
  - إضافة أعلام القدرات العشرة في `src/config/capabilities.ts` (جميعها `true` في mock، وفي live مفعّل فقط ما يثبته `referencebackend/`: `notificationUnreadCount`, `profileUpdate`, `teacherProfileUpdate`, `devicesMe`).
  - بناء عميل Fetch-Stream SSE داخل `packages/api/src/realtime/` (`sse-parser.ts`, `sse-client.ts`, `notifications-stream.ts`, `index.ts`) دون `EventSource` ودون أي dependency جديدة: يدعم تقسيم UTF-8/CRLF عبر الأجزاء، `data:` متعددة الأسطر، التعليقات (`: ping`)، `id:` و`Last-Event-ID`، `retry:`، التراجع الأسي مع jitter، التوقف النظيف عند `AUTH_LOGOUT_EVENT` و`401` بعد فشل التجديد، منع التكرار بـ `id`، التنظيف عبر `AbortSignal`، والانتقال المحدود إلى حالة `"degraded"`.
  - إضافة عقود Zod والمحولات ونقاط النهاية ومقبضات MSW الثنائية اللغة (`contracts/notifications.ts`, `contracts/account.ts`, `adapters/*`, `endpoints/{notifications,account,admin-students}.ts`, `mocks/{fixtures,handlers}/{notifications,account}*.ts`) مع ربط اعتماد الطلبات وطلبات الأجهزة بدفع الإشعارات وتحديث أجهزة الطالب.
- **B3 مكونات UI (`packages/ui`):**
  - إضافة `Popover` (اعتمادًا على `radix-ui` الموجود)، و`NotificationBell` (شارة العدد غير المقروء، سقف العرض `99+`، ومنطقة `aria-live="polite"`)، وموضع `notificationSlot` في `Topbar` مع اختبارات Render وStates وaxe وKeyboard وLTR/RTL بتغطية `100%` على جميع المقاييس.
- **B4 الشاشات الكسولة وميزات البوابة (`apps/portal`):**
  - **الإشعارات لكل الأدوار:** جرس الشريط العلوي مع قائمة أحدث 5 إشعارات (`تحديد الكل كمقروء`، `عرض كل الإشعارات`)، وتحديث فوري للـ cache دون إعادة تحميل، وإشعار Toast هادئ للأنواع عالية القيمة فقط دون صوت، وتراجع تلقائي لـ polling كل 60 ثانية يتوقف عند إخفاء التبويب وعند الخروج؛ وصفحة الإشعارات المشتركة (`/student/notifications`, `/teacher/notifications`, `/admin/notifications`) بتصفية URL وتجميع حسب اليوم بتوقيت القاهرة (`Africa/Cairo`)، وترجمة نصية خالصة (بلا HTML)، وخريطة روابط عميقة داخلية فقط (`resolveNotificationDeepLink` مع رفض أي رابط خارجي أو `entityId` عدائي وعرض الأنواع المجهولة كنص غير قابل للنقر).
  - **الحساب والأمان والأجهزة (`/account`):** تبويب الملف الشخصي حسب الدور (الطالب مع حوار تأكيد تغيير المسار الدراسي، المعلم مع `FileDropzone` بحد 5 MB ونفس قيود التسجيل، الأدمن بالاسم والهاتف، مع إبقاء البريد للقراءة فقط)، وتبويب الأمان لتغيير كلمة المرور (إظهار/إخفاء، حد 72 بايت UTF-8، معالجة `PASSWORD_INCORRECT` و`PASSWORD_TOO_LONG`، منع الإرسال المزدوج، ومسح الحقول الحساسة بعد الإرسال)، وتبويب الأجهزة للطلاب لعرض الأجهزة المسجلة وتمييز الجهاز الحالي وتقديم/متابعة طلب تغيير الجهاز من F2. وتفعيل عنصري «الحساب» و«الإشعارات» في تنقل كل الأدوار وقائمة المستخدم.
  - **إدارة الطلاب وطلبات الأجهزة للأدمن:** `/admin/students` (بحث وتصفية بالمسار والحالة وURL state وترقيم)، `/admin/students/:studentId` (الملف والمسار، إيقاف/تفعيل الحساب بحوار سبب إلزامي، عرض الأجهزة مع إلغاء جهاز بتأكيد، ورابط لطلبات الطالب في طابور الطلبات)، و`/admin/device-requests` (تبويبات الحالة `pending`/`approved`/`rejected`، بحث، تفاصيل الطلب، الموافقة باختيار الجهاز المستبدل عبر `RadioGroup` ثم تأكيد، الرفض بسبب إلزامي، ومعالجة تعارض `409 REQUEST_ALREADY_DECIDED` بتحديث الطابور ورسالة واضحة).
- **تحسين ميزانية `/login` وحارس الإنتاج:**
  - فصل `AuthLayout` عن `PortalFrame` ونقل `ToastProvider` إلى `PortalFrame` و`UIGalleryPage` (فلا يُحمّل مع `/login` غير المصادق عليه)، مما خفّض JavaScript التحميل الأولي إلى **`219.90 kB gzip`** (`-5.13 kB` تحت خط الأساس).
  - توسيع `tools/check-no-dev-routes.mjs` لإثبات غياب كلٍّ من علامة معرض التطوير وعلامة جسر E2E (`__NOLDG_E2E_NOTIFICATIONS__`) من بناء الإنتاج `apps/portal/dist/`.

## 2. الإصدارات والاعتماديات

| الأداة/الحزمة        | الإصدار الفعلي | الحالة                                                               |
| -------------------- | -------------: | -------------------------------------------------------------------- |
| Node.js              |     `v24.22.3` | مطابق لـ `.nvmrc`                                                    |
| pnpm                 |     `11.28.11` | مطابق لـ `packageManager`                                            |
| Dependencies الجديدة |            `0` | لم تُضف أي حزمة، لم يتغير `pnpm-lock.yaml`، لم يُشغّل `pnpm install` |

## 3. التغطية والعتبات (البداية مقابل النهاية بعد الرفع)

| الحزمة          | ملفات الاختبار | الاختبارات | عتبة البداية (S / B / F / L)    | قياس البداية (S / B / F / L)        | قياس النهاية (S / B / F / L)            | العتبة المفروضة الجديدة (S / B / F / L) |
| --------------- | -------------: | ---------: | ------------------------------- | ----------------------------------- | --------------------------------------- | --------------------------------------- |
| `@noldg/ui`     |             23 |         95 | `100 / 100 / 100 / 100`         | `100.00 / 100.00 / 100.00 / 100.00` | **`100.00 / 100.00 / 100.00 / 100.00`** | **`100 / 100 / 100 / 100`**             |
| `@noldg/api`    |             50 |        260 | `93.95 / 83.30 / 99.10 / 96.15` | `94.15 / 83.96 / 99.21 / 96.43`     | **`94.53 / 84.03 / 99.23 / 96.72`**     | **`94.45 / 83.95 / 99.20 / 96.65`**     |
| `@noldg/portal` |             69 |        277 | `87.70 / 74.15 / 80.50 / 89.95` | `87.90 / 74.66 / 80.91 / 90.13`     | **`88.38 / 75.29 / 81.90 / 90.76`**     | **`88.25 / 75.15 / 81.75 / 90.65`**     |
| **المجموع**     |        **142** |    **632** | —                               | —                                   | **0 تحذيرات console في كل الحزم**       | **ارتفعت كل العتبات دون أي خفض**        |

## 4. الأوامر المنفذة والنتائج الفعلية (بوابات B8)

| البوابة / الأمر                                                                                      | النتيجة الفعلية                                                                                                                                                                |
| ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `git branch --show-current`                                                                          | `feat/f9-notifications-account`                                                                                                                                                |
| `pnpm format:check`                                                                                  | نجاح: `All matched files use Prettier code style!`                                                                                                                             |
| `pnpm lint`                                                                                          | نجاح: `0` أخطاء و`0` تحذيرات                                                                                                                                                   |
| `pnpm lint:rules`                                                                                    | نجاح: `Passed 21/21 ESLint rule fixtures.`                                                                                                                                     |
| `pnpm typecheck`                                                                                     | نجاح: `3/3` حزم (`@noldg/ui`, `@noldg/api`, `@noldg/portal`)                                                                                                                   |
| `pnpm test`                                                                                          | نجاح: `142` ملف اختبار / `632` اختبارًا، `0` تحذيرات، واجتياز جميع العتبات المرتفعة                                                                                            |
| `pnpm test:headers`                                                                                  | نجاح: `6/6` اختبارات                                                                                                                                                           |
| `pnpm knip`                                                                                          | نجاح: `0` ملفات أو تصديرات غير مستخدمة                                                                                                                                         |
| `pnpm dependency-cruiser`                                                                            | نجاح: `0` مخالفات (`774 modules, 2184 dependencies cruised`)                                                                                                                   |
| `pnpm build` مع `VITE_API_ORIGIN`, `VITE_UPLOAD_ORIGINS`, `VITE_IMAGE_ORIGINS`, `VITE_MEDIA_ORIGINS` | نجاح (`2909 modules transformed`, بناء في `2.61s`)                                                                                                                             |
| `pnpm check:bundle-size`                                                                             | **نجاح**: أولي `/login` = **`219.90 kB gzip`** (`<= 250 kB`)، نمو **`-5.13 kB gzip`** (`<= +2.00 kB` فوق أساس `225.03 kB`)، أكبر lazy route = **`14.07 kB gzip`** (`<= 80 kB`) |
| `pnpm check:no-dev-routes`                                                                           | نجاح: `No development UI gallery or E2E notifications emitter markers found in production output.`                                                                             |
| `pnpm test:e2e` — التشغيل 1                                                                          | نجاح: **49/49** — زمن حائط فعلي **`211.62s`** (`3.4m` Playwright)                                                                                                              |
| `pnpm test:e2e` — التشغيل 2                                                                          | نجاح: **49/49** — زمن حائط فعلي **`207.50s`** (`3.3m` Playwright)                                                                                                              |
| `pnpm test:e2e` — التشغيل 3                                                                          | نجاح: **49/49** — زمن حائط فعلي **`208.76s`** (`3.3m` Playwright)                                                                                                              |
| إثبات سلبي 1 (`tmp-negative-assertion.spec.ts`)                                                      | فشل متوقع (`element(s) not found`): exit code `1`؛ أُزيل الملف المؤقت                                                                                                          |
| إثبات سلبي 2 (`tmp-negative-418.spec.ts`)                                                            | فشل متوقع (`undeclaredRequests: [418]`): exit code `1`؛ أُزيل الملف المؤقت                                                                                                     |
| فحص الأسرار (`git diff cfdb014..HEAD`)                                                               | نظيف (`SECRET_SCAN_CLEAN`)                                                                                                                                                     |
| فحص `referencebackend/` و`docs/reports/screenshots`                                                  | `referencebackend/` غير ممسوس؛ `0` لقطات شاشة مسجلة في Git                                                                                                                     |
| `pnpm audit:prod`, `pnpm audit:full`                                                                 | لم يُشغّلا — مسؤولية المالك خارج هذه البيئة وفق القواعد                                                                                                                        |

## 5. حزمة الإنتاج وميزانيات JavaScript

- **ملف الدخول (Portal entry):** `1.55 kB gzip`
- **الحزمة الرئيسية (`startPortal`):** `72.00 kB gzip`
- **إجمالي JavaScript للتحميل الأولي (`/login`):** **`219.90 kB gzip`** (الحد الأقصى `250 kB gzip`)
- **النمو مقابل خط الأساس الملتزم (`225.03 kB gzip` دون تعديل):** **`-5.13 kB gzip`** (الحد `+2.00 kB gzip`)
- **أكبر المسارات الكسولة (سقف كل مسار `80 kB gzip`):**
  - `src/features/catalog-teacher/index.ts`: `14.07 kB gzip`
  - `src/features/assessments-student/index.ts`: `14.01 kB gzip`
  - `src/features/orders/index.ts`: `9.56 kB gzip`
  - `src/features/learning/index.ts`: `6.79 kB gzip`
  - `src/features/student-browse/index.ts`: `6.50 kB gzip`
- **حزم F9 الكسولة:** `notifications` (`9.91 kB gzip`)، `admin-students` (`5.89 kB gzip`)، `account` (`~4.5 kB gzip`).

## 6. حزمة Playwright E2E ولقطات الشاشة

- **التشغيلات الثلاث المتتالية الكاملة (49 اختبارًا، عامل واحد):** `211.62s`، `207.50s`، `208.76s` — المتوسط **`209.29s`** (~3.49 دقيقة، صفر تذبذب، صفر أخطاء متصفح أو طلبات غير معلنة).
- **اختبارات F9 الجديدة في `apps/portal/e2e/f9-notifications-account.spec.ts` (5 اختبارات، ~24.2s في التشغيل 3):**
  1. موافقة الأدمن على طلب + تحديث جرس الطالب حيًا عبر الجسر + فتح الإشعار والهبوط على تفاصيل الطلب المكتمل (`12.7s`).
  2. سقوط بث الإشعارات والتراجع التلقائي للـ polling الواعي بظهور التبويب (`1.4s`).
  3. تقديم الطالب طلب تغيير جهاز + موافقة الأدمن باختيار الجهاز المستبدل + إشعار الطالب والانتقال إلى `/account?tab=devices` بظهور الحالة `Approved` والجهاز الجديد (`3.7s`).
  4. إيقاف الأدمن لحساب طالب بسبب وإعادة تفعيله بسبب وإلغاء أحد أجهزته المسجلة (`2.6s`).
  5. تغيير كلمة مرور الطالب (فشل كلمة مرور خاطئة معلن `400` ثم نجاح ومسح الحقول) وتبديل العربية RTL والإنجليزية LTR على عرضي `1280px` و`375px` (`3.8s`).
- **لقطات الشاشة المحفوظة محليًا ومفحوصة بصريًا في `docs/reports/screenshots/` (متجاهلة في Git):**
  - `f9-notifications-popover-en-1280.png`
  - `f9-account-security-en-1280.png`
  - `f9-account-ar-375.png`
  - `f9-notifications-ar-375.png`
  - `f9-admin-students-en-1280.png`
  - `f9-admin-device-requests-en-1280.png`

## 7. حدود وضع التشغيل الحي (Live Mode Capabilities) وتعارضات الباك إند

| علم القدرة                | Mock   | Live    | التحقق في `referencebackend/` والتدهور الهادئ في وضع Live                                                                                                                                             |
| ------------------------- | ------ | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `notificationUnreadCount` | `true` | `true`  | `GET /api/notifications` يعيد `unreadCount` فعليًا (`notification.controller.js`).                                                                                                                    |
| `profileUpdate`           | `true` | `true`  | `PUT /api/auth/update` يقبل `name`, `phone`, `trackId`؛ المحول يحذف `parentPhone` مؤقتًا لأن الباك لا يدعمه بعد.                                                                                      |
| `teacherProfileUpdate`    | `true` | `true`  | `PATCH /api/teachers/me/profile` يدعم multipart (`bio`, `image`).                                                                                                                                     |
| `devicesMe`               | `true` | `true`  | `GET /api/users/devices` (بالجمع `users` لا `user`)؛ المحول يطبّع الحقول الناقصة (`firstSeenAt`/`current`) دون أعطال.                                                                                 |
| `notificationsSse`        | `true` | `false` | `/api/notifications/stream` الحالي يرسل لقطة مصفوفة `event: notifications` بدون `id:` أو `Last-Event-ID` وينقطع على Vercel Serverless. يتراجع الفرونت تلقائيًا للـ polling كل 60 ثانية مع إشعار هادئ. |
| `notificationData`        | `true` | `false` | جدول `Notification` يفتقر لحقل `data` (`Json`) ويرسل `order_approved` بدل `order_completed`. المحول يطبّع النوع ويعرض `title`/`body` كنص خالص احتياطي.                                                |
| `changePassword`          | `true` | `false` | لا يوجد مسار `POST /api/auth/change-password` في الباك الحالي. يعرض تبويب الأمان رسالة توضيحية هادئة دون أعطال.                                                                                       |
| `adminDeviceRequests`     | `true` | `false` | لا توجد جداول أو مسارات `/api/admin/device-change-requests` في الباك الحالي. تعرض الشاشة رسالة توضيحية هادئة.                                                                                         |
| `adminStudents`           | `true` | `false` | `GET /api/users` لا يدعم فلتر `trackId`، و`GET /api/users/:id` يفتقر لـ `track` و`devices` و`orderCounts`، و`PATCH /api/users/:id/status` لا يسجّل `reason`. تعرض الشاشة رسالة توضيحية هادئة.         |
| `deviceRevoke`            | `true` | `false` | لا يوجد مسار `POST /api/admin/students/:id/devices/:deviceId/revoke` في الباك الحالي. يظهر تنبيه عدم التوفر دون أعطال.                                                                                |

### ملخص تعارضات الباك إند المطلوب إرسالها لمطور الباك إند (موثقة أيضًا في `docs/api-target-notifications.md` و`docs/api-target-account.md` و`docs/contract-differences.md`)

1. **SSE (`GET /api/notifications/stream`):** تحويل الحدث من لقطة جماعية `event: notifications` إلى حدث مفرد `event: notification` مع `id:` و`: ping` كل 25 ثانية ودعم `Last-Event-ID` في بيئة تدعم البث الطويل.
2. **نموذج الإشعارات:** إضافة عمود `data Json?`، وتوحيد `order_approved` إلى `order_completed` مع استكمال أنواع الإشعارات الـ 12 الموثقة.
3. **تحديث الحساب وكلمة المرور:** دعم `parentPhone` في `PATCH /api/auth/me` (أو `PUT /api/auth/update`) دون السماح بتغيير `email`، وإضافة `POST /api/auth/change-password` بحد 72 بايت UTF-8 وأكواد `PASSWORD_INCORRECT` و`PASSWORD_TOO_LONG`.
4. **الأجهزة:** توحيد `GET /api/devices/me` بحقول `{ id, label, firstSeenAt, lastSeenAt, current }` وإضافة `POST /api/admin/students/:id/devices/:deviceId/revoke` مع `DEVICE_NOT_FOUND`.
5. **إدارة الطلاب للأدمن:** إضافة `GET /api/admin/students?q=&trackId=&status=&page=` و`GET /api/admin/students/:id` (مع `track`, `devices`, `orderCounts`) وحفظ `reason` في `PATCH /api/users/:id/status`.
6. **طلبات تغيير الجهاز للأدمن:** بناء `GET /api/admin/device-change-requests?status=&q=&page=` و`POST .../:id/approve { replaceDeviceId }` و`POST .../:id/reject { reason }` مع `409 REQUEST_ALREADY_DECIDED` ودفع إشعار `device_change_decided`.

## 8. سجل الالتزامات على الفرع (`git log --oneline cfdb014..HEAD`)

```text
4f00142 docs(security): summarize FE-01..FE-19 hardening and F9 coverage baseline
798c417 docs(api): add F9 notifications and account target contracts
35e6ce7 feat(api): add notifications SSE client, account, devices, and admin student APIs
9c8c2f3 feat(ui): add Popover, NotificationBell, and Topbar notification slot
d503888 feat(portal): add topbar notification bell, SSE/polling sync, and notifications center
bcd5c25 feat(portal): add cross-role account, password security, and student devices page
f422e05 feat(portal): add admin students management and device-change request review
1db6743 perf(portal): keep ToastProvider and role nav out of login bundle and guard E2E emitter
e8c28ac test(e2e): add F9 notifications, account, and admin students Playwright suite
15db6c5 test(coverage): expand F9 page coverage and ratchet coverage thresholds
b49b19e docs: add ADR-023, ADR-024, and update CONTEXT and README for F9
2ab64cb chore(portal): remove unused F9 exports reported by knip
(يليها هذا الالتزام الخاص بتقرير التحقق docs/reports/f9-report.md)
```

## 9. إجراءات متبقية على المالك قبل القبول/الدمج

1. تشغيل `pnpm audit:prod` و`pnpm audit:full` من جهتك ومراجعة المخرجات (لم يُشغّلا هنا وفق القواعد).
2. مراجعة اللقطات المحلية الست في `docs/reports/screenshots/f9-*.png`.
3. مشاركة ملخص تعارضات F9 (`docs/api-target-notifications.md` و`docs/api-target-account.md` و`docs/contract-differences.md`) مع مطور الباك إند.
4. مراجعة الفرع `feat/f9-notifications-account` ودمجه من جهتك عند الاعتماد.

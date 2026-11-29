# F8B — تقرير التنفيذ والتسليم

## 1. الملخص

اكتمل تنفيذ الخطوة **F8B** (تقييمات الطالب: الامتحان، الواجب، اختبار الحصة، المحاولات الموقّتة من الخادم، الحفظ التلقائي المرتّب، والنتائج) بالكامل على الفرع `feat/f8b-assessments-student` دون إضافة أي dependency جديدة، ودون تشغيل `pnpm install`، ودون تعديل `referencebackend/` أو `apps/portal/scripts/bundle-size-baseline.json`، ودون استخدام `localStorage`/`sessionStorage` خارج مجلد المصادقة، ودون لمس الفرع `fix/frontend-hardening`:

- **B0 الصيانة وفحص الفرع غير المعروف:**
  - التحقق من نظافة `git status` وسلامة الفرع `feat/f8b-assessments-student`.
  - توثيق فرع `fix/frontend-hardening` بالقراءة فقط (القسم 9 أدناه) دون دمجه أو تعديله أو التبديل إليه أو حذفه.
  - تثبيت استقرار حزمة E2E (مع إصلاح سباق تحميل تفاصيل الحصة في `e2e/learning.spec.ts` قبل تبديل الجلسة)، بزمن تشغيل فعلي ~2.55 دقيقة على عامل واحد (أقل بكثير من سقف 5 دقائق).
- **B1 العقود والتوثيق:**
  - مراجعة `referencebackend/src/modules/{attempt,assessment}/` للقراءة فقط وتصحيح الفروقات الفعلية في `docs/api-target-attempts.md` و`docs/contract-differences.md` (أبرزها أن `GET /assessments/my` و`GET /attempts` في الخادم الحالي للمعلم/الإدارة فقط لا للطالب، و`PATCH /answers` غير idempotent للتسلسلات المكررة، ولا يوجد `tabLeaves` أو `serverNow` أو مراجعة إجابات للطالب، بينما يوجد `expiresAt` فعليًا).
  - إنشاء قراري `docs/decisions/ADR-021-attempt-state-machine.md` (آلة حالة المحاولة وملكية الخادم للموعد والترتيب والتصحيح) و`docs/decisions/ADR-022-attempt-deterrents.md` (الروادع التنظيمية مقابل الحماية الحقيقية).
- **B2 طبقة API (`packages/api`):**
  - عقود Zod كاملة في `src/contracts/attempts.ts` بما في ذلك `AttemptQuestionSchema.strict()` الذي يمنع تسرّب مفاتيح الإجابة أثناء فتح المحاولة، وتحققات `superRefine` التي تمنع وجود `score`/`total`/`review` ما دامت المحاولة مفتوحة أو `resultsVisible === false`.
  - أعلام القدرات في `src/config/capabilities.ts`: تفعيل `attemptDeadlineField = true` في وضع live استنادًا لإثبات `expiresAt` في `referencebackend/src/modules/attempt/attempt.utils.js:114`، وإبقاء `studentAssessmentList` و`attemptTabLeaves` و`resultsVisibility` و`quizUnlockState` و`meAttemptsList` معطّلة (`false`) في وضع live ومفعّلة (`true`) في وضع mock.
  - محولات وضع live في `src/adapters/attempts.ts`، نقاط النهاية في `src/endpoints/attempts.ts`، ومحرك ومقبضات MSW الواقعية في `src/mocks/{fixtures,handlers}/attempts*.ts` (تجميد الأسئلة، احتساب الموعد النهائي بساعة الخادم، تجاهل التسلسلات المكررة، `SEQUENCE_CONFLICT` عند القفزات، `ATTEMPT_AUTO_SUBMITTED` عند حد مغادرة التبويب، التسليم المتكرر الآمن، وحجب المراجعة والدرجة قبل `resultsVisible`).
- **B3 مكونات UI (`packages/ui`):**
  - `QuestionPalette` (شبكة أرقام الأسئلة بحالات `current`/`answered`/`unanswered`/`flagged` وتنقل لوحة المفاتيح يمينًا/يسارًا في LTR وRTL)، و`SaveIndicator` (`saved`/`saving`/`retrying`/`offline` بإعلان `aria-live="polite"`), و`TimerBadge` المبني على `Countdown` (نبرات `neutral`/`warning`/`danger` وإعلان مهذّب عبر `VisuallyHidden`). تغطية 100% على جميع المقاييس الأربعة واجتياز `axe`.
- **B4 خطاف جلسة المحاولة (`useAttemptSession`):**
  - آلة حالة محصورة في الذاكرة (`AttemptSessionController` + `useAttemptSession` + `useAttemptTimer` + `useAttemptListeners`) بالمراحل الثماني (`loading`, `in_progress`, `saving`, `offline`, `submitting`, `submitted`, `closed`, `failed`).
  - طابور حفظ تلقائي مرتّب بـ `sequence` متزايد، debounce قصير، إعادة محاولة بتراجع أسي محدود (`1s -> 2s -> 4s`)، انتقال ظاهر إلى `offline` وتفريغ تلقائي فوري عند عودة الاتصال (`online`)، مصالحة `SEQUENCE_CONFLICT` بأولوية الخادم وإشعار الطالب عند تغيّر إجابة، مؤقت عرض فقط مضبوط بإزاحة ساعة الخادم يُعاد مزامنته مع كل استجابة حفظ ويعلن عند 5 دقائق و1 دقيقة ويستدعي التسليم الآمن مرة واحدة عند الصفر، عدّ مغادرات التبويب عبر Page Visibility API و`blur` والتعامل مع `ATTEMPT_AUTO_SUBMITTED`، حماية ضد النقر المزدوج، تنظيف المؤقتات والطلبات عند إلغاء التركيب، وتفريغ ذاكرة الكاش للمحاولة فور التسليم.
- **B5 الشاشات الكسولة (`features/assessments-student`):**
  - تفعيل عنصري التنقل للطالب: **التقييمات** (`/student/assessments`) و**النتائج** (`/student/results`).
  - `/student/assessments`: تبويبات (`متاح الآن`، `قادم`، `تم التسليم`، `مغلق`)، تصفية بالنوع والكورس والبحث والترقيم عبر URL، مواعيد القاهرة، إجراءات واضحة (`ابدأ`، `استكمال`، `عرض النتيجة`، `يُفتح قريبًا`، `مغلق` + `لم يُؤدَّ` للاختبار المغلق غير المؤدّى دون خطأ)، وحالات التحميل والفراغ والخطأ و`403` وعدم توفر القدرة.
  - `/student/assessments/:assessmentId`: ملخص التقييم، قواعد واضحة، زر **بدء التقييم** (معطّل مع سبب المنع الدقيق من الخادم عند `ASSESSMENT_NOT_OPEN` أو `ASSESSMENT_NOT_TARGETED` أو `ATTEMPT_LIMIT_REACHED`) أو **استكمال المحاولة**، وقائمة المحاولات السابقة.
  - `/student/attempts/:attemptId`: عرض سؤال واحد في كل مرة بترتيب الخادم المجمد والخيارات بترتيب الخادم النصي الخالص (مع صور عبر `Image`)، شريط `SaveIndicator` و`TimerBadge` (يختفي تلقائيًا لاختبار الحصة) وعداد الأسئلة غير المجابة، لوحة `QuestionPalette` جانبية على سطح المكتب ودرج منبثق على الجوال، حوار تأكيد تسليم يدرج أرقام الأسئلة غير المجابة، حوار تأكيد مغادرة يوضح استمرار عمل المؤقت، وروادع تنظيمية فقط (منع النسخ والقائمة السياقية على نص السؤال وزر ملء شاشة اختياري).
  - `/student/attempts/:attemptId/result`: عرض الدرجة من الخادم ومراجعة الأسئلة (إجابتك، الإجابة الصحيحة، التفسير كنص خالص) فقط عند `resultsVisible === true` مع `gcTime: 0`؛ وإلا رسالة انتظار مع `resultsAvailableAt` بتوقيت القاهرة دون أي درجات أو إجابات.
  - `/student/results`: سجل المحاولات المسلمة مع الدرجات المرئية وتصفية URL بالنوع والكورس والبحث.
  - `/student/lessons/:lessonId/quiz`: استبدال الصفحة الوهمية `LessonQuizStubPage` من F7 بتشغيل اختبار الحصة عبر نفس تدفق المحاولات دون مؤقت ومعالجة `QUIZ_NOT_UNLOCKED` برسالة واضحة ورابط عودة للحصة.

## 2. الملفات المنشأة أو المعدلة

- **Docs & ADRs:**
  - `docs/api-target-attempts.md` (جديد)
  - `docs/contract-differences.md` (محدّث بقسم F8B والتحقق من `referencebackend/`)
  - `docs/decisions/ADR-021-attempt-state-machine.md` (جديد)
  - `docs/decisions/ADR-022-attempt-deterrents.md` (جديد)
  - `CONTEXT.md`، `README.md`، `docs/reports/f8b-report.md`
- **API (`packages/api`):**
  - `package.json`، `src/config/capabilities.ts` (+ `capabilities.test.ts`)
  - `src/contracts/attempts.ts`، `src/adapters/attempts.ts` (+ `attempts.test.ts`)
  - `src/endpoints/attempts.ts` (+ `attempts.test.ts`، `attempts.live.test.ts`)
  - `src/mocks/fixtures/attempts-questions.ts`، `src/mocks/fixtures/attempts.ts`
  - `src/mocks/handlers/attempts-engine.ts`، `src/mocks/handlers/attempts.ts`، `src/mocks/handlers.ts`، `test/setup.ts`
  - `vitest.config.ts` (رفع عتبات التغطية)
- **UI (`packages/ui`):**
  - `src/components/assessment/QuestionPalette.tsx`، `SaveIndicator.tsx`، `TimerBadge.tsx`، `assessment.test.tsx`، و`src/index.ts`
- **Portal (`apps/portal`):**
  - `src/shared/navigation/{routes.ts,navigation.ts}`
  - `src/shared/i18n/{index.ts,load-route-namespace.ts,locales/{ar,en}/common.json,locales/{ar,en}/student-assessments.json}`
  - `src/app/{router.tsx,StudentAssessmentRouteDispatcher.tsx}`
  - `src/features/learning/index.ts` وحذف `src/features/learning/pages/LessonQuizStubPage.tsx`
  - `src/features/assessments-student/`: `constants.ts`، `query-keys.ts`، `routes.ts`، `index.ts`، `hooks/{attempt-session-helpers.ts,attempt-save-runner.ts,attempt-session-controller.ts,useAttemptListeners.ts,useAttemptTimer.ts,useAttemptSession.ts,useAttemptSession.test.ts,useStudentAssessmentQueries.ts}`، `components/{assessment-display-helpers.ts,StudentAssessmentsFilters.tsx,StudentAssessmentsTable.tsx,StudentResultsTable.tsx,PastAttemptsList.tsx,AttemptHeaderBar.tsx,AttemptNotices.tsx,AttemptQuestionCard.tsx,AttemptDialogs.tsx,AttemptReviewList.tsx}`، و`pages/{StudentAssessmentsPage.tsx,StudentAssessmentIntroPage.tsx,StudentAttemptPage.tsx,StudentAttemptResultPage.tsx,StudentResultsPage.tsx,StudentLessonQuizPage.tsx}` مع اختبارات MSW الكاملة (`*.test.tsx` و`student-assessments-test-utils.tsx`).
  - `e2e/assessments-student.spec.ts` (جديد) و`e2e/learning.spec.ts` (إصلاح سباق استقرار تحميل الحصة)
  - `vitest.config.ts` (رفع عتبات التغطية)

لم تُنشأ صفحات خارج نطاق F8B، ولم تُضف أي لقطات شاشة إلى Git (جميع اللقطات في `docs/reports/screenshots/` المتجاهل)، وبقي `referencebackend/` للقراءة فقط دون أي تغيير.

## 3. الإصدارات

| الأداة/الحزمة        | الإصدار المستخدم | الحالة                    |
| -------------------- | ---------------: | ------------------------- |
| Node.js              |          24.22.3 | مطابق لـ `.nvmrc`         |
| pnpm                 |         11.28.11 | مطابق لـ `packageManager` |
| React / React DOM    |           19.3.1 | موجود مسبقًا في catalog   |
| React Router         |            8.5.1 | موجود مسبقًا في catalog   |
| Vite                 |            8.3.7 | موجود مسبقًا              |
| TypeScript           |            6.0.3 | موجود مسبقًا وبوضع strict |
| TanStack Query       |          5.107.1 | موجود مسبقًا              |
| Zod                  |            4.6.7 | موجود مسبقًا              |
| Vitest / coverage-v8 |            5.1.0 | موجود مسبقًا              |
| MSW                  |            3.0.4 | موجود مسبقًا              |
| ESLint               |           9.39.5 | قرار ADR-006              |

لم تُضف أي dependency جديدة، ولم يتغير `pnpm-lock.yaml`، ولم يُشغّل `pnpm install`.

## 4. الأوامر المنفذة والنتائج الفعلية

| الأمر                                                                                                 | النتيجة الفعلية                                                                                            |
| ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `git branch --show-current`                                                                           | `feat/f8b-assessments-student`                                                                             |
| `pnpm format:check`                                                                                   | نجاح: `All matched files use Prettier code style!`                                                         |
| `pnpm lint`                                                                                           | نجاح: 0 أخطاء و0 تحذيرات                                                                                   |
| `pnpm lint:rules`                                                                                     | نجاح: `Passed 21/21 ESLint rule fixtures.`                                                                 |
| `pnpm typecheck`                                                                                      | نجاح: 3/3 حزم (`@noldg/ui`, `@noldg/api`, `@noldg/portal`)                                                 |
| `pnpm test`                                                                                           | نجاح: 126 ملف اختبار / 571 اختبارًا، 0 تحذيرات console، واجتياز جميع عتبات التغطية المرتفعة                |
| `pnpm test:headers`                                                                                   | نجاح: 6/6 اختبارات                                                                                         |
| `pnpm knip`                                                                                           | نجاح: 0 ملفات أو تصديرات غير مستخدمة                                                                       |
| `pnpm dependency-cruiser`                                                                             | نجاح: 0 مخالفات (`699 modules, 1888 dependencies cruised`)                                                 |
| `pnpm --filter @noldg/portal build` مع `VITE_API_ORIGIN`, `VITE_UPLOAD_ORIGINS`, `VITE_IMAGE_ORIGINS` | نجاح (بناء إنتاجي نهائي نظيف في `1.39s` بعد E2E والإثباتات السلبية)                                        |
| `pnpm check:bundle-size`                                                                              | **نجاح**: أولي `226.40 kB gzip` (سقف `250 kB`)، نمو `+1.38 kB` (سقف `2.00 kB`)، أكبر lazy route `14.31 kB` |
| `pnpm check:no-dev-routes`                                                                            | نجاح: `No development UI gallery marker found in production output.`                                       |
| `pnpm test:e2e` — تشغيل 1                                                                             | نجاح: **44/44** — زمن فعلي `153.1s` (`2.4m` Playwright)                                                    |
| `pnpm test:e2e` — تشغيل 2                                                                             | نجاح: **44/44** — زمن فعلي `153.37s` (`2.4m` Playwright)                                                   |
| `pnpm test:e2e` — تشغيل 3                                                                             | نجاح: **44/44** — زمن فعلي `152.2s` (`2.4m` Playwright)                                                    |
| إثبات سلبي مؤقت 1 عبر `run-e2e.mjs`: assertion يفشل (`_neg-proof.spec.ts`)                            | فشل متوقع (`element(s) not found`): exit code `1`؛ أُزيل الملف المؤقت                                      |
| إثبات سلبي مؤقت 2 عبر `run-e2e.mjs`: استجابة `418` غير معلنة (`_neg-proof.spec.ts`)                   | فشل متوقع (`undeclaredRequests: [418]`): exit code `1`؛ أُزيل الملف المؤقت                                 |
| `pnpm audit:prod`, `pnpm audit:full`                                                                  | لم يُشغّلا؛ مسؤولية المالك خارج هذه البيئة (وفق القواعد)                                                   |
| `pnpm install`                                                                                        | لم يُشغّل                                                                                                  |

## 5. الاختبارات والتغطية (بعد رفع العتبات)

| الحزمة      | ملفات الاختبار | الاختبارات | Statements | Branches | Functions |  Lines | العتبة المفروضة (بعد الرفع)   |
| ----------- | -------------: | ---------: | ---------: | -------: | --------: | -----: | ----------------------------- |
| Portal      |             62 |        254 |     87.74% |   74.19% |    80.57% | 89.99% | 87.70 / 74.15 / 80.50 / 89.95 |
| API         |             42 |        227 |     93.96% |   83.33% |    99.16% | 96.19% | 93.95 / 83.30 / 99.10 / 96.15 |
| UI          |             22 |         90 |       100% |     100% |      100% |   100% | 100 / 100 / 100 / 100         |
| **المجموع** |        **126** |    **571** |          — |        — |         — |      — | **0 تحذيرات في كل الحزم**     |

## 6. حزمة الإنتاج وميزانيات JavaScript

- **ملف الدخول (Portal entry):** `1.57 kB gzip`
- **الحزمة الرئيسية (`startPortal`):** `71.30 kB gzip`
- **إجمالي JavaScript للتحميل الأولي (`/login`):** **`226.40 kB gzip`** (سقف الميزانية: `250 kB gzip`)
- **النمو فوق الأساس الملتزم (`225.03 kB gzip` دون تعديل):** **`+1.38 kB gzip`** (سقف حارس النمو: `+2.00 kB gzip`)
- **أكبر المسارات الكسولة (سقف كل مسار `80 kB gzip`):**
  - `src/features/catalog-teacher/index.ts`: `14.31 kB gzip`
  - `src/features/assessments-student/index.ts`: `14.00 kB gzip`
  - `src/features/orders/index.ts`: `9.51 kB gzip`
  - `src/features/learning/index.ts`: `6.63 kB gzip`
  - `src/features/student-browse/index.ts`: `6.22 kB gzip`

## 7. حزمة Playwright E2E والأزمنة ولقطات الشاشة

- **التشغيلات الثلاث المتتالية (عامل واحد):** `153.1s` (44/44)، `153.37s` (44/44)، `152.2s` (44/44) — متوسط **`152.89s` (~2.55 دقيقة)**، أقل من عتبة 5 دقائق (لا حاجة لخطة تجزئة حاليًا).
- **أزمنة ملفات E2E في التشغيل 3:**
  - `admin.spec.ts` (2 اختبارات): `16.4s`
  - `assessments-student.spec.ts` (3 اختبارات جديدة لـ F8B): `21.3s` (`15.3s` + `3.1s` + `2.9s`)
  - `assessments.spec.ts` (2 اختبارات): `10.4s`
  - `auth-request-errors.spec.ts` (2 اختبارات): `1.5s`
  - `auth-scenarios.spec.ts` (13 اختبارًا): `14.8s`
  - `auth.spec.ts` (7 اختبارات): `17.8s`
  - `catalog.spec.ts` (2 اختبارات): `12.4s`
  - `learning.spec.ts` (3 اختبارات): `26.4s`
  - `orders.spec.ts` (4 اختبارات): `6.0s`
  - `portal.spec.ts` (5 اختبارات): `9.4s`
  - `student-browse.spec.ts` (1 اختبار): `5.3s`
- **لقطات الشاشة المحفوظة محليًا ومفحوصة بصريًا في `docs/reports/screenshots/` (غير مسجلة في Git):**
  - `f8b-en-1280-attempt.png` (شاشة الامتحان بالإنجليزية 1280px مع `SaveIndicator` و`TimerBadge` وتنبيه مغادرة التبويب ولوحة الأسئلة الجانبية)
  - `f8b-en-1280-result.png` (شاشة النتيجة والمراجعة الفورية للواجب بالإنجليزية 1280px مع الدرجة والتفسير)
  - `f8b-ar-375-assessments.png` (قائمة تقييمات الطالب بالعربية RTL على عرض 375px)
  - `f8b-ar-375-palette-drawer.png` (درج التنقل بين الأسئلة بالعربية RTL على عرض 375px)

## 8. حدود وضع التشغيل الحي (Live Mode Capabilities)

| علم القدرة              | Mock   | Live    | التبرير والسلوك في وضع live                                                                                                                              |
| ----------------------- | ------ | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `attemptDeadlineField`  | `true` | `true`  | الخادم الحالي يعيد `expiresAt` (`referencebackend/src/modules/attempt/attempt.utils.js:114`)؛ المحول يقرأه ويطبّعه إلى `deadlineAt`.                     |
| `studentAssessmentList` | `true` | `false` | الخادم الحالي لا يوفّر `GET /me/assessments` أو `GET /me/assessments/:id` للطالب (`GET /assessments/my` للمعلم فقط). تظهر رسالة توضيحية هادئة دون أعطال. |
| `attemptTabLeaves`      | `true` | `false` | `PATCH /attempts/:id/answers` في الخادم الحالي لا يقبل `tabLeaves`. يحذف المحول الحقل تلقائيًا في وضع live.                                              |
| `resultsVisibility`     | `true` | `false` | الخادم الحالي لا يعيد `resultsVisible` أو `resultsAvailableAt` أو `review` (الإجابات الصحيحة والتفسير) للطالب.                                           |
| `quizUnlockState`       | `true` | `false` | الخادم الحالي لا يوفّر حالة فتح اختبار الحصة أو رمز الخطأ `QUIZ_NOT_UNLOCKED`. تعرض صفحة اختبار الحصة حالة توضيحية مع رابط عودة للحصة.                   |
| `meAttemptsList`        | `true` | `false` | `GET /attempts` في الخادم الحالي للمعلم/الإدارة فقط ولا يوجد `GET /me/attempts`. تعرض `/student/results` حالة توضيحية هادئة.                             |

## 9. تقرير الفرع غير المعروف (`fix/frontend-hardening`) — للقراءة فقط ودون تقييم

لم يتم دمج الفرع `fix/frontend-hardening` أو التبديل إليه أو إعادة أساسه أو تعديله أو حذفه خلال F8B.

- **نتيجة `git log --oneline main..fix/frontend-hardening`:** لا توجد commits غير مدمجة (مخرج فارغ؛ لأن الدمج `3ed2914 Merge pull request #6 from Abda11a20/merge/frontend-hardening` موجود بالفعل في تاريخ `main`).
- **سجل الـ commits الثلاث للفرع (`git log --oneline 28f4a16^..cfdc13f`):**
  - `cfdc13f refactor(portal,api,config): enforce feature boundaries and guardrails (FE-17..FE-19)`
  - `8314238 fix(portal,api,ui): harden CSP/HSTS, uploads, orders, query retries, and UI a11y/RTL (FE-10..FE-16)`
  - `28f4a16 fix(portal,api,ui): harden Batch 1 security, auth, player, and dev gallery i18n (FE-01..FE-09)`
- **ملخص التغييرات حسب المنطقة (`git diff --stat 28f4a16^..cfdc13f` — إجمالي 207 ملفًا، `+2190 / -1194` سطرًا):**
  - `apps/portal`: 113 ملفًا
  - `packages/api`: 57 ملفًا
  - `packages/ui`: 23 ملفًا
  - `tools/lint-fixtures`: 5 ملفات
  - `packages/config`, `pnpm-lock.yaml`, `tools/eslint-rules`, `.dependency-cruiser.cjs`, `.github/workflows`, `.env.example`, `.gitignore`, `docs/security.md`, `.prettierignore`: ملف واحد لكل منها.

## 10. سجل الالتزامات على الفرع (`feat/f8b-assessments-student`)

```text
03fcda7 docs(f8b): document student attempts contract, differences, and ADRs
19a951e feat(api): add student assessments and attempt contracts, adapters, endpoints, and mocks
9089b96 feat(ui): add QuestionPalette, SaveIndicator, and TimerBadge primitives
e529c62 feat(portal): implement useAttemptSession state machine with ordered autosave and timer
e30cf25 feat(portal): add student assessments list, intro, and results pages
08bfde5 feat(portal): add student attempt taking, result review, and lesson quiz pages
b7f0d9e test(portal): cover student assessments, attempts, results, and lesson quiz scenarios
e571744 test(e2e): cover student exam, homework, offline recovery, timer expiry, quiz, and RTL
8d28407 fix(e2e): await lesson detail load before switching to replacement session
(يليها التزام التوثيق والتقرير النهائي لـ F8B)
```

## 11. إجراءات متبقية على المالك قبل القبول/الدمج

1. تشغيل `pnpm audit:prod` و`pnpm audit:full` من جهتك ومراجعة النتيجة (لم يُشغّلا هنا وفق القواعد).
2. مراجعة اللقطات المحلية الأربع في `docs/reports/screenshots/f8b-*.png`.
3. مراجعة `docs/api-target-attempts.md` و`docs/contract-differences.md` مع مطور الباك إند لتفعيل قدرات وضع live تدريجيًا.

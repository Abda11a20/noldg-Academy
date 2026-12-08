import { useTranslation } from "react-i18next";
import { Alert, Button, Heading, Stack, Text } from "@noldg/ui";
import { useAuthSnapshot } from "../../../shared/auth/auth-store";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";
import { DeleteAccountSection } from "../../account/index";
import { LegalPageShell } from "../components/LegalPageShell";

const COPY = {
  ar: {
    title: "طلب حذف الحساب والبيانات",
    updatedAt: "أكاديمية نولدج · إدارة الخصوصية",
    intro:
      "يمكنك حذف حسابك في أكاديمية نولدج وإزالة بياناتك الشخصية نهائيًا من داخل التطبيق أو مباشرة من خلال هذه الصفحة.",
    stepsHeading: "خطوات حذف الحساب",
    steps: [
      "من داخل تطبيق نولدج: افتح «الحساب» ← «الأمان وكلمة المرور» ← «حذف الحساب نهائيًا»، ثم أدخل كلمة المرور الحالية لتأكيد الحذف.",
      "من خلال هذه الصفحة: سجّل الدخول بحسابك ثم أكّد الحذف مباشرة بكلمة المرور.",
    ],
    dataHeading: "البيانات التي يتم حذفها والبيانات المحفوظة قانونيًا",
    deletedNote:
      "يتم فورًا حذف وتجهيل: الاسم، رقم الهاتف، رقم ولي الأمر، الأجهزة المسجلة، رموز الإشعارات، وجميع الجلسات النشطة.",
    retainedNote:
      "يُحتفظ فقط بسجلات الفواتير المحاسبية مجهّلة الهوية (بدون اسم أو رقم هاتف) التزامًا بالمتطلبات القانونية والضريبية.",
    signInHeading: "هل تريد حذف حسابك الآن؟",
    signInBody: "سجّل الدخول بحسابك للعودة تلقائيًا إلى هذه الصفحة وإتمام الحذف الفوري.",
    signInCta: "تسجيل الدخول لحذف الحساب",
    superAdminNotice: "لا يمكن حذف حساب المدير العام ذاتيًا من هذه الصفحة.",
  },
  en: {
    title: "Account & Data Deletion",
    updatedAt: "Noldg Academy · Privacy Controls",
    intro:
      "You can permanently delete your Noldg Academy account and erase your personal data either inside the Android app or directly on this web page.",
    stepsHeading: "How to delete your account",
    steps: [
      "Inside the Noldg app: open Account -> Security & password -> Delete account permanently, then confirm with your current password.",
      "On this web page: sign in to your account below and confirm permanent deletion with your password.",
    ],
    dataHeading: "Data deleted vs. retained",
    deletedNote:
      "Immediately deleted or anonymized: your full name, phone number, guardian phone, registered devices, push tokens, notifications, and active sessions.",
    retainedNote:
      "Retained without personal identifiers: immutable accounting ledger entries required for statutory financial compliance.",
    signInHeading: "Delete your account now",
    signInBody: "Sign in to return directly to this page and complete instant account deletion.",
    signInCta: "Sign in to delete account",
    superAdminNotice: "Super administrator accounts cannot be self-deleted from this page.",
  },
} as const;

/** Public web URL for Google Play Data Safety account deletion compliance. */
export function DeleteAccountPage() {
  const { i18n } = useTranslation();
  const { status, user } = useAuthSnapshot();
  const lang = i18n.resolvedLanguage?.startsWith("en") ? "en" : "ar";
  const copy = COPY[lang];
  const loginReturnUrl = `${ROUTE_PATHS.login}?returnTo=${encodeURIComponent(ROUTE_PATHS.deleteAccount)}`;

  return (
    <LegalPageShell intro={copy.intro} title={copy.title} updatedAt={copy.updatedAt}>
      <section className="space-y-2">
        <Heading level={2} size="md">
          {copy.stepsHeading}
        </Heading>
        <ol className="list-decimal space-y-1.5 ps-5 text-sm text-foreground-muted">
          {copy.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>

      <section className="space-y-2">
        <Heading level={2} size="md">
          {copy.dataHeading}
        </Heading>
        <Text size="sm" tone="muted">
          {copy.deletedNote}
        </Text>
        <Text size="sm" tone="muted">
          {copy.retainedNote}
        </Text>
      </section>

      {status === "authenticated" && user ? (
        user.role === "super_admin" ? (
          <Alert tone="info">{copy.superAdminNotice}</Alert>
        ) : (
          <DeleteAccountSection />
        )
      ) : (
        <section className="border-t border-border pt-6">
          <Stack spacing="sm">
            <Heading level={2} size="md">
              {copy.signInHeading}
            </Heading>
            <Text size="sm" tone="muted">
              {copy.signInBody}
            </Text>
            <div>
              <Button size="lg" to={loginReturnUrl}>
                {copy.signInCta}
              </Button>
            </div>
          </Stack>
        </section>
      )}
    </LegalPageShell>
  );
}

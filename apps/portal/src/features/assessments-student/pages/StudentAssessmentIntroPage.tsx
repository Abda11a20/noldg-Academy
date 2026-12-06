import { useNavigate, useParams } from "react-router";
import { useTranslation } from "react-i18next";
import {
  Alert,
  Badge,
  Button,
  DescriptionList,
  EditorialHighlight,
  ErrorState,
  Heading,
  Icon,
  SectionHeader,
  Skeleton,
  SurfacePanel,
  type DescriptionItem,
} from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import {
  StudentAttemptErrorCodeSchema,
  type StudentAssessmentDetail,
  type StudentAttemptErrorCode,
} from "@noldg/api/contracts/attempts";
import { AppError } from "@noldg/api/errors";
import { isForbiddenError } from "../../../shared/errors/isForbiddenError";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { useStartAttempt, useStudentAssessmentDetail } from "../hooks/useStudentAssessmentQueries";
import { getStudentAttemptPath } from "../routes";
import { AssessmentIntroMobileView } from "../components/AssessmentIntroMobileView";
import { PastAttemptsList } from "../components/PastAttemptsList";
import {
  assessmentTypeTone,
  availabilityTone,
  formatAssessmentWindow,
} from "../components/assessment-display-helpers";

function resolveBlockCode(error: unknown): StudentAttemptErrorCode | null {
  if (!(error instanceof AppError)) return null;
  const parsed = StudentAttemptErrorCodeSchema.safeParse(error.code);
  return parsed.success ? parsed.data : null;
}

function IntroErrorView({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const { t } = useTranslation("studentAssessments");
  const { t: tCommon } = useTranslation("common");
  if (isForbiddenError(error)) {
    return (
      <ErrorState description={t("intro.forbiddenDescription")} title={t("intro.forbiddenTitle")} />
    );
  }
  if (error instanceof AppError && error.status === 404) {
    return (
      <ErrorState
        action={
          <Button to={ROUTE_PATHS.studentAssessments} variant="secondary">
            {t("intro.backToList")}
          </Button>
        }
        description={t("intro.notFoundDescription")}
        title={t("intro.notFoundTitle")}
      />
    );
  }
  return (
    <ErrorState
      description={t("intro.loadErrorDescription")}
      onRetry={onRetry}
      retryLabel={tCommon("retry")}
      title={t("intro.loadErrorTitle")}
    />
  );
}

function IntroActionSection({
  detail,
  starting,
  startError,
  onStart,
}: {
  detail: StudentAssessmentDetail;
  starting: boolean;
  startError: unknown;
  onStart: () => void;
}) {
  const { t } = useTranslation("studentAssessments");
  const runtimeCode = resolveBlockCode(startError);
  const blockCode = runtimeCode ?? detail.blockReason ?? null;

  return (
    <div className="flex flex-col gap-3">
      {blockCode ? (
        <Alert role="alert" tone="warning">
          {t(`blocks.${blockCode}`)}
        </Alert>
      ) : null}
      {startError && !runtimeCode ? (
        <Alert role="alert" tone="danger">
          {t("intro.loadErrorDescription")}
        </Alert>
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        {detail.currentAttemptId ? (
          <Button to={getStudentAttemptPath(detail.currentAttemptId)} variant="primary">
            {t("intro.continueAction")}
          </Button>
        ) : (
          <Button
            disabled={!detail.canStart || starting}
            loading={starting}
            onClick={onStart}
            variant="primary"
          >
            {starting ? t("intro.starting") : t("intro.startAction")}
          </Button>
        )}
        <Button to={ROUTE_PATHS.studentAssessments} variant="secondary">
          {t("intro.backToList")}
        </Button>
      </div>
    </div>
  );
}

function DesktopIntroView({
  detail,
  rules,
  language,
  starting,
  startError,
  onStart,
}: {
  detail: StudentAssessmentDetail;
  rules: readonly string[];
  language: string;
  starting: boolean;
  startError: unknown;
  onStart: () => void;
}) {
  const { t } = useTranslation("studentAssessments");
  const summaryItems: DescriptionItem[] = [
    { term: t("intro.fields.type"), description: t(`types.${detail.type}`) },
    { term: t("intro.fields.course"), description: detail.course.name },
    { term: t("intro.fields.teacher"), description: detail.teacher.name },
    {
      term: t("intro.fields.window"),
      description: formatAssessmentWindow(detail.windowStart, detail.windowEnd, language, {
        range: (start, end) => t("list.windowRange", { start, end }),
        startsAt: (start) => t("list.windowStartsAt", { start }),
        endsAt: (end) => t("list.windowEndsAt", { end }),
        openEnded: t("list.windowOpenEnded"),
      }),
    },
    {
      term: t("intro.fields.duration"),
      description: detail.durationMinutes
        ? t("intro.durationMinutes", { count: detail.durationMinutes })
        : t("intro.noTimer"),
    },
    { term: t("intro.fields.questions"), description: String(detail.questionCount) },
    {
      term: t("intro.fields.attempts"),
      description: t("list.attemptsFraction", {
        used: detail.attemptsUsed,
        max: detail.maxAttempts,
      }),
    },
  ];

  return (
    <section className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge size="sm" tone={assessmentTypeTone(detail.type)}>
            {t(`types.${detail.type}`)}
          </Badge>
          <Badge size="sm" tone={availabilityTone(detail.availability)}>
            {t(`availability.${detail.availability}`)}
          </Badge>
        </div>
        <Heading className="text-3xl" level={1} size="xl">
          <EditorialHighlight>{detail.title}</EditorialHighlight>
        </Heading>
      </header>

      <SurfacePanel className="space-y-4">
        <SectionHeader title={t("intro.summaryHeading")} />
        <DescriptionList columns={2} items={summaryItems} />
      </SurfacePanel>

      <SurfacePanel className="space-y-4">
        <SectionHeader title={t("intro.rulesHeading")} />
        <ul className="divide-y divide-border">
          {rules.map((rule) => (
            <li className="flex items-start gap-3 py-3 text-sm text-foreground" key={rule}>
              <Icon className="mt-0.5 shrink-0" color="primary" name="check" size="sm" />
              <span>{rule}</span>
            </li>
          ))}
        </ul>
        <div className="pt-2">
          <IntroActionSection
            detail={detail}
            onStart={onStart}
            startError={startError}
            starting={starting}
          />
        </div>
      </SurfacePanel>

      <SurfacePanel>
        <PastAttemptsList attempts={detail.pastAttempts} />
      </SurfacePanel>
    </section>
  );
}

/** Renders separated Mobile and Desktop assessment intro views with rules, start action, and past attempts. */
export function StudentAssessmentIntroPage() {
  const { assessmentId = "" } = useParams();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation("studentAssessments");
  const layoutMode = useLayoutMode();
  const detailQuery = useStudentAssessmentDetail(assessmentId, capabilities.studentAssessmentList);
  const startMutation = useStartAttempt();

  if (!capabilities.studentAssessmentList) {
    return (
      <section className="flex flex-col gap-5">
        <Heading level={1}>{t("intro.summaryHeading")}</Heading>
        <Alert title={t("intro.unavailableTitle")} tone="info">
          {t("intro.unavailableDescription")}
        </Alert>
      </section>
    );
  }

  if (detailQuery.isPending) return <Skeleton height="lg" />;
  if (detailQuery.isError) {
    return <IntroErrorView error={detailQuery.error} onRetry={() => void detailQuery.refetch()} />;
  }

  const detail = detailQuery.data;
  const rules = [
    t("intro.rules.autosave"),
    t("intro.rules.oneWaySubmit"),
    t("intro.rules.deadline"),
    detail.maxTabLeaves !== undefined
      ? t("intro.rules.tabLeavesLimit", { count: detail.maxTabLeaves })
      : t("intro.rules.tabLeaves"),
    ...detail.rules,
  ];

  const handleStart = async () => {
    try {
      const attempt = await startMutation.mutateAsync(detail.id);
      void navigate(getStudentAttemptPath(attempt.id));
    } catch {
      // Handled inline via startMutation.error.
    }
  };

  if (layoutMode === "mobile") {
    const runtimeCode = resolveBlockCode(startMutation.error);
    return (
      <AssessmentIntroMobileView
        blockCode={runtimeCode ?? detail.blockReason ?? null}
        detail={detail}
        genericError={Boolean(startMutation.error && !runtimeCode)}
        onStart={() => void handleStart()}
        rules={rules}
        starting={startMutation.isPending}
      />
    );
  }

  return (
    <DesktopIntroView
      detail={detail}
      language={i18n.language}
      onStart={() => void handleStart()}
      rules={rules}
      startError={startMutation.error}
      starting={startMutation.isPending}
    />
  );
}

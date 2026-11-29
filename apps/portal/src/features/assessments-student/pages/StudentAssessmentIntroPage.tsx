import { useNavigate, useParams } from "react-router";
import { useTranslation } from "react-i18next";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  DescriptionList,
  ErrorState,
  Heading,
  Skeleton,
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
import { useStartAttempt, useStudentAssessmentDetail } from "../hooks/useStudentAssessmentQueries";
import { getStudentAttemptPath } from "../routes";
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

/** Renders the assessment overview, plain-language rules, start/continue action, and past attempts. */
export function StudentAssessmentIntroPage() {
  const { assessmentId = "" } = useParams();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation("studentAssessments");
  const { t: tCommon } = useTranslation("common");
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
    if (isForbiddenError(detailQuery.error)) {
      return (
        <ErrorState
          description={t("intro.forbiddenDescription")}
          title={t("intro.forbiddenTitle")}
        />
      );
    }
    if (detailQuery.error instanceof AppError && detailQuery.error.status === 404) {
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
        onRetry={() => void detailQuery.refetch()}
        retryLabel={tCommon("retry")}
        title={t("intro.loadErrorTitle")}
      />
    );
  }

  const detail = detailQuery.data;
  const summaryItems: DescriptionItem[] = [
    { term: t("intro.fields.type"), description: t(`types.${detail.type}`) },
    { term: t("intro.fields.course"), description: detail.course.name },
    { term: t("intro.fields.teacher"), description: detail.teacher.name },
    {
      term: t("intro.fields.window"),
      description: formatAssessmentWindow(detail.windowStart, detail.windowEnd, i18n.language, {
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

  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <Heading level={1}>{detail.title}</Heading>
        <Badge size="sm" tone={assessmentTypeTone(detail.type)}>
          {t(`types.${detail.type}`)}
        </Badge>
        <Badge size="sm" tone={availabilityTone(detail.availability)}>
          {t(`availability.${detail.availability}`)}
        </Badge>
      </div>

      <Card>
        <CardBody className="flex flex-col gap-4">
          <Heading level={2}>{t("intro.summaryHeading")}</Heading>
          <DescriptionList columns={2} items={summaryItems} />
        </CardBody>
      </Card>

      <Card>
        <CardBody className="flex flex-col gap-4">
          <Heading level={2}>{t("intro.rulesHeading")}</Heading>
          <ul className="list-disc space-y-2 ps-5 text-foreground">
            {rules.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
          <IntroActionSection
            detail={detail}
            onStart={() => void handleStart()}
            startError={startMutation.error}
            starting={startMutation.isPending}
          />
        </CardBody>
      </Card>

      <PastAttemptsList attempts={detail.pastAttempts} />
    </section>
  );
}

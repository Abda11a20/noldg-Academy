import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { CourseStudent, Question } from "@noldg/api/contracts/assessments";
import {
  Alert,
  Breadcrumbs,
  Button,
  ConfirmDialog,
  Container,
  EditorialHighlight,
  Heading,
  StickyBottomBar,
  SurfacePanel,
  TextField,
} from "@noldg/ui";
import { getTeacherCoursePath } from "../../../shared/navigation/routes";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import type {
  AssessmentBuilderDraft,
  BuilderValidationKey,
  EditableAssessmentType,
} from "../utils/builder-validation";
import { AssessmentAudienceFields } from "./AssessmentAudienceFields";
import { AssessmentQuestionsSection } from "./AssessmentQuestionsSection";
import { AssessmentRulesFields } from "./AssessmentRulesFields";
import { AssessmentScheduleFields } from "./AssessmentScheduleFields";

export interface AssessmentBuilderFormProps {
  courseId: string;
  type: EditableAssessmentType;
  isEdit: boolean;
  isDraftStatus: boolean;
  draft: AssessmentBuilderDraft;
  locked: boolean;
  pending: boolean;
  validationError: BuilderValidationKey | null;
  serverError: string | null;
  hasLegacyQuestions: boolean;
  questions: readonly Question[];
  orderedQuestions: readonly { id: string; label: string }[];
  students: readonly CourseStudent[];
  studentsLoading: boolean;
  questionSearch: string;
  subjectFilter: string;
  lessonFilter: string;
  difficultyFilter: string;
  studentSearch: string;
  leaveBlocked: boolean;
  onDraftChange: <K extends keyof AssessmentBuilderDraft>(
    field: K,
    value: AssessmentBuilderDraft[K],
  ) => void;
  onQuestionSearchChange: (value: string) => void;
  onSubjectFilterChange: (value: string) => void;
  onLessonFilterChange: (value: string) => void;
  onDifficultyFilterChange: (value: string) => void;
  onStudentSearchChange: (value: string) => void;
  onMoveQuestion: (index: number, direction: "up" | "down") => void;
  onRemoveQuestion: (id: string) => void;
  onSaveDraft: () => void;
  onSaveAndPublish: () => void;
  onConfirmLeave: () => void;
  onCancelLeave: (open: boolean) => void;
}

function BuilderSection({ isMobile, children }: { isMobile: boolean; children: ReactNode }) {
  if (isMobile) return <div className="space-y-4">{children}</div>;
  return <SurfacePanel className="space-y-5">{children}</SurfacePanel>;
}

function BuilderHeader({
  isMobile,
  courseId,
  pageTitle,
  locked,
  serverError,
}: {
  isMobile: boolean;
  courseId: string;
  pageTitle: string;
  locked: boolean;
  serverError: string | null;
}) {
  const { t } = useTranslation("assessments");
  return (
    <>
      {!isMobile ? (
        <>
          <Breadcrumbs
            items={[
              { label: t("course"), to: getTeacherCoursePath(courseId) },
              { label: pageTitle },
            ]}
            label={t("breadcrumbs")}
          />
          <Heading className="text-3xl" level={1} size="xl">
            <EditorialHighlight>{pageTitle}</EditorialHighlight>
          </Heading>
        </>
      ) : null}
      {locked ? <Alert tone="info">{t("lockedNotice")}</Alert> : null}
      {serverError ? (
        <Alert role="alert" tone="danger">
          {serverError}
        </Alert>
      ) : null}
    </>
  );
}

function BuilderActionBar({
  isMobile,
  isEdit,
  isDraftStatus,
  canSubmit,
  pending,
  onSaveDraft,
  onSaveAndPublish,
}: {
  isMobile: boolean;
  isEdit: boolean;
  isDraftStatus: boolean;
  canSubmit: boolean;
  pending: boolean;
  onSaveDraft: () => void;
  onSaveAndPublish: () => void;
}) {
  const { t } = useTranslation("assessments");
  const actions = (
    <div className="flex flex-wrap gap-3">
      <Button
        className={isMobile ? "flex-1 shadow-none" : "shadow-none"}
        disabled={!canSubmit}
        loading={pending}
        onClick={onSaveDraft}
        size={isMobile ? "lg" : "md"}
        variant="secondary"
      >
        {t(isEdit ? "saveChanges" : "saveDraft")}
      </Button>
      {isDraftStatus ? (
        <Button
          className={isMobile ? "flex-1 shadow-none" : ""}
          disabled={!canSubmit}
          loading={pending}
          onClick={onSaveAndPublish}
          size={isMobile ? "lg" : "md"}
        >
          {t("saveAndPublish")}
        </Button>
      ) : null}
    </div>
  );
  return isMobile ? (
    <StickyBottomBar>{actions}</StickyBottomBar>
  ) : (
    <SurfacePanel>{actions}</SurfacePanel>
  );
}

/** Renders the full exam/homework builder across Mobile (`teacher_3.html`) and Desktop SurfacePanels. */
export function AssessmentBuilderForm(props: AssessmentBuilderFormProps) {
  const { t } = useTranslation("assessments");
  const isMobile = useLayoutMode() === "mobile";
  const { draft, locked, onDraftChange } = props;
  const pageTitle = t(props.isEdit ? "editTitle" : "builderTitle", { type: t(props.type) });
  const canSubmit = !props.pending && props.validationError === null;

  const body = (
    <section className={isMobile ? "space-y-5 pb-28" : "space-y-6"}>
      <BuilderHeader
        courseId={props.courseId}
        isMobile={isMobile}
        locked={locked}
        pageTitle={pageTitle}
        serverError={props.serverError}
      />

      <BuilderSection isMobile={isMobile}>
        <TextField
          disabled={locked}
          id="assessment-title"
          label={t("titleLabel")}
          onChange={(event) => onDraftChange("title", event.currentTarget.value)}
          required
          value={draft.title}
        />
        <AssessmentScheduleFields
          duration={draft.duration}
          end={draft.end}
          locked={locked}
          maxAttempts={draft.maxAttempts}
          onDurationChange={(value) => onDraftChange("duration", value)}
          onEndChange={(value) => onDraftChange("end", value)}
          onMaxAttemptsChange={(value) => onDraftChange("maxAttempts", value)}
          onStartChange={(value) => onDraftChange("start", value)}
          start={draft.start}
          type={props.type}
        />
      </BuilderSection>

      <BuilderSection isMobile={isMobile}>
        <AssessmentRulesFields
          locked={locked}
          maxTabLeaves={draft.maxTabLeaves}
          onMaxTabLeavesChange={(value) => onDraftChange("maxTabLeaves", value)}
          onRandomCountChange={(value) => onDraftChange("randomCount", value)}
          onShowResultsChange={(value) => onDraftChange("showResults", value)}
          onShuffleChange={(value) => onDraftChange("shuffle", value)}
          poolSize={draft.selectedIds.length}
          randomCount={draft.randomCount}
          showResults={draft.showResults}
          shuffle={draft.shuffle}
        />
      </BuilderSection>

      <BuilderSection isMobile={isMobile}>
        <AssessmentAudienceFields
          locked={locked}
          onStudentIdsChange={(values) => onDraftChange("studentIds", values)}
          onStudentSearchChange={props.onStudentSearchChange}
          onTargetModeChange={(value) => onDraftChange("targetMode", value)}
          studentIds={draft.studentIds}
          studentSearch={props.studentSearch}
          students={props.students}
          studentsLoading={props.studentsLoading}
          targetMode={draft.targetMode}
        />
      </BuilderSection>

      <BuilderSection isMobile={isMobile}>
        <AssessmentQuestionsSection
          difficultyFilter={props.difficultyFilter}
          hasLegacyQuestions={props.hasLegacyQuestions}
          lessonFilter={props.lessonFilter}
          locked={locked}
          onDifficultyFilterChange={props.onDifficultyFilterChange}
          onLessonFilterChange={props.onLessonFilterChange}
          onMoveQuestion={props.onMoveQuestion}
          onQuestionSearchChange={props.onQuestionSearchChange}
          onRemoveQuestion={props.onRemoveQuestion}
          onSelectedIdsChange={(values) => onDraftChange("selectedIds", values)}
          onSubjectFilterChange={props.onSubjectFilterChange}
          orderedQuestions={props.orderedQuestions}
          questionSearch={props.questionSearch}
          questions={props.questions}
          selectedIds={draft.selectedIds}
          subjectFilter={props.subjectFilter}
        />
      </BuilderSection>

      {props.validationError ? (
        <Alert tone="info">{t(`validation.${props.validationError}`)}</Alert>
      ) : null}

      <BuilderActionBar
        canSubmit={canSubmit}
        isDraftStatus={props.isDraftStatus}
        isEdit={props.isEdit}
        isMobile={isMobile}
        onSaveAndPublish={props.onSaveAndPublish}
        onSaveDraft={props.onSaveDraft}
        pending={props.pending}
      />

      <ConfirmDialog
        cancelLabel={t("leaveStay")}
        closeLabel={t("closeDialog")}
        confirmLabel={t("leaveConfirm")}
        description={t("leaveDescription")}
        onConfirm={props.onConfirmLeave}
        onOpenChange={props.onCancelLeave}
        open={props.leaveBlocked}
        title={t("leaveTitle")}
      />
    </section>
  );

  return isMobile ? body : <Container size="md">{body}</Container>;
}

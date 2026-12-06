import {
  Badge,
  Button,
  EditorialRow,
  EmptyState,
  Heading,
  Icon,
  SearchField,
  SegmentTabs,
} from "@noldg/ui";
import type { Question, QuestionEntry } from "@noldg/api/contracts/assessments";
import { formatNumber } from "../../../shared/i18n/formatting";
import type { QuestionBankLabels } from "../types";

function isSupportedQuestion(entry: QuestionEntry): entry is Question {
  return !("supported" in entry);
}

function buildQuestionSubtitle(entry: QuestionEntry, labels: QuestionBankLabels): string {
  if (!isSupportedQuestion(entry)) {
    return labels.unsupportedLegacy.replace("{{type}}", entry.legacyType);
  }
  const diff = entry.difficulty ? labels[entry.difficulty] : labels.noDifficulty;
  const count = labels.questionCount.replace("{{count}}", String(entry.options.length));
  return `${diff} · ${count}`;
}

/** Mobile & APK question bank list matching `teacher_3.html` (`بنك الأسئلة`) with numbered hairline rows. */
export function QuestionBankMobileList({
  entries,
  search,
  difficultyFilter,
  filtersDisabled,
  labels,
  onSearch,
  onDifficultyChange,
  onCreate,
  onEdit,
  onPreview,
}: {
  entries: readonly QuestionEntry[];
  search: string;
  difficultyFilter: string;
  filtersDisabled: boolean;
  labels: QuestionBankLabels;
  onSearch: (value: string) => void;
  onDifficultyChange: (value: string) => void;
  onCreate: () => void;
  onEdit: (question: Question) => void;
  onPreview: (question: Question) => void;
}) {
  return (
    <div className="space-y-4 pb-6">
      <header className="flex items-center justify-between gap-3">
        <Heading className="text-3xl" level={1} size="xl">
          {labels.title}
        </Heading>
        <Button iconStart="plus" onClick={onCreate} size="sm">
          {labels.createQuestion}
        </Button>
      </header>
      <SearchField
        label={labels.searchLabel}
        onChange={(event) => onSearch(event.currentTarget.value)}
        placeholder={labels.searchPlaceholder}
        value={search}
      />
      {!filtersDisabled ? (
        <SegmentTabs
          items={[
            { value: "all", label: labels.allDifficulties },
            { value: "easy", label: labels.easy },
            { value: "medium", label: labels.medium },
            { value: "hard", label: labels.hard },
          ]}
          label={labels.difficultyFilter}
          onValueChange={(value) => onDifficultyChange(value === "all" ? "" : value)}
          value={difficultyFilter || "all"}
        />
      ) : null}
      {entries.length === 0 ? (
        <EmptyState description={labels.emptyDescription} icon="book" title={labels.emptyTitle} />
      ) : (
        <div>
          {entries.map((entry, idx) => {
            const supported = isSupportedQuestion(entry);
            return (
              <EditorialRow
                key={entry.id}
                leading={
                  <span className="inline-block w-8 text-center font-display text-2xl font-bold leading-none tabular-nums text-foreground">
                    {formatNumber(idx + 1)}
                  </span>
                }
                {...(supported ? { onClick: () => onPreview(entry) } : {})}
                subtitle={buildQuestionSubtitle(entry, labels)}
                title={entry.text}
                trailing={
                  supported ? (
                    <div className="flex items-center gap-1.5">
                      <Badge size="sm" tone={entry.status === "active" ? "primary" : "neutral"}>
                        {labels[entry.status]}
                      </Badge>
                      <Button
                        aria-label={labels.editQuestion}
                        onClick={(event) => {
                          event.stopPropagation();
                          onEdit(entry);
                        }}
                        size="sm"
                        variant="ghost"
                      >
                        <Icon color="muted" name="edit" size="sm" />
                      </Button>
                    </div>
                  ) : (
                    <Badge size="sm" tone="neutral">
                      {labels.unsupportedType}
                    </Badge>
                  )
                }
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

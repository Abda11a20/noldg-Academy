import {
  Alert,
  Button,
  Container,
  EditorialHighlight,
  Heading,
  Pagination,
  SurfacePanel,
} from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import type { QuestionEntry } from "@noldg/api/contracts/assessments";
import { useListUrlState } from "../../../shared/navigation/useListUrlState";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { QUESTION_PAGE_SIZE_OPTIONS } from "../constants";
import { QuestionBankDialogs } from "./QuestionBankDialogs";
import { QuestionBankMobileList } from "./QuestionBankMobileList";
import { QuestionFilters } from "./QuestionFilters";
import { QuestionList as QuestionListView } from "./QuestionList";
import type { QuestionBankLabels } from "../types";
import { useQuestions } from "../hooks/useQuestions";

export interface QuestionBankContentProps {
  list: ReturnType<typeof useListUrlState>;
  questions: ReturnType<typeof useQuestions>;
  data: { items: QuestionEntry[]; page: number; pageSize: number; total: number };
  labels: QuestionBankLabels;
}

/** Composes list controls, capability notices, results, pagination, and dialogs across Mobile and Desktop. */
export function QuestionBankContent({ list, questions, data, labels }: QuestionBankContentProps) {
  const isMobile = useLayoutMode() === "mobile";
  const updateFilter = (key: string, value: string) => {
    const filters = { ...list.state.filters };
    if (value) filters[key] = value;
    else delete filters[key];
    list.setFilters(filters);
  };

  const pagination = (
    <Pagination
      nextLabel={labels.next}
      onPageChange={list.setPage}
      onPageSizeChange={list.setPageSize}
      page={data.page}
      pageLabel={labels.listLabel}
      pageSize={data.pageSize}
      pageSizeLabel={labels.pageSize}
      pageSizeOptions={QUESTION_PAGE_SIZE_OPTIONS}
      pageSizePlaceholder={labels.pageSize}
      pageStatus={(page, pages) =>
        labels.page.replace("{{page}}", String(page)).replace("{{pages}}", String(pages))
      }
      previousLabel={labels.previous}
      total={data.total}
    />
  );

  return (
    <QuestionBankDialogs labels={labels} questions={questions}>
      {(actions) =>
        isMobile ? (
          <section className="space-y-4">
            <QuestionBankMobileList
              difficultyFilter={list.state.filters.difficulty ?? ""}
              entries={data.items}
              filtersDisabled={!capabilities.questionBankFilters}
              labels={labels}
              onCreate={actions.onCreate}
              onDifficultyChange={(value) => updateFilter("difficulty", value)}
              onEdit={actions.onEdit}
              onPreview={actions.onPreview}
              onSearch={list.setSearch}
              search={list.state.search}
            />
            {data.total > data.pageSize ? pagination : null}
          </section>
        ) : (
          <Container size="lg">
            <section className="space-y-6">
              <header className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                  <Heading className="text-3xl" level={1} size="xl">
                    <EditorialHighlight>{labels.title}</EditorialHighlight>
                  </Heading>
                  <p className="text-sm text-foreground-muted">{labels.description}</p>
                </div>
                <Button iconStart="plus" onClick={actions.onCreate}>
                  {labels.createQuestion}
                </Button>
              </header>
              {!capabilities.questionBankFilters ? (
                <Alert tone="info">{labels.filtersUnavailable}</Alert>
              ) : null}
              {!capabilities.questionArchive ? (
                <Alert tone="info">{labels.archiveUnavailable}</Alert>
              ) : null}
              <SurfacePanel>
                <QuestionFilters
                  disabled={!capabilities.questionBankFilters}
                  filters={list.state.filters}
                  labels={labels}
                  onFilter={updateFilter}
                  onSearch={list.setSearch}
                  search={list.state.search}
                />
              </SurfacePanel>
              {!capabilities.mcqOnly ? (
                <p className="text-sm text-foreground-muted">{labels.showingUnsupported}</p>
              ) : null}
              <SurfacePanel className="overflow-hidden" padded={false}>
                <div className="p-5">
                  <QuestionListView
                    archiveEnabled={capabilities.questionArchive}
                    entries={data.items}
                    labels={labels}
                    loading={false}
                    onArchive={actions.onArchive}
                    onEdit={actions.onEdit}
                    onPreview={actions.onPreview}
                  />
                </div>
                <div className="border-t border-border bg-surface-muted/40 px-5 py-3">
                  {pagination}
                </div>
              </SurfacePanel>
            </section>
          </Container>
        )
      }
    </QuestionBankDialogs>
  );
}

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Alert, Button, Card, CardBody, Heading, Stack, Stars, Text } from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import type { BrowseTeacherDetail } from "@noldg/api/contracts/browse";
import { getMyTeacherRating, submitTeacherRating } from "@noldg/api/endpoints/teacher-students";
import { AppError } from "@noldg/api/errors";
import { studentBrowseQueryKeys } from "../student-browse-query-keys";

export interface TeacherRatingCardProps {
  teacherId: string;
  canRate: boolean | undefined;
}

function resolveRatingErrorKey(error: unknown): "rating.ineligibleNotice" | "rating.errorGeneric" {
  if (error instanceof AppError && error.code === "RATING_NOT_ALLOWED") {
    return "rating.ineligibleNotice";
  }
  return "rating.errorGeneric";
}

function StarRatingForm({ teacherId }: { teacherId: string }) {
  const { t } = useTranslation("browse");
  const queryClient = useQueryClient();
  const [draftStars, setDraftStars] = useState<number | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const myRatingQuery = useQuery({
    queryKey: studentBrowseQueryKeys.myRating(teacherId),
    queryFn: ({ signal }) => getMyTeacherRating(teacherId, signal),
    enabled: Boolean(teacherId),
  });

  const savedStars = myRatingQuery.data?.stars ?? 0;
  const selectedStars = draftStars ?? savedStars;

  const mutation = useMutation({
    mutationFn: (stars: number) => submitTeacherRating(teacherId, { stars }),
    onSuccess: (response) => {
      setSavedNotice(true);
      setDraftStars(response.rating.stars);
      queryClient.setQueryData(studentBrowseQueryKeys.myRating(teacherId), response.rating);
      queryClient.setQueryData<BrowseTeacherDetail>(
        studentBrowseQueryKeys.detail(teacherId),
        (current) =>
          current
            ? {
                ...current,
                ratingAverage: response.summary.ratingAverage,
                ratingCount: response.summary.ratingCount,
              }
            : current,
      );
      void queryClient.invalidateQueries({ queryKey: studentBrowseQueryKeys.lists() });
    },
  });

  const onSelectStars = (value: number) => {
    setDraftStars(value);
    setSavedNotice(false);
    if (mutation.isError) mutation.reset();
  };

  return (
    <Stack spacing="sm">
      <Text size="sm" tone="muted">
        {savedStars > 0
          ? t("rating.yourCurrentRating", { stars: savedStars })
          : t("rating.selectPrompt")}
      </Text>
      <div className="flex flex-wrap items-center gap-3">
        <Stars
          disabled={mutation.isPending}
          getOptionLabel={(value) => t("rating.optionLabel", { value })}
          label={t("rating.inputLabel")}
          onChange={onSelectStars}
          value={selectedStars}
        />
        <Button
          disabled={selectedStars < 1}
          loading={mutation.isPending}
          onClick={() => mutation.mutate(selectedStars)}
          size="sm"
        >
          {savedStars > 0 ? t("rating.updateAction") : t("rating.submitAction")}
        </Button>
      </div>
      {savedNotice ? <Alert tone="success">{t("rating.savedNotice")}</Alert> : null}
      {mutation.isError ? (
        <Alert tone="danger">{t(resolveRatingErrorKey(mutation.error))}</Alert>
      ) : null}
    </Stack>
  );
}

/** Star-only (1–5) student rating card; never renders or submits a text comment field. */
export function TeacherRatingCard({ teacherId, canRate }: TeacherRatingCardProps) {
  const { t } = useTranslation("browse");
  const enabled = capabilities.ratingSubmit;

  return (
    <Card>
      <CardBody>
        <Stack spacing="md">
          <Stack spacing="sm">
            <Heading level={2} size="md">
              {t("rating.title")}
            </Heading>
            <Text size="sm" tone="muted">
              {t("rating.subtitle")}
            </Text>
          </Stack>
          {!enabled ? (
            <Alert tone="info">{t("ratingsUnavailable")}</Alert>
          ) : canRate === false ? (
            <Alert tone="info">{t("rating.ineligibleNotice")}</Alert>
          ) : (
            <StarRatingForm teacherId={teacherId} />
          )}
        </Stack>
      </CardBody>
    </Card>
  );
}

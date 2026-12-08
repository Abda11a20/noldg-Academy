import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useToast } from "@noldg/ui";
import { getLessonArchiveDownload, restoreLessonVideoArchive } from "@noldg/api/endpoints/catalog";
import { useApiErrorToast } from "../../../shared/errors/useApiErrorToast";
import { catalogQueryKeys } from "../catalog-query-keys";

function triggerArchiveDownload(url: string, fileName: string): void {
  const parsed = new URL(url);
  if (parsed.protocol !== "https:") return;
  const link = document.createElement("a");
  link.href = parsed.toString();
  link.rel = "noopener noreferrer";
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

/** Provides teacher/admin actions for restoring an archived lesson video or downloading its MP4 backup. */
export function useLessonArchiveActions(courseId: string, lessonId?: string) {
  const queryClient = useQueryClient();
  const reportError = useApiErrorToast();
  const { notify } = useToast();
  const { t } = useTranslation("catalog");

  const restoreMutation = useMutation({
    mutationFn: () => restoreLessonVideoArchive(lessonId ?? ""),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: catalogQueryKeys.lessons(courseId) });
      notify({ title: t("archiveRestoreStarted"), tone: "success" });
    },
    onError: (error) => reportError(error),
  });

  const downloadMutation = useMutation({
    mutationFn: () => getLessonArchiveDownload(lessonId ?? ""),
    onSuccess: (payload) => triggerArchiveDownload(payload.url, payload.fileName),
    onError: (error) => reportError(error),
    gcTime: 0,
  });

  return {
    restoring: restoreMutation.isPending,
    downloading: downloadMutation.isPending,
    onRestore: () => {
      if (lessonId) restoreMutation.mutate();
    },
    onDownload: () => {
      if (lessonId) downloadMutation.mutate();
    },
  };
}

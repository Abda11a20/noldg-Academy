export const ATTEMPT_AUTOSAVE_DEBOUNCE_MS = 350;
export const ATTEMPT_BACKOFF_INITIAL_MS = 1000;
export const ATTEMPT_BACKOFF_MAX_MS = 8000;
export const ATTEMPT_MAX_RETRY_ATTEMPTS = 3;
export const ATTEMPT_TAB_LEAVE_DEDUP_MS = 500;
export const ATTEMPT_WARNING_FIVE_MIN_SECONDS = 300;
export const ATTEMPT_WARNING_ONE_MIN_SECONDS = 60;

export const STUDENT_ASSESSMENT_TABS = ["open", "upcoming", "submitted", "closed"] as const;
export const STUDENT_ASSESSMENT_FILTER_TYPES = ["exam", "homework"] as const;
export const STUDENT_RESULT_FILTER_TYPES = ["exam", "homework", "quiz"] as const;
export const STUDENT_ASSESSMENT_PAGE_SIZES = [10, 20, 50] as const;

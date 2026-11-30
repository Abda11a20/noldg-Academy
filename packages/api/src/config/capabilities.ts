import { apiMode } from "../mocks/mode";

export interface AuthCapabilities {
  emailOtp: boolean;
  refreshCookie: boolean;
  studentProfileFields: boolean;
  publicCatalog: boolean;
  deviceChangeRequest: boolean;
  adminAcademicAccess: boolean;
  adminAcademicAdminWrites: boolean;
  teacherApplicationsApi: boolean;
  adminSearchAndPagination: boolean;
  bundleLessons: boolean;
  liveLessons: boolean;
  lessonWindowRules: boolean;
  lessonDrafts: boolean;
  lessonVideoProcessing: boolean;
  studentTrackFilter: boolean;
  teacherRatings: boolean;
  teacherStartingPrice: boolean;
  lessonAvailabilityField: boolean;
  teacherBrowseCourses: boolean;
  teacherBrowseFilters: boolean;
  orderNumber: boolean;
  orderExpiry: boolean;
  orderSenderRef: boolean;
  singleStepOrder: boolean;
  manualOrder: boolean;
  publicSettings: boolean;
  idempotencyKey: boolean;
  orderAdminFilters: boolean;
  orderCancellation: boolean;
  myLessonsList: boolean;
  studentLessonDetail: boolean;
  lessonProgressApi: boolean;
  streamingDelivery: boolean;
  playbackWatermark: boolean;
  attachmentDownload: boolean;
  playbackSessionApi: boolean;
  deliveryIsDownloadable: boolean;
  questionImages: boolean;
  questionArchive: boolean;
  questionMetadata: boolean;
  questionBankFilters: boolean;
  assessmentTargeting: boolean;
  assessmentRandomPool: boolean;
  assessmentShuffle: boolean;
  assessmentResultsApi: boolean;
  quizThresholdSetting: boolean;
  mcqOnly: boolean;
  studentAssessmentList: boolean;
  attemptTabLeaves: boolean;
  resultsVisibility: boolean;
  attemptDeadlineField: boolean;
  quizUnlockState: boolean;
  meAttemptsList: boolean;
  notificationsSse: boolean;
  notificationUnreadCount: boolean;
  notificationData: boolean;
  profileUpdate: boolean;
  changePassword: boolean;
  teacherProfileUpdate: boolean;
  devicesMe: boolean;
  adminDeviceRequests: boolean;
  adminStudents: boolean;
  deviceRevoke: boolean;
  dashboardStudent: boolean;
  dashboardTeacher: boolean;
  dashboardAdmin: boolean;
  teacherStudents: boolean;
  teacherGrants: boolean;
  ratingSubmit: boolean;
  financeSummary: boolean;
  financeSeries: boolean;
  financeBreakdown: boolean;
  financeLedger: boolean;
  adminSettings: boolean;
  auditLog: boolean;
  adminAccounts: boolean;
  teacherEarnings: boolean;
}

function resolveCapability(value: string | undefined, defaultValue: boolean): boolean {
  if (value === "true") return true;
  if (value === "false") return false;
  return defaultValue;
}

const modeDefault = apiMode === "mock";

/** Exposes target-auth capabilities with safe current-backend defaults and public Vite overrides. */
export const capabilities: AuthCapabilities = {
  emailOtp: resolveCapability(import.meta.env.VITE_AUTH_CAP_EMAIL_OTP, modeDefault),
  refreshCookie: resolveCapability(import.meta.env.VITE_AUTH_CAP_REFRESH_COOKIE, modeDefault),
  studentProfileFields: resolveCapability(
    import.meta.env.VITE_AUTH_CAP_STUDENT_PROFILE_FIELDS,
    true,
  ),
  publicCatalog: resolveCapability(import.meta.env.VITE_AUTH_CAP_PUBLIC_CATALOG, true),
  deviceChangeRequest: resolveCapability(
    import.meta.env.VITE_AUTH_CAP_DEVICE_CHANGE_REQUEST,
    modeDefault,
  ),
  adminAcademicAccess: resolveCapability(import.meta.env.VITE_ADMIN_ACADEMIC_ACCESS, true),
  adminAcademicAdminWrites: resolveCapability(
    import.meta.env.VITE_ADMIN_ACADEMIC_ADMIN_WRITES,
    true,
  ),
  teacherApplicationsApi: resolveCapability(import.meta.env.VITE_TEACHER_APPLICATIONS_API, true),
  adminSearchAndPagination: resolveCapability(import.meta.env.VITE_ADMIN_SEARCH_PAGINATION, true),
  bundleLessons: resolveCapability(import.meta.env.VITE_CATALOG_CAP_BUNDLE_LESSONS, modeDefault),
  liveLessons: resolveCapability(import.meta.env.VITE_CATALOG_CAP_LIVE_LESSONS, false),
  lessonWindowRules: resolveCapability(import.meta.env.VITE_CATALOG_CAP_LESSON_WINDOW_RULES, true),
  lessonDrafts: resolveCapability(import.meta.env.VITE_CATALOG_CAP_LESSON_DRAFTS, true),
  lessonVideoProcessing: resolveCapability(
    import.meta.env.VITE_CATALOG_CAP_VIDEO_PROCESSING,
    modeDefault,
  ),
  studentTrackFilter: resolveCapability(import.meta.env.VITE_BROWSE_TRACK_FILTER, modeDefault),
  teacherRatings: resolveCapability(import.meta.env.VITE_BROWSE_TEACHER_RATINGS, true),
  teacherStartingPrice: resolveCapability(import.meta.env.VITE_BROWSE_STARTING_PRICE, modeDefault),
  lessonAvailabilityField: resolveCapability(import.meta.env.VITE_BROWSE_LESSON_AVAILABILITY, true),
  teacherBrowseCourses: resolveCapability(import.meta.env.VITE_BROWSE_TEACHER_COURSES, modeDefault),
  teacherBrowseFilters: resolveCapability(import.meta.env.VITE_BROWSE_TEACHER_FILTERS, modeDefault),
  orderNumber: resolveCapability(import.meta.env.VITE_ORDER_CAP_NUMBER, true),
  orderExpiry: resolveCapability(import.meta.env.VITE_ORDER_CAP_EXPIRY, modeDefault),
  orderSenderRef: resolveCapability(import.meta.env.VITE_ORDER_CAP_SENDER_REF, true),
  singleStepOrder: resolveCapability(import.meta.env.VITE_ORDER_CAP_SINGLE_STEP, true),
  manualOrder: resolveCapability(import.meta.env.VITE_ORDER_CAP_MANUAL, modeDefault),
  publicSettings: resolveCapability(import.meta.env.VITE_ORDER_CAP_PUBLIC_SETTINGS, true),
  idempotencyKey: resolveCapability(import.meta.env.VITE_ORDER_CAP_IDEMPOTENCY, true),
  orderAdminFilters: resolveCapability(import.meta.env.VITE_ORDER_CAP_ADMIN_FILTERS, modeDefault),
  orderCancellation: resolveCapability(import.meta.env.VITE_ORDER_CAP_CANCELLATION, true),
  myLessonsList: resolveCapability(import.meta.env.VITE_LEARNING_MY_LESSONS, true),
  studentLessonDetail: resolveCapability(import.meta.env.VITE_LEARNING_STUDENT_DETAIL, true),
  lessonProgressApi: resolveCapability(import.meta.env.VITE_LEARNING_PROGRESS, true),
  streamingDelivery: resolveCapability(import.meta.env.VITE_LEARNING_STREAMING, false),
  playbackWatermark: resolveCapability(import.meta.env.VITE_LEARNING_WATERMARK, true),
  attachmentDownload: resolveCapability(import.meta.env.VITE_LEARNING_ATTACHMENTS, modeDefault),
  playbackSessionApi: resolveCapability(import.meta.env.VITE_LEARNING_PLAYBACK, true),
  deliveryIsDownloadable: apiMode === "live",
  questionImages: resolveCapability(import.meta.env.VITE_ASSESSMENT_QUESTION_IMAGES, modeDefault),
  questionArchive: resolveCapability(import.meta.env.VITE_ASSESSMENT_QUESTION_ARCHIVE, modeDefault),
  questionMetadata: resolveCapability(
    import.meta.env.VITE_ASSESSMENT_QUESTION_METADATA,
    modeDefault,
  ),
  questionBankFilters: resolveCapability(
    import.meta.env.VITE_ASSESSMENT_QUESTION_FILTERS,
    modeDefault,
  ),
  assessmentTargeting: resolveCapability(import.meta.env.VITE_ASSESSMENT_TARGETING, modeDefault),
  assessmentRandomPool: resolveCapability(import.meta.env.VITE_ASSESSMENT_RANDOM_POOL, modeDefault),
  assessmentShuffle: resolveCapability(import.meta.env.VITE_ASSESSMENT_SHUFFLE, modeDefault),
  assessmentResultsApi: resolveCapability(import.meta.env.VITE_ASSESSMENT_RESULTS, modeDefault),
  quizThresholdSetting: resolveCapability(
    import.meta.env.VITE_ASSESSMENT_QUIZ_THRESHOLD,
    modeDefault,
  ),
  mcqOnly: resolveCapability(import.meta.env.VITE_ASSESSMENT_MCQ_ONLY, modeDefault),
  studentAssessmentList: resolveCapability(import.meta.env.VITE_ATTEMPT_STUDENT_LIST, modeDefault),
  attemptTabLeaves: resolveCapability(import.meta.env.VITE_ATTEMPT_TAB_LEAVES, modeDefault),
  resultsVisibility: resolveCapability(
    import.meta.env.VITE_ATTEMPT_RESULTS_VISIBILITY,
    modeDefault,
  ),
  attemptDeadlineField: resolveCapability(import.meta.env.VITE_ATTEMPT_DEADLINE_FIELD, true),
  quizUnlockState: resolveCapability(import.meta.env.VITE_ATTEMPT_QUIZ_UNLOCK_STATE, true),
  meAttemptsList: resolveCapability(import.meta.env.VITE_ATTEMPT_ME_LIST, modeDefault),
  notificationsSse: resolveCapability(import.meta.env.VITE_NOTIF_CAP_SSE, modeDefault),
  notificationUnreadCount: resolveCapability(import.meta.env.VITE_NOTIF_CAP_UNREAD_COUNT, true),
  notificationData: resolveCapability(import.meta.env.VITE_NOTIF_CAP_DATA, modeDefault),
  profileUpdate: resolveCapability(import.meta.env.VITE_ACCOUNT_CAP_PROFILE_UPDATE, true),
  changePassword: resolveCapability(import.meta.env.VITE_ACCOUNT_CAP_CHANGE_PASSWORD, modeDefault),
  teacherProfileUpdate: resolveCapability(import.meta.env.VITE_ACCOUNT_CAP_TEACHER_PROFILE, true),
  devicesMe: resolveCapability(import.meta.env.VITE_ACCOUNT_CAP_DEVICES_ME, true),
  adminDeviceRequests: resolveCapability(
    import.meta.env.VITE_ADMIN_CAP_DEVICE_REQUESTS,
    modeDefault,
  ),
  adminStudents: resolveCapability(import.meta.env.VITE_ADMIN_CAP_STUDENTS, modeDefault),
  deviceRevoke: resolveCapability(import.meta.env.VITE_ADMIN_CAP_DEVICE_REVOKE, modeDefault),
  dashboardStudent: resolveCapability(import.meta.env.VITE_DASHBOARD_CAP_STUDENT, modeDefault),
  dashboardTeacher: resolveCapability(import.meta.env.VITE_DASHBOARD_CAP_TEACHER, modeDefault),
  dashboardAdmin: resolveCapability(import.meta.env.VITE_DASHBOARD_CAP_ADMIN, modeDefault),
  teacherStudents: resolveCapability(import.meta.env.VITE_TEACHER_CAP_STUDENTS, modeDefault),
  teacherGrants: resolveCapability(import.meta.env.VITE_TEACHER_CAP_GRANTS, modeDefault),
  ratingSubmit: resolveCapability(import.meta.env.VITE_RATING_CAP_SUBMIT, true),
  financeSummary: resolveCapability(import.meta.env.VITE_FINANCE_CAP_SUMMARY, modeDefault),
  financeSeries: resolveCapability(import.meta.env.VITE_FINANCE_CAP_SERIES, modeDefault),
  financeBreakdown: resolveCapability(import.meta.env.VITE_FINANCE_CAP_BREAKDOWN, modeDefault),
  financeLedger: resolveCapability(import.meta.env.VITE_FINANCE_CAP_LEDGER, modeDefault),
  adminSettings: resolveCapability(import.meta.env.VITE_ADMIN_CAP_SETTINGS, modeDefault),
  auditLog: resolveCapability(import.meta.env.VITE_ADMIN_CAP_AUDIT_LOG, modeDefault),
  adminAccounts: resolveCapability(import.meta.env.VITE_ADMIN_CAP_ACCOUNTS, modeDefault),
  teacherEarnings: resolveCapability(import.meta.env.VITE_TEACHER_CAP_EARNINGS, modeDefault),
};

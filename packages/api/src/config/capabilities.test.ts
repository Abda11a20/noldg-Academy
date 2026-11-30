import { beforeAll, describe, expect, it, vi } from "vitest";
import type * as CapabilityModule from "./capabilities";

let capabilityModule: typeof CapabilityModule;

beforeAll(async () => {
  vi.stubEnv("VITE_API_MODE", "live");
  vi.stubEnv("VITE_AUTH_CAP_EMAIL_OTP", "true");
  vi.stubEnv("VITE_AUTH_CAP_REFRESH_COOKIE", "false");
  vi.stubEnv("VITE_AUTH_CAP_STUDENT_PROFILE_FIELDS", "true");
  capabilityModule = await import("./capabilities");
});

describe("live backend capability overrides", () => {
  it("applies explicit public flags while leaving unspecified live capabilities disabled", () => {
    expect(capabilityModule.capabilities).toEqual({
      emailOtp: true,
      refreshCookie: false,
      studentProfileFields: true,
      publicCatalog: true,
      deviceChangeRequest: false,
      adminAcademicAccess: true,
      adminAcademicAdminWrites: true,
      teacherApplicationsApi: true,
      adminSearchAndPagination: true,
      bundleLessons: false,
      liveLessons: false,
      lessonWindowRules: true,
      lessonDrafts: true,
      lessonVideoProcessing: false,
      studentTrackFilter: false,
      teacherRatings: true,
      teacherStartingPrice: false,
      lessonAvailabilityField: true,
      teacherBrowseCourses: false,
      teacherBrowseFilters: false,
      orderNumber: true,
      orderExpiry: false,
      orderSenderRef: true,
      singleStepOrder: true,
      manualOrder: false,
      publicSettings: true,
      idempotencyKey: true,
      orderAdminFilters: false,
      orderCancellation: true,
      myLessonsList: true,
      studentLessonDetail: true,
      lessonProgressApi: true,
      streamingDelivery: false,
      playbackWatermark: true,
      attachmentDownload: false,
      playbackSessionApi: true,
      deliveryIsDownloadable: true,
      questionImages: false,
      questionArchive: false,
      questionMetadata: false,
      questionBankFilters: false,
      assessmentTargeting: false,
      assessmentRandomPool: false,
      assessmentShuffle: false,
      assessmentResultsApi: false,
      quizThresholdSetting: false,
      mcqOnly: false,
      studentAssessmentList: false,
      attemptTabLeaves: false,
      resultsVisibility: false,
      attemptDeadlineField: true,
      quizUnlockState: true,
      meAttemptsList: false,
      notificationsSse: false,
      notificationUnreadCount: true,
      notificationData: false,
      profileUpdate: true,
      changePassword: false,
      teacherProfileUpdate: true,
      devicesMe: true,
      adminDeviceRequests: false,
      adminStudents: false,
      deviceRevoke: false,
      dashboardStudent: false,
      dashboardTeacher: false,
      dashboardAdmin: false,
      teacherStudents: false,
      teacherGrants: false,
      ratingSubmit: true,
    });
  });
});

describe("mock catalog capability defaults", () => {
  it("enables target catalog behavior except live lessons by default", async () => {
    vi.resetModules();
    vi.stubEnv("VITE_API_MODE", "mock");
    vi.stubEnv("VITE_CATALOG_CAP_BUNDLE_LESSONS", "");
    const { capabilities } = await import("./capabilities");
    expect(capabilities).toMatchObject({
      bundleLessons: true,
      liveLessons: false,
      lessonWindowRules: true,
      lessonDrafts: true,
      lessonVideoProcessing: true,
      questionImages: true,
      questionArchive: true,
      questionMetadata: true,
      questionBankFilters: true,
      assessmentTargeting: true,
      assessmentRandomPool: true,
      assessmentShuffle: true,
      assessmentResultsApi: true,
      quizThresholdSetting: true,
      mcqOnly: true,
      studentAssessmentList: true,
      attemptTabLeaves: true,
      resultsVisibility: true,
      attemptDeadlineField: true,
      quizUnlockState: true,
      meAttemptsList: true,
    });
  });
});

describe("live email OTP default", () => {
  it("enables emailOtp in live mode when no override is set", async () => {
    vi.resetModules();
    vi.stubEnv("VITE_API_MODE", "live");
    vi.stubEnv("VITE_AUTH_CAP_EMAIL_OTP", "");
    const fresh = await import("./capabilities");
    expect(fresh.capabilities.emailOtp).toBe(true);
  });
});

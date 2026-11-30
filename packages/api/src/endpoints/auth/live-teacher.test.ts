import { beforeAll, beforeEach, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { nodeServer } from "../../mocks/node";
import { resetAuthMockState } from "../../mocks/handlers/auth";
import { API_BASE_URL } from "../../constants/http";
import { tokenStore } from "../../auth/token-store";
import type * as AuthApi from "./index";

let authApi: typeof AuthApi;
const validPassword = "Example!123";

beforeAll(async () => {
  vi.stubEnv("VITE_API_MODE", "live");
  vi.stubEnv("VITE_AUTH_HEADER_STRATEGY", "legacy");
  authApi = await import("./index");
});

beforeEach(() => {
  tokenStore.clear();
  resetAuthMockState();
});

it("reports teacher email verification as required when the backend says so", async () => {
  nodeServer.use(
    http.post(`${API_BASE_URL}/teachers/signup`, () =>
      HttpResponse.json(
        {
          success: true,
          emailVerificationRequired: true,
          data: {
            user: { _id: "t2", isVerified: false },
            application: { approvalStatus: "pending" },
          },
        },
        { status: 201 },
      ),
    ),
  );
  const result = await authApi.registerTeacher({
    name: "Teacher Two",
    email: "teacher2@example.test",
    phone: "+201001234567",
    password: validPassword,
    bio: "Teaching",
    offerings: [{ trackId: "track-1", subjectId: "subject-1" }],
    image: new File(["image"], "teacher.png", { type: "image/png" }),
    acceptTerms: true,
  });
  expect(result).toMatchObject({ userId: "t2", emailVerificationRequired: true });
});

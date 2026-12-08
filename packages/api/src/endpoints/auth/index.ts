import { z } from "zod";
import { apiMode } from "../../mocks/mode";
import { capabilities } from "../../config/capabilities";
import { request } from "../../http/client";
import { tokenStore } from "../../auth/token-store";
import {
  clearNativeAuthTokens,
  setNativeDeviceChangeToken,
  setNativeRefreshToken,
} from "../../auth/native-session";
import { AppError } from "../../errors/app-error";
import {
  AcademicCatalogSchema,
  AuthMessageResponseSchema,
  AuthUserSchema,
  DeviceChangeRequestSchema,
  DeviceChangeResponseSchema,
  ForgotPasswordRequestSchema,
  LoginRequestSchema,
  LoginResponseSchema,
  LogoutResponseSchema,
  ResetPasswordRequestSchema,
  StudentRegistrationRequestSchema,
  StudentRegistrationResponseSchema,
  TeacherRegistrationRequestSchema,
  TeacherRegistrationResponseSchema,
  type AcademicCatalog,
  type AuthUser,
  type LoginRequest,
  type LoginResponse,
  type StudentRegistrationRequest,
  type TeacherRegistrationRequest,
} from "../../contracts/auth";
import { adaptCurrentAuthError, createCapabilityError } from "../../adapters/auth/errors";
import {
  adaptLegacyUser,
  adaptStudentRegistrationResponse,
  LegacyActionResponseSchema,
  LegacyLoginResponseSchema,
  LegacyProfileResponseSchema,
  LegacyRegistrationWireSchema,
  LegacyTeacherApplicationResponseSchema,
  LegacyTeacherSignupResponseSchema,
  legacyLoginExpirySeconds,
} from "../../adapters/auth/legacy";

const AccessTokenResponseSchema = z.object({ accessToken: z.string().min(1) });
const LegacyStudentRegistrationRequestSchema = StudentRegistrationRequestSchema.pick({
  name: true,
  phone: true,
  password: true,
});
type LegacyStudentRegistrationRequest = z.infer<typeof LegacyStudentRegistrationRequestSchema>;

function safeParse<T>(schema: z.ZodType<T>, value: unknown): T {
  return schema.parse(value);
}

function createTeacherBody(input: TeacherRegistrationRequest): FormData {
  const form = new FormData();
  form.set("name", input.name);
  form.set("phone", input.phone);
  form.set("password", input.password);
  form.set("bio", input.bio);
  form.set("offerings", JSON.stringify(input.offerings));
  if (input.image) form.set("image", input.image);
  form.set("acceptTerms", String(input.acceptTerms));
  return form;
}

async function postLiveStudentRegistration(path: string, body: unknown) {
  try {
    const result = await request(path, LegacyRegistrationWireSchema, { method: "POST", body });
    return adaptStudentRegistrationResponse(result);
  } catch (error) {
    throw adaptCurrentAuthError(error, "register");
  }
}

function captureNativeDeviceChangeToken(error: unknown): void {
  if (!(error instanceof AppError) || error.code !== "DEVICE_NOT_REGISTERED") return;
  if (typeof error.details !== "object" || error.details === null) return;
  const candidate = (error.details as Record<string, unknown>).deviceChangeToken;
  if (typeof candidate === "string" && candidate.length > 0) {
    setNativeDeviceChangeToken(candidate);
  }
}

/** Logs in with phone + password and stores the returned access token. */
export async function login(input: LoginRequest): Promise<LoginResponse> {
  const values = safeParse(LoginRequestSchema, input);
  if (apiMode === "mock") {
    const result = await request("/auth/login", LoginResponseSchema, {
      method: "POST",
      body: values,
    });
    tokenStore.setSession({ accessToken: result.accessToken });
    return result;
  }
  try {
    const result = await request("/auth/login", LegacyLoginResponseSchema, {
      method: "POST",
      body: { phone: values.phone, password: values.password },
    });
    const accessToken = result.accessToken ?? result.token ?? "";
    tokenStore.setSession({ accessToken });
    if (import.meta.env.VITE_APP_PLATFORM === "native" || import.meta.env.MODE === "test") {
      setNativeRefreshToken(result.refreshToken);
      setNativeDeviceChangeToken(null);
    }
    const user = await getMe();
    return LoginResponseSchema.parse({
      accessToken,
      expiresInSeconds: result.expiresInSeconds ?? legacyLoginExpirySeconds(),
      user,
    });
  } catch (error) {
    tokenStore.clear();
    if (import.meta.env.VITE_APP_PLATFORM === "native" || import.meta.env.MODE === "test") {
      clearNativeAuthTokens();
      captureNativeDeviceChangeToken(error);
    }
    throw adaptCurrentAuthError(error, "login");
  }
}

/** Registers an auto-verified student using phone, parent phone, study track, and terms acceptance. */
export async function registerStudent(
  input: StudentRegistrationRequest | LegacyStudentRegistrationRequest,
) {
  if (apiMode === "live" && !capabilities.studentProfileFields) {
    return postLiveStudentRegistration(
      "/auth/register",
      safeParse(LegacyStudentRegistrationRequestSchema, input),
    );
  }
  const values = safeParse(StudentRegistrationRequestSchema, input);
  if (apiMode === "live") return postLiveStudentRegistration("/auth/register/student", values);
  return request("/auth/register/student", StudentRegistrationResponseSchema, {
    method: "POST",
    body: values,
  });
}

/** Submits phone-based teacher details, photo, terms acceptance, and offerings as multipart data. */
export async function registerTeacher(input: TeacherRegistrationRequest) {
  const values = safeParse(TeacherRegistrationRequestSchema, input);
  if (apiMode === "mock") {
    return request("/auth/register/teacher", TeacherRegistrationResponseSchema, {
      method: "POST",
      body: createTeacherBody(values),
    });
  }
  try {
    const result = await request("/teachers/signup", LegacyTeacherSignupResponseSchema, {
      method: "POST",
      body: createTeacherBody(values),
    });
    return TeacherRegistrationResponseSchema.parse({
      userId: result.data.user.id ?? result.data.user._id,
      applicationStatus: result.data.application.approvalStatus,
      emailVerificationRequired: result.emailVerificationRequired ?? false,
    });
  } catch (error) {
    throw adaptCurrentAuthError(error, "register");
  }
}

/** Starts WhatsApp password recovery using the account's registered phone number. */
export async function forgotPassword(input: { phone: string }) {
  const values = safeParse(ForgotPasswordRequestSchema, input);
  try {
    return await request("/auth/forgot-password", AuthMessageResponseSchema, {
      method: "POST",
      body: values,
    });
  } catch (error) {
    throw apiMode === "live" ? adaptCurrentAuthError(error, "recover") : error;
  }
}

/** Resets a password with a WhatsApp recovery code without persisting credentials. */
export async function resetPassword(input: { phone: string; code: string; password: string }) {
  const values = safeParse(ResetPasswordRequestSchema, input);
  try {
    return await request("/auth/reset-password", AuthMessageResponseSchema, {
      method: "POST",
      body: values,
    });
  } catch (error) {
    throw apiMode === "live" ? adaptCurrentAuthError(error, "recover") : error;
  }
}

/** Invalidates the server session where supported and always clears the local token. */
export async function logout(): Promise<void> {
  try {
    if (apiMode === "mock") {
      await request("/auth/logout", LogoutResponseSchema, {
        method: "POST",
        preserveSessionOnUnauthorized: true,
      });
    } else {
      await request("/auth/logout", LegacyActionResponseSchema, {
        method: "POST",
        preserveSessionOnUnauthorized: true,
      });
    }
  } catch (error) {
    if (apiMode === "mock") throw error;
    throw adaptCurrentAuthError(error, "profile");
  } finally {
    tokenStore.clear();
    if (import.meta.env.VITE_APP_PLATFORM === "native" || import.meta.env.MODE === "test") {
      clearNativeAuthTokens();
    }
  }
}

/** Reads the normalized current user, adapting the profile envelope and teacher application status. */
export async function getMe(): Promise<AuthUser> {
  if (apiMode === "mock") {
    return request("/auth/me", AuthUserSchema, { preserveSessionOnUnauthorized: true });
  }
  try {
    const profile = await request("/auth/me", LegacyProfileResponseSchema, {
      preserveSessionOnUnauthorized: true,
    });
    let application: unknown;
    const role = profile.data.roles ?? profile.data.role;
    if (role === "teacher" && !profile.data.applicationStatus) {
      try {
        application = await request(
          "/teachers/me/application",
          LegacyTeacherApplicationResponseSchema,
          { preserveSessionOnUnauthorized: true },
        );
      } catch (applicationError) {
        if (!(applicationError instanceof AppError) || applicationError.status !== 404) {
          throw applicationError;
        }
      }
    }
    return adaptLegacyUser(profile.data, application);
  } catch (error) {
    throw adaptCurrentAuthError(error, "profile");
  }
}

/** Requests a new access token through the target refresh-cookie endpoint. */
export async function refresh(): Promise<string> {
  if (!capabilities.refreshCookie) throw createCapabilityError("refreshCookie");
  const result = await request("/auth/refresh", AccessTokenResponseSchema, {
    method: "POST",
    credentials: "include",
  });
  tokenStore.setSession({ accessToken: result.accessToken });
  return result.accessToken;
}

/** Loads the public academic catalog when the selected backend advertises support. */
export async function getPublicCatalog(): Promise<AcademicCatalog> {
  if (!capabilities.publicCatalog) throw createCapabilityError("publicCatalog");
  try {
    return await request("/academic/public/catalog", AcademicCatalogSchema);
  } catch (error) {
    throw apiMode === "live" ? adaptCurrentAuthError(error, "profile") : error;
  }
}

/** Creates a device transfer request when supported by the selected backend. */
export async function createDeviceChangeRequest(input: { reason?: string }) {
  const values = safeParse(DeviceChangeRequestSchema, input);
  if (!capabilities.deviceChangeRequest) throw createCapabilityError("deviceChangeRequest");
  return request("/devices/change-requests", DeviceChangeResponseSchema, {
    method: "POST",
    body: values,
  });
}

/** Reads the signed-in or blocked user's device transfer request when supported. */
export async function getMyDeviceChangeRequest() {
  if (!capabilities.deviceChangeRequest) throw createCapabilityError("deviceChangeRequest");
  return request("/devices/change-requests/me", DeviceChangeResponseSchema);
}

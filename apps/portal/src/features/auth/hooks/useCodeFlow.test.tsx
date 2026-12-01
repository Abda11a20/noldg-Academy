import { act, type PropsWithChildren } from "react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { AUTH_SCENARIO_PHONES } from "@noldg/api/mocks/fixtures/auth";
import { renderHook } from "../../../shared/testing/render-hook";
import { useForgotPasswordFlow, useResetPasswordFlow } from "./useCodeFlow";

function createRouter(initialState?: unknown) {
  return function RouterWrapper({ children }: PropsWithChildren) {
    return (
      <MemoryRouter
        initialEntries={[
          {
            pathname: "/reset-password",
            state: initialState ?? { phone: AUTH_SCENARIO_PHONES.student },
          },
        ]}
      >
        {children}
      </MemoryRouter>
    );
  };
}

describe("auth code flows", () => {
  it("submits WhatsApp password recovery with the phone number outside the URL", async () => {
    const hook = renderHook(() => useForgotPasswordFlow(), { wrapper: createRouter() });
    act(() => hook.result.form.setValue("phone", AUTH_SCENARIO_PHONES.student));
    await act(async () => hook.result.submit());
    expect(hook.result.pending).toBe(false);
    expect(hook.result.errorKey).toBeNull();
    expect(hook.result.form.getValues("phone")).toBe("");
  });

  it("maps invalid recovery OTP responses without exposing backend text", async () => {
    const hook = renderHook(() => useResetPasswordFlow(), { wrapper: createRouter() });
    act(() => {
      hook.result.form.setValue("phone", AUTH_SCENARIO_PHONES.student);
      hook.result.form.setValue("code", "000000");
      hook.result.form.setValue("password", "Aa1!pass");
      hook.result.form.setValue("passwordConfirmation", "Aa1!pass");
    });
    await act(async () => hook.result.submit());
    expect(hook.result.errorKey).toBe("errors:auth.OTP_INVALID");
    expect(hook.result.form.getValues("code")).toBe("");
  });

  it("rejects a mismatched new password before calling the endpoint", async () => {
    const hook = renderHook(() => useResetPasswordFlow(), { wrapper: createRouter() });
    act(() => {
      hook.result.form.setValue("phone", AUTH_SCENARIO_PHONES.student);
      hook.result.form.setValue("code", "123456");
      hook.result.form.setValue("password", "Aa1!pass");
      hook.result.form.setValue("passwordConfirmation", "Bb2!pass");
    });
    await act(async () => hook.result.submit());
    expect(hook.result.form.getFieldState("passwordConfirmation").error?.message).toBe(
      "passwordMismatch",
    );
  });

  it("resets the password with a valid WhatsApp OTP and clears sensitive fields", async () => {
    const hook = renderHook(() => useResetPasswordFlow(), { wrapper: createRouter() });
    act(() => {
      hook.result.form.setValue("phone", AUTH_SCENARIO_PHONES.student);
      hook.result.form.setValue("code", "123456");
      hook.result.form.setValue("password", "Aa1!pass");
      hook.result.form.setValue("passwordConfirmation", "Aa1!pass");
    });
    await act(async () => hook.result.submit());
    expect(hook.result.errorKey).toBeNull();
    expect(hook.result.form.getValues("password")).toBe("");
  });
});

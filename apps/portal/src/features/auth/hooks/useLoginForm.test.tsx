import { act, type ChangeEvent, type PropsWithChildren } from "react";
import { MemoryRouter, useLocation } from "react-router";
import { describe, expect, it } from "vitest";
import { API_BASE_URL } from "@noldg/api/constants/http";
import { AUTH_SCENARIO_PHONES } from "@noldg/api/mocks/fixtures/auth";
import { http, HttpResponse, nodeServer } from "@noldg/api/mocks/testing";
import { renderHook } from "../../../shared/testing/render-hook";
import { useAuthSnapshot } from "../../../shared/auth/auth-store";
import { useLoginForm } from "./useLoginForm";

function RouterWrapper({ children }: PropsWithChildren) {
  return <MemoryRouter initialEntries={["/login?returnTo=/teacher"]}>{children}</MemoryRouter>;
}

function useLoginWithSession() {
  return {
    login: useLoginForm(),
    session: useAuthSnapshot(),
    pathname: useLocation().pathname,
  };
}

function inputChange(value: string): ChangeEvent<HTMLInputElement> {
  return { target: { value } } as ChangeEvent<HTMLInputElement>;
}

describe("useLoginForm", () => {
  it("authenticates and clears submitted credentials", async () => {
    const hook = renderHook(useLoginWithSession, { wrapper: RouterWrapper });
    act(() => {
      hook.result.login.form.setValue("phone", AUTH_SCENARIO_PHONES.student);
      hook.result.login.form.setValue("password", "Aa1!pass");
    });
    await act(async () => hook.result.login.submit());
    expect(hook.result.session.user?.role).toBe("student");
    expect(hook.result.login.form.getValues()).toEqual({ phone: "", password: "" });
  });

  it("maps bad credentials and clears the password", async () => {
    const hook = renderHook(() => useLoginForm(), { wrapper: RouterWrapper });
    act(() => {
      hook.result.form.setValue("phone", AUTH_SCENARIO_PHONES.wrongPassword);
      hook.result.form.setValue("password", "Aa1!pass");
    });
    await act(async () => hook.result.submit());
    expect(hook.result.errorKey).toBe("errors:auth.INVALID_CREDENTIALS");
    expect(hook.result.form.getValues("password")).toBe("");
  });

  it("validates fields before submitting and clears field errors on change", async () => {
    const hook = renderHook(() => useLoginForm(), { wrapper: RouterWrapper });
    await act(async () => hook.result.submit());
    expect(hook.result.form.formState.errors.phone?.type).toBe("validation");
    expect(hook.result.form.formState.errors.password?.type).toBe("validation");

    act(() => {
      hook.result.form.register("phone").onChange(inputChange(AUTH_SCENARIO_PHONES.student));
      hook.result.form.register("password").onChange(inputChange("Aa1!pass"));
    });
    expect(hook.result.form.formState.errors.phone).toBeUndefined();
    expect(hook.result.form.formState.errors.password).toBeUndefined();
    expect(hook.result.form.getValues("phone")).toBe(AUTH_SCENARIO_PHONES.student);
  });

  it("routes device-blocked and suspended accounts and starts rate-limit cooldown", async () => {
    const blocked = renderHook(useLoginWithSession, { wrapper: RouterWrapper });
    act(() => {
      blocked.result.login.form.setValue("phone", AUTH_SCENARIO_PHONES.deviceBlocked);
      blocked.result.login.form.setValue("password", "Aa1!pass");
    });
    await act(async () => blocked.result.login.submit());
    expect(blocked.result.pathname).toBe("/device-blocked");

    const suspended = renderHook(useLoginWithSession, { wrapper: RouterWrapper });
    act(() => {
      suspended.result.login.form.setValue("phone", AUTH_SCENARIO_PHONES.suspended);
      suspended.result.login.form.setValue("password", "Aa1!pass");
    });
    await act(async () => suspended.result.login.submit());
    expect(suspended.result.pathname).toBe("/account-suspended");

    const limited = renderHook(() => useLoginForm(), { wrapper: RouterWrapper });
    act(() => {
      limited.result.form.setValue("phone", AUTH_SCENARIO_PHONES.rateLimited);
      limited.result.form.setValue("password", "Aa1!pass");
    });
    await act(async () => limited.result.submit());
    expect(limited.result.secondsRemaining).toBeGreaterThan(0);
  });

  it("maps server validation errors to phone and password fields", async () => {
    nodeServer.use(
      http.post(`${API_BASE_URL}/auth/login`, () =>
        HttpResponse.json(
          {
            error: {
              code: "VALIDATION_ERROR",
              message: "Invalid fields",
              details: { phone: "invalid", password: "invalid" },
            },
          },
          { status: 400 },
        ),
      ),
    );
    const hook = renderHook(() => useLoginForm(), { wrapper: RouterWrapper });
    act(() => {
      hook.result.form.setValue("phone", AUTH_SCENARIO_PHONES.student);
      hook.result.form.setValue("password", "Aa1!pass");
    });
    await act(async () => hook.result.submit());
    expect(hook.result.form.formState.errors.phone?.message).toBe("errors:fieldInvalid");
    expect(hook.result.form.formState.errors.password?.message).toBe("errors:fieldInvalid");
  });
});

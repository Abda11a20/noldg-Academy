import { useLocation, useNavigate } from "react-router";
import { forgotPassword, resetPassword } from "@noldg/api/endpoints/auth";
import { useAuthForm } from "./useAuthForm";
import { normalizeArabicDigits } from "../../../shared/normalize-arabic-digits";
import { ForgotPasswordFormSchema, ResetPasswordFormSchema } from "../schemas/forms";
import type { ResetPasswordFormValues } from "../schemas/forms";
import { useForm } from "react-hook-form";
import type { Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";

interface PhoneRouteState {
  phone?: string;
}

function usePhoneState() {
  const location = useLocation();
  const state = location.state as PhoneRouteState | null;
  return { phone: state?.phone ?? "", state };
}

/** Sends a WhatsApp password recovery request and moves the phone number through router state only. */
export function useForgotPasswordFlow() {
  const navigate = useNavigate();
  const form = useForm<{ phone: string }>({
    resolver: zodResolver(ForgotPasswordFormSchema),
    defaultValues: { phone: "" },
  });
  const state = useAuthForm(form.setError);
  const submit = form.handleSubmit(async (values) => {
    if (state.pending) return;
    state.setPending(true);
    state.setErrorKey(null);
    try {
      const phone = normalizeArabicDigits(values.phone);
      await forgotPassword({ phone });
      form.reset();
      await navigate(ROUTE_PATHS.resetPassword, { state: { phone } });
    } catch (error) {
      state.onFailure(error);
      form.reset();
    } finally {
      state.setPending(false);
    }
  });
  return { form, submit, ...state };
}

/** Submits a one-time WhatsApp recovery code and confirmed password then returns to login. */
export function useResetPasswordFlow() {
  const navigate = useNavigate();
  const { phone } = usePhoneState();
  const form = useForm<ResetPasswordFormValues>({
    // Confirmation is a form-only field and is validated against the API password schema on submit.
    resolver: zodResolver(ResetPasswordFormSchema) as unknown as Resolver<ResetPasswordFormValues>,
    defaultValues: { phone, code: "", password: "", passwordConfirmation: "" },
  });
  const state = useAuthForm(form.setError);
  const submit = form.handleSubmit(async (values) => {
    if (state.pending) return;
    if (values.password !== form.getValues("passwordConfirmation")) {
      form.setError("passwordConfirmation", { type: "validate", message: "passwordMismatch" });
      return;
    }
    state.setPending(true);
    state.setErrorKey(null);
    const normalizedPhone = normalizeArabicDigits(values.phone);
    try {
      await resetPassword({
        phone: normalizedPhone,
        code: normalizeArabicDigits(values.code),
        password: values.password,
      });
      form.reset();
      await navigate(ROUTE_PATHS.login, { replace: true, state: { passwordReset: true } });
    } catch (error) {
      state.onFailure(error);
      form.reset({ phone: normalizedPhone, code: "", password: "", passwordConfirmation: "" });
    } finally {
      state.setPending(false);
    }
  });
  return { form, submit, ...state, phone };
}

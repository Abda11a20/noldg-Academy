import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { LoginRequestSchema, type LoginRequest } from "@noldg/api/contracts/auth";
import { login } from "@noldg/api/endpoints/auth";
import { AppError } from "@noldg/api/errors";
import { setAuthenticatedUser } from "../../../shared/auth/auth-store";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";
import { normalizeArabicDigits } from "../../../shared/normalize-arabic-digits";
import { authErrorKey, extractServerFieldNames } from "../utils/errors";
import { resolvePostLoginDestination } from "../utils/routing";
import { useCooldown } from "./useCooldown";

type LoginField = keyof LoginRequest;
interface LoginFieldError {
  type: string;
  message?: string;
}
type LoginFieldErrors = Partial<Record<LoginField, LoginFieldError>>;

function retryAfterSeconds(error: AppError): number {
  const details = error.details;
  if (!details || typeof details !== "object" || !("retryAfterSeconds" in details)) return 30;
  const seconds = Number(details.retryAfterSeconds);
  return Number.isFinite(seconds) ? seconds : 30;
}

function mapLoginValidationErrors(error: unknown): LoginFieldErrors {
  if (!(error instanceof AppError) || error.code !== "VALIDATION_ERROR") return {};
  const fields = extractServerFieldNames(error.details);
  const next: LoginFieldErrors = {};
  if (fields.has("phone")) next.phone = { type: "server", message: "errors:fieldInvalid" };
  if (fields.has("password")) next.password = { type: "server", message: "errors:fieldInvalid" };
  return next;
}

function extractZodFieldErrors(
  issues: readonly { path: readonly PropertyKey[]; message: string }[],
) {
  const next: LoginFieldErrors = {};
  for (const issue of issues) {
    const field = issue.path[0];
    if ((field === "phone" || field === "password") && !next[field]) {
      next[field] = { type: "validation", message: issue.message };
    }
  }
  return next;
}

async function handleLoginFailure(
  error: unknown,
  navigate: ReturnType<typeof useNavigate>,
  startCooldown: (seconds: number) => void,
) {
  if (!(error instanceof AppError)) return;
  if (error.code === "DEVICE_NOT_REGISTERED") {
    await navigate(ROUTE_PATHS.deviceBlocked, { replace: true });
  } else if (error.code === "ACCOUNT_SUSPENDED") {
    await navigate(ROUTE_PATHS.accountSuspended, { replace: true });
  } else if (error.status === 429) {
    startCooldown(retryAfterSeconds(error));
  }
}

/** Validates phone + password login fields without pulling react-hook-form into the initial route. */
export function useLoginForm() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [values, setValues] = useState<LoginRequest>({ phone: "", password: "" });
  const valuesRef = useRef<LoginRequest>({ phone: "", password: "" });
  const [errors, setErrors] = useState<LoginFieldErrors>({});
  const [pending, setPending] = useState(false);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const cooldown = useCooldown();

  function setValue(field: LoginField, value: string) {
    const next = { ...valuesRef.current, [field]: value };
    valuesRef.current = next;
    setValues(next);
  }

  function reset(next: LoginRequest = { phone: "", password: "" }) {
    valuesRef.current = next;
    setValues(next);
    setErrors({});
  }

  function getValues(): LoginRequest;
  function getValues(field: LoginField): string;
  function getValues(field?: LoginField): LoginRequest | string {
    return field ? valuesRef.current[field] : { ...valuesRef.current };
  }

  function register(field: LoginField) {
    return {
      name: field,
      value: values[field],
      onChange: (event: ChangeEvent<HTMLInputElement>) => {
        setValue(field, event.target.value);
        if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
      },
    };
  }

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    if (pending || cooldown.secondsRemaining > 0) return;

    const normalized: LoginRequest = {
      phone: normalizeArabicDigits(valuesRef.current.phone.trim()),
      password: valuesRef.current.password,
    };
    const parsed = LoginRequestSchema.safeParse(normalized);
    if (!parsed.success) {
      setErrors(extractZodFieldErrors(parsed.error.issues));
      return;
    }

    setErrors({});
    setPending(true);
    setErrorKey(null);
    try {
      const result = await login(parsed.data);
      setAuthenticatedUser(result.user);
      const destination = resolvePostLoginDestination(result.user, searchParams.get("returnTo"));
      await navigate(destination, { replace: true });
      reset();
    } catch (error) {
      setErrorKey(authErrorKey(error));
      setErrors(mapLoginValidationErrors(error));
      await handleLoginFailure(error, navigate, cooldown.startCooldown);
      setValue("password", "");
    } finally {
      setPending(false);
    }
  }

  return {
    form: {
      formState: { errors },
      register,
      setValue,
      getValues,
      reset,
    },
    submit,
    pending,
    setPending,
    errorKey,
    setErrorKey,
    ...cooldown,
  };
}

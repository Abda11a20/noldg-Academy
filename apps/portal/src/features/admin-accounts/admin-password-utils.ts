const MAX_BCRYPT_UTF8_BYTES = 72;
const PASSWORD_CHARSET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*";
const GENERATED_PASSWORD_LENGTH = 16;

/** Returns the UTF-8 byte length of a string (for bcrypt 72-byte validation). */
export function getUtf8ByteLength(value: string): number {
  return new TextEncoder().encode(value).length;
}

/** Returns true when a password exceeds the 72-byte UTF-8 bcrypt limit. */
export function isPasswordTooLong(password: string): boolean {
  return getUtf8ByteLength(password) > MAX_BCRYPT_UTF8_BYTES;
}

/** Generates a 16-character strong ASCII password using Web Crypto randomness. */
export function generateStrongPassword(): string {
  const bytes = new Uint8Array(GENERATED_PASSWORD_LENGTH);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => PASSWORD_CHARSET[b % PASSWORD_CHARSET.length]!).join("");
}

export interface CreateAdminDraft {
  name: string;
  email: string;
  phone: string;
  password: string;
}

export type CreateAdminErrors = Partial<
  Record<keyof CreateAdminDraft | "form", string | undefined>
>;

/** Validates create-admin fields client-side before submission. */
export function validateCreateAdminDraft(
  draft: CreateAdminDraft,
  messages: {
    nameRequired: string;
    emailInvalid: string;
    phoneInvalid: string;
    passwordShort: string;
    passwordTooLong: string;
  },
): CreateAdminErrors {
  const errors: CreateAdminErrors = {};
  if (draft.name.trim().length < 2) errors.name = messages.nameRequired;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())) errors.email = messages.emailInvalid;
  if (draft.phone.trim().length < 6) errors.phone = messages.phoneInvalid;
  if (draft.password.length < 8) errors.password = messages.passwordShort;
  else if (isPasswordTooLong(draft.password)) errors.password = messages.passwordTooLong;
  return errors;
}

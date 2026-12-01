import {
  ForgotPasswordRequestSchema,
  ResetPasswordRequestSchema,
  StudentRegistrationRequestSchema,
  TeacherRegistrationRequestSchema,
  type StudentRegistrationRequest,
  type TeacherRegistrationRequest,
} from "@noldg/api/contracts/auth";

export const StudentRegistrationFormSchema = StudentRegistrationRequestSchema;
export const TeacherRegistrationFormSchema = TeacherRegistrationRequestSchema;
export const ForgotPasswordFormSchema = ForgotPasswordRequestSchema;
export const ResetPasswordFormSchema = ResetPasswordRequestSchema;

export interface StudentRegistrationFormValues extends StudentRegistrationRequest {
  passwordConfirmation: string;
}

export interface TeacherRegistrationFormValues extends TeacherRegistrationRequest {
  passwordConfirmation: string;
}

export interface ResetPasswordFormValues {
  email: string;
  code: string;
  password: string;
  passwordConfirmation: string;
}

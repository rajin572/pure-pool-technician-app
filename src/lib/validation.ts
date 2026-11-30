import type { RegisterOptions } from "react-hook-form";
import { appConfig } from "@/config/app";

// Field-agnostic rule type so the same rules work in any form (RegisterOptions<any, any>)
export type FieldRules = RegisterOptions<any, any>;
type Rule = FieldRules;

/** Reusable react-hook-form rules. Usage: <FormTextInput rules={rules.email} ... /> */
export const rules = {
  required: (label: string): Rule => ({ required: `${label} is required` }),

  email: {
    required: "Email is required",
    pattern: { value: /^\S+@\S+\.\S+$/, message: "Enter a valid email address" },
  } as Rule,

  password: {
    required: "Password is required",
    minLength: {
      value: appConfig.minPasswordLength,
      message: `Password must be at least ${appConfig.minPasswordLength} characters`,
    },
  } as Rule,

  phone: {
    required: "Phone number is required",
    pattern: { value: /^[0-9+\s()-]{8,16}$/, message: "Enter a valid phone number" },
  } as Rule,

  /** Confirm-password rule: pass a getter for the password field's current value. */
  confirmPassword: (getPassword: () => string): Rule => ({
    required: "Please confirm your password",
    validate: (v: string) => v === getPassword() || "Passwords do not match",
  }),
};

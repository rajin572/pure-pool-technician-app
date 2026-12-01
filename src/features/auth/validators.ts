/** GetUtils.isEmail */
const EMAIL_RE =
  /^(([^<>()[\]\.,;:\s@"]+(\.[^<>()[\]\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;
/** GetUtils.isPhoneNumber */
const PHONE_RE = /^[+]*[(]{0,1}[0-9]{1,4}[)]{0,1}[-\s./0-9]*$/;

export const isEmail = (s: string) => EMAIL_RE.test(s);
export const isPhoneNumber = (s: string) => !(s.length > 16 || s.length < 9) && PHONE_RE.test(s);

/** Each returns the error message, or '' when valid (mirrors the controllers' validators). */
export function emailError(raw: string): string {
  const v = raw.trim();
  if (!v) return "Email is required";
  if (!isEmail(v)) return "Please enter a valid email address";
  return "";
}

export function newPasswordError(v: string): string {
  if (!v) return "Password is required";
  // backend rule (reset / change): 12-72 characters
  if (v.length < 12) return "Password must be at least 12 characters";
  if (v.length > 72) return "Password must be at most 72 characters";
  if (!/[A-Z]/.test(v)) return "Must contain at least one uppercase letter";
  if (!/[0-9]/.test(v)) return "Must contain at least one number";
  return "";
}

export function confirmPasswordError(v: string, password: string): string {
  if (!v) return "Please confirm your password";
  if (v !== password) return "Passwords do not match";
  return "";
}

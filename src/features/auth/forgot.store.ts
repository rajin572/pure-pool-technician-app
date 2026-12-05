import { TextInput } from "react-native";
import { authApi } from "@/api/authApi";
import { getErrorMessage } from "@/lib/errors";
import { errorMsg, successMsg } from "@/lib/toast";
import { store as appStore } from "@/store/store";
import { AUTH_ROUTES, offAll, push } from "./routes";
import { createStore } from "./store";
import { confirmPasswordError, emailError, newPasswordError } from "./validators";

/** Port of ForgotPasswordController (permanent GetX controller shared by the 3 forgot-password screens). */
const call = appStore.dispatch;
const api = authApi.endpoints;
const emptyOtp = () => ["", "", "", "", "", ""];

const store = createStore({
  // Step 1
  email: "",
  emailError: "",
  // Step 2
  otp: emptyOtp(),
  resendTimer: 45,
  canResendOtp: false,
  isResending: false,
  /** returned by POST /auth/verify-reset-code, consumed by POST /auth/reset-password */
  resetToken: "",
  // Step 3
  newPassword: "",
  confirmNewPassword: "",
  isNewPasswordVisible: false,
  isConfirmNewPasswordVisible: false,
  newPasswordError: "",
  confirmNewPasswordError: "",
  isLoading: false,
});

export const useForgot = store.use;
export const set = store.set;
export const getState = store.get;

/** OTP focus nodes */
export const forgotOtpRefs: (TextInput | null)[] = [];

let timer: ReturnType<typeof setInterval> | undefined;

// Step 1
function validateEmail() {
  const err = emailError(store.get().email);
  set({ emailError: err });
  return !err;
}

export async function sendResetCode() {
  if (!validateEmail()) return;

  try {
    set({ isLoading: true });
    await call(api.forgotPassword.initiate({ email: store.get().email.trim() })).unwrap();
    set({ otp: emptyOtp(), resetToken: "" });
    push(AUTH_ROUTES.forgotPasswordOtp);
    startResendTimer();
  } catch (e) {
    errorMsg("Error", getErrorMessage(e));
  } finally {
    set({ isLoading: false });
  }
}

// Step 2
export const getOtp = () => store.get().otp.join("");

export async function verifyResetOtp() {
  if (getOtp().length !== 6) {
    errorMsg("Error", "Please enter complete 6-digit OTP");
    return;
  }

  try {
    set({ isLoading: true });
    const res = await call(api.verifyResetCode.initiate({ email: store.get().email.trim(), code: getOtp() })).unwrap();
    set({ resetToken: res.data.resetToken });
    push(AUTH_ROUTES.setNewPassword);
  } catch (e) {
    errorMsg("Error", getErrorMessage(e));
  } finally {
    set({ isLoading: false });
  }
}

export async function resendResetOtp() {
  // One request at a time: the mail can take a few seconds and a second tap would send a second code.
  if (!store.get().canResendOtp || store.get().isResending) return;

  try {
    set({ isResending: true });
    // no separate resend endpoint: "resend" = forgot-password again
    await call(api.forgotPassword.initiate({ email: store.get().email.trim() })).unwrap();
    successMsg("Success", "OTP resent successfully");
    clearOtpFields();
    startResendTimer();
  } catch (e) {
    errorMsg("Error", getErrorMessage(e));
  } finally {
    set({ isResending: false });
  }
}

export function startResendTimer() {
  set({ canResendOtp: false, resendTimer: 45 });
  if (timer) clearInterval(timer);
  timer = setInterval(() => {
    const { resendTimer } = store.get();
    if (resendTimer > 0) {
      set({ resendTimer: resendTimer - 1 });
    } else {
      set({ canResendOtp: true });
      if (timer) clearInterval(timer);
    }
  }, 1000);
}

export function setOtpDigit(index: number, value: string) {
  set({ otp: store.get().otp.map((v, i) => (i === index ? value : v)) });
}

function clearOtpFields() {
  set({ otp: emptyOtp() });
  forgotOtpRefs[0]?.focus();
}

// Step 3
export async function resetPassword() {
  const { newPassword, confirmNewPassword, resetToken } = store.get();
  const e1 = newPasswordError(newPassword);
  const e2 = confirmPasswordError(confirmNewPassword, newPassword);
  set({ newPasswordError: e1, confirmNewPasswordError: e2 });
  if (e1 || e2) return;

  try {
    set({ isLoading: true });
    await call(api.resetPassword.initiate({ resetToken, newPassword })).unwrap();
    successMsg("Success", "Password reset successfully!");
    // the backend revoked every session of this user: back to sign-in with a clean flow
    if (timer) clearInterval(timer);
    set({ otp: emptyOtp(), resetToken: "", newPassword: "", confirmNewPassword: "", resendTimer: 45, canResendOtp: false });
    offAll(AUTH_ROUTES.signIn);
  } catch (e) {
    errorMsg("Error", getErrorMessage(e));
  } finally {
    set({ isLoading: false });
  }
}

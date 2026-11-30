import { Href, router } from "expo-router";

/** Get.toNamed */
export const push = (path: string) => router.push(path as Href);
/** Get.offAllNamed */
export const offAll = (path: string) => {
  if (router.canDismiss()) router.dismissAll();
  router.replace(path as Href);
};

export const AUTH_ROUTES = {
  signIn: "/(auth)/sign-in",
  forgotPasswordEmail: "/(auth)/forgot-password-email",
  forgotPasswordOtp: "/(auth)/forgot-password-otp",
  setNewPassword: "/(auth)/set-new-password",
  navigationBar: "/(tabs)",
} as const;

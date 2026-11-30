import { Href, router } from "expo-router";

/** Flutter `Get.toNamed(route)` (string paths, independent of the generated typed-routes file). */
export const go = (path: string, params?: Record<string, string>) =>
  router.push((params ? { pathname: path, params } : path) as unknown as Href);

/** Flutter `Get.offAllNamed(AppRoutes.SIGNINSCREEN)` */
export const offAllToSignIn = () => {
  if (router.canDismiss()) router.dismissAll();
  router.replace("/(auth)/sign-in");
};

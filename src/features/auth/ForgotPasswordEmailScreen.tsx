import { AppText } from "@/components/ui/AppText";
import { AuthBackButton, AuthButton, AuthLabel, AuthScaffold, AuthTextField, Gap } from "./components";
import { sendResetCode, set, useForgot } from "./forgot.store";

/** Port of forgot_password_email_screen.dart */
export default function ForgotPasswordEmailScreen() {
  const s = useForgot();

  return (
    <AuthScaffold>
      <Gap h={14} />
      <AuthBackButton />
      <Gap h={16} />

      <AppText weight="bold" cls="text-[32px] text-ink">
        Forgot Password?
      </AppText>
      <Gap h={4} />
      <AppText weight="semibold" cls="text-[16px] text-muted leading-[22.4px]">
        {"Enter the email linked to your account and we'll send you a 6-digit code to reset your password."}
      </AppText>

      <Gap h={24} />

      <AuthLabel text="Email" />
      <Gap h={6} />
      <AuthTextField
        value={s.email}
        onChangeText={(v) => set({ email: v, ...(s.emailError ? { emailError: "" } : null) })}
        hint="Enter Your Email"
        icon="mail-outline"
        keyboardType="email-address"
        error={s.emailError}
      />

      <Gap h={24} />

      <AuthButton text="Continue" onPress={sendResetCode} loading={s.isLoading} />

      <Gap h={32} />
    </AuthScaffold>
  );
}

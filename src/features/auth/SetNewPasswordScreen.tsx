import { AppText } from "@/components/ui/AppText";
import { AuthBackButton, AuthButton, AuthLabel, AuthScaffold, AuthTextField, Gap } from "./components";
import { resetPassword, set, useForgot } from "./forgot.store";

/** Port of set_new_password_screen.dart */
export default function SetNewPasswordScreen() {
  const s = useForgot();

  return (
    <AuthScaffold>
      <Gap h={14} />
      <AuthBackButton />
      <Gap h={16} />

      <AppText weight="bold" cls="text-[30px] text-ink">
        Create New Password
      </AppText>
      <Gap h={4} />
      <AppText weight="semibold" cls="text-[16px] text-muted leading-[22.4px]">
        Your new password must be different from your previous one.
      </AppText>

      <Gap h={16} />

      <AuthLabel text="Password" />
      <Gap h={6} />
      <AuthTextField
        value={s.newPassword}
        onChangeText={(v) => set({ newPassword: v, ...(s.newPasswordError ? { newPasswordError: "" } : null) })}
        hint="Enter Your Password"
        icon="lock-outline"
        obscureText={!s.isNewPasswordVisible}
        error={s.newPasswordError}
        toggle={{ visible: s.isNewPasswordVisible, onPress: () => set({ isNewPasswordVisible: !s.isNewPasswordVisible }) }}
      />

      <Gap h={10} />

      <AuthLabel text="Confirm Password" />
      <Gap h={6} />
      <AuthTextField
        value={s.confirmNewPassword}
        onChangeText={(v) => set({ confirmNewPassword: v, ...(s.confirmNewPasswordError ? { confirmNewPasswordError: "" } : null) })}
        hint="Enter Your Password"
        icon="lock-outline"
        obscureText={!s.isConfirmNewPasswordVisible}
        error={s.confirmNewPasswordError}
        toggle={{
          visible: s.isConfirmNewPasswordVisible,
          onPress: () => set({ isConfirmNewPasswordVisible: !s.isConfirmNewPasswordVisible }),
        }}
      />

      <Gap h={24} />

      <AuthButton text="Continue" onPress={resetPassword} loading={s.isLoading} />

      <Gap h={32} />
    </AuthScaffold>
  );
}

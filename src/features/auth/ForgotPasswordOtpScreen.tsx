import { OtpScreenBody } from "./components";
import { forgotOtpRefs, resendResetOtp, setOtpDigit, useForgot, verifyResetOtp } from "./forgot.store";

/** Port of forgot_password_otp_screen.dart */
export default function ForgotPasswordOtpScreen() {
  const s = useForgot();
  return (
    <OtpScreenBody
      topPadding={14}
      email={s.email}
      values={s.otp}
      inputRefs={forgotOtpRefs}
      onChangeDigit={setOtpDigit}
      canResend={s.canResendOtp}
      seconds={s.resendTimer}
      onResend={resendResetOtp}
      resending={s.isResending}
      isLoading={s.isLoading}
      onVerify={verifyResetOtp}
    />
  );
}

import { Image } from "expo-image";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { useLoginMutation } from "@/api/authApi";
import { parseSession } from "@/api/session";
import { AppText } from "@/components/ui/AppText";
import { ImagesLink } from "@/config/images";
import { getErrorMessage } from "@/lib/errors";
import { errorMsg, successMsg } from "@/lib/toast";
import tw from "@/lib/tailwind";
import { AuthButton, AuthCheckbox, AuthLabel, AuthScaffold, AuthTextField, Gap } from "./components";
import { AUTH_ROUTES, offAll, push } from "./routes";
import { startSession } from "./session";
import { emailError as getEmailError } from "./validators";

/** Port of signInScreen.dart + SignInController */
export default function SignInScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isPasswordVisible, setPasswordVisible] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setLoading] = useState(false);
  const [login] = useLoginMutation();
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const toggleRememberMe = () => setRememberMe((v) => !v);

  const validateSignInForm = () => {
    const e = getEmailError(email);
    setEmailError(e);
    const p = password.length === 0 ? "Password is required" : "";
    setPasswordError(p);
    return !e && !p;
  };

  const signIn = async () => {
    if (!validateSignInForm()) return;

    try {
      setLoading(true);
      const res = await login({ email: email.trim(), password }).unwrap();
      const session = parseSession(res);
      if (!session) throw new Error("Unexpected response from the server.");
      // rejects (and clears) any account that is not a technician; startSession shows the message
      if (!(await startSession(session, rememberMe))) return;
      successMsg("Success", "Signed in successfully!");
      offAll(AUTH_ROUTES.navigationBar);
    } catch (e) {
      errorMsg("Error", getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthScaffold>
      {/* Flutter (technician): back button commented out, 46px top gap */}
      <Gap h={46} />

      {/* Logo */}
      <View style={tw`items-center`}>
        <Image source={ImagesLink.splashLogo} contentFit="contain" style={{ height: 144, width: (144 * 736) / 576 }} />
      </View>

      <Gap h={12} />

      <AppText weight="bold" cls="text-[32px] text-ink text-center">
        Welcome back
      </AppText>
      <Gap h={4} />
      <AppText weight="semibold" cls="text-[16px] text-muted text-center">
        Sign in to continue to Pure Pool
      </AppText>

      <Gap h={14} />

      <AuthLabel text="Email" />
      <Gap h={6} />
      <AuthTextField
        value={email}
        onChangeText={(v) => {
          setEmail(v);
          if (emailError) setEmailError("");
        }}
        hint="Enter Your Email"
        icon="mail-outline"
        keyboardType="email-address"
        error={emailError}
      />

      <Gap h={14} />

      <AuthLabel text="Password" />
      <Gap h={6} />
      <AuthTextField
        value={password}
        onChangeText={(v) => {
          setPassword(v);
          if (passwordError) setPasswordError("");
        }}
        hint="Enter Your Password"
        icon="lock-outline"
        obscureText={!isPasswordVisible}
        error={passwordError}
        toggle={{ visible: isPasswordVisible, onPress: () => setPasswordVisible((v) => !v) }}
      />

      <Gap h={12} />

      {/* Remember me + Forgot password */}
      <View style={tw`flex-row justify-between items-center`}>
        <Pressable onPress={toggleRememberMe} style={tw`flex-row items-center`}>
          <AuthCheckbox checked={rememberMe} onPress={toggleRememberMe} radius={6} uncheckedBorderColor="#1668D6" checkedBorder />
          <AppText weight="semibold" cls="text-[14px] text-primary ml-1.5">
            Remember me
          </AppText>
        </Pressable>
        <Pressable onPress={() => push(AUTH_ROUTES.forgotPasswordEmail)}>
          <AppText weight="semibold" cls="text-[14px] text-primary">
            Forgot password?
          </AppText>
        </Pressable>
      </View>

      <Gap h={20} />

      <AuthButton text="Sign In" onPress={signIn} loading={isLoading} />

      {/* Flutter (technician): "Didn't have an account? Sign up" is commented out */}
      <Gap h={32} />
    </AuthScaffold>
  );
}

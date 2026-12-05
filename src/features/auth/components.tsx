import { router } from "expo-router";
import { ComponentProps, ReactNode, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  KeyboardTypeOptions,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppText, fontFamily } from "@/components/ui/AppText";
import { GradientView } from "@/components/ui/Gradient";
import tw from "@/lib/tailwind";
import { FLUTTER_INPUT } from "@/lib/flutterText";
import FlutterIcon from "@/components/ui/FlutterIcon";

/** Colors.red */
const RED = "#F44336";
const FIELD_GREY = "#9CA3AF";

/** Scaffold(backgroundColor: F9FAFB) + SafeArea + SingleChildScrollView(padding h16) */
export function AuthScaffold({ children }: { children: ReactNode }) {
  return (
    <SafeAreaView style={tw`flex-1 bg-screen`}>
      <ScrollView
        contentContainerStyle={tw`px-4`}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export const Gap = ({ h }: { h: number }) => <View style={{ height: h }} />;

/** 40px gradient circle with arrow_back_ios_new(16) -> Get.back() */
export function AuthBackButton() {
  return (
    <Pressable
      onPress={() => {
        if (router.canGoBack()) router.back();
      }}
      style={tw`w-10 h-10`}
    >
      <GradientView cls="w-10 h-10 rounded-full items-center justify-center">
        <FlutterIcon name="arrow-back-ios-new" size={16} color="#FFFFFF" />
      </GradientView>
    </Pressable>
  );
}

export function AuthLabel({ text }: { text: string }) {
  return (
    <AppText weight="semibold" cls="text-[14px] text-ink">
      {text}
    </AppText>
  );
}

type FieldProps = {
  value: string;
  onChangeText: (v: string) => void;
  hint: string;
  /** Flutter Icons.<name> */
  icon: ComponentProps<typeof FlutterIcon>["name"];
  error: string;
  keyboardType?: KeyboardTypeOptions;
  obscureText?: boolean;
  /** password visibility toggle (suffixIcon IconButton) */
  toggle?: { visible: boolean; onPress: () => void };
};

/**
 * `_buildField` of the auth screens: SizedBox(height: 54) around a TextField whose outlined box is its own
 * intrinsic 48px (pinned to the top, 6px left below) + 12px red error text.
 * Measured against the Flutter build: the 48px prefix/suffix icon boxes overhang the border by 4px
 * (prefix icon centred 20px from the border, hint text starting 44px in; suffix icon centred 21px from the right).
 */
export function AuthTextField({
  value,
  onChangeText,
  hint,
  icon,
  error,
  keyboardType,
  obscureText,
  toggle,
}: FieldProps) {
  const [focused, setFocused] = useState(false);
  const borderColor = error ? RED : focused ? "#1668D6" : "#E5E7EB";
  return (
    <View>
      <View style={tw`h-[54px]`}>
        <View
          style={[
            tw`h-12 bg-white rounded-[12px] border flex-row items-center`,
            { borderColor },
          ]}
        >
          <View style={tw`w-[43px] pl-[9px] items-start justify-center`}>
            <FlutterIcon name={icon}
              size={20}
              color={FIELD_GREY}
            />
          </View>
          <TextInput
            value={value}
            onChangeText={onChangeText}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            keyboardType={keyboardType}
            secureTextEntry={obscureText}
            autoCapitalize="none"
            autoCorrect={obscureText ? false : undefined}
            placeholder={hint}
            placeholderTextColor={FIELD_GREY}
            underlineColorAndroid="transparent"
            style={[
              FLUTTER_INPUT,
              [
                tw`flex-1 p-0 text-[14px] text-ink-dark`,
                toggle ? null : tw`pr-4`,
              ],
            ]}
          />
          {toggle ? (
            <Pressable
              onPress={toggle.onPress}
              style={tw`w-12 h-12 -mr-1 items-center justify-center`}
            >
              <FlutterIcon
                name={toggle.visible ? "visibility_outlined" : "visibility_off_outlined"}
                size={20}
                color={FIELD_GREY}
              />
            </Pressable>
          ) : null}
        </View>
      </View>
      {error ? (
        <Text style={[tw`text-[12px] mt-1.5 ml-1`, { color: RED }]}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

type ButtonProps = {
  text: string;
  onPress: () => void;
  loading?: boolean;
  textCls?: string;
};

/** 54px full-width gradient ElevatedButton (radius 14), spinner 14px while loading. */
export function AuthButton({
  text,
  onPress,
  loading = false,
  textCls = "text-white",
}: ButtonProps) {
  return (
    <Pressable
      disabled={loading}
      onPress={onPress}
      style={({ pressed }) => [
        tw`w-full h-[54px]`,
        { opacity: pressed ? 0.85 : 1 },
      ]}
    >
      <GradientView cls="flex-1 rounded-[14px] items-center justify-center">
        {loading ? (
          <ActivityIndicator
            size="small"
            color="#FFFFFF"
            style={{ transform: [{ scale: 0.7 }] }}
          />
        ) : (
          <AppText weight="bold" cls={`text-[16px] ${textCls}`}>
            {text}
          </AppText>
        )}
      </GradientView>
    </Pressable>
  );
}

/** 22x22 Checkbox (shrinkWrap) -> 18x18 painted box. */
export function AuthCheckbox({
  checked,
  onPress,
  radius,
  uncheckedBorderColor,
  checkedBorder,
}: {
  checked: boolean;
  onPress: () => void;
  radius: number;
  uncheckedBorderColor: string;
  /** sign-in sets `side: primary 2px` (also when checked); sign-up uses the default side */
  checkedBorder: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={tw`w-[22px] h-[22px] items-center justify-center`}
    >
      <View
        style={[
          tw`w-[18px] h-[18px] items-center justify-center`,
          { borderRadius: radius },
          checked
            ? [
                tw`bg-primary`,
                checkedBorder ? tw`border-2 border-primary` : null,
              ]
            : tw`border-2`,
          checked ? null : { borderColor: uncheckedBorderColor },
        ]}
      >
        {checked ? (
          <FlutterIcon name="check" size={14} color="#FFFFFF" />
        ) : null}
      </View>
    </Pressable>
  );
}

type OtpBoxesProps = {
  values: string[];
  inputRefs: (TextInput | null)[];
  onChangeDigit: (index: number, value: string) => void;
};

/** Row of 6 OTP boxes (48x54, radius 10, 1px border primary when filled/focused). */
export function OtpBoxes({ values, inputRefs, onChangeDigit }: OtpBoxesProps) {
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);

  const handleChange = (index: number, text: string) => {
    const digit = text.replace(/\D/g, "");
    if (digit === values[index]) return; // rejected by digitsOnly / maxLength -> no change
    onChangeDigit(index, digit);
    if (digit && index < 5) {
      inputRefs[index + 1]?.focus();
    } else if (!digit && index > 0) {
      inputRefs[index - 1]?.focus();
    }
    const next = values.map((v, i) => (i === index ? digit : v));
    if (next.every((v) => v.length > 0)) Keyboard.dismiss();
  };

  return (
    <View style={tw`flex-row justify-between`}>
      {values.map((value, index) => {
        const active = value.length > 0 || focusedIndex === index;
        return (
          <View
            key={index}
            style={[
              tw`w-12 h-[54px] bg-white rounded-[10px] border items-center justify-center`,
              { borderColor: active ? "#1668D6" : "#E5E7EB" },
            ]}
          >
            {value.length === 0 ? (
              <View
                pointerEvents="none"
                style={tw`absolute inset-0 items-center justify-center`}
              >
                <AppText weight="bold" cls="text-[18px] text-nav-muted">
                  -
                </AppText>
              </View>
            ) : null}
            <TextInput
              ref={(r) => {
                inputRefs[index] = r;
              }}
              value={value}
              onChangeText={(t) => handleChange(index, t)}
              onFocus={() => setFocusedIndex(index)}
              onBlur={() =>
                setFocusedIndex((cur) => (cur === index ? null : cur))
              }
              keyboardType="number-pad"
              maxLength={1}
              textAlign="center"
              underlineColorAndroid="transparent"
              style={[
                FLUTTER_INPUT,
                [
                  tw`w-full h-full p-0 text-[22px] text-primary`,
                  { fontFamily: fontFamily("bold") },
                ],
              ]}
            />
          </View>
        );
      })}
    </View>
  );
}

/** "Didn't get the code? Resend it ... [clock] 45s" row. */
export function ResendRow({
  canResend,
  seconds,
  onResend,
  resending = false,
}: {
  canResend: boolean;
  seconds: number;
  onResend: () => void;
  resending?: boolean;
}) {
  return (
    <View style={tw`flex-row items-center`}>
      <AppText weight="semibold" cls="text-[14px] text-muted">
        {"Didn't get the code? "}
      </AppText>
      <Pressable disabled={!canResend || resending} onPress={onResend}>
        <AppText
          weight="bold"
          cls={`text-[14px] ${canResend && !resending ? "text-primary" : "text-[#1668D666]"}`}
        >
          {resending ? "Sending..." : "Resend it"}
        </AppText>
      </Pressable>
      <View style={tw`flex-1`} />
      {canResend ? null : (
        <View style={tw`flex-row items-center`}>
          <FlutterIcon name="access-time" size={24} color="#162455" />
          <AppText weight="semibold" cls="text-[15px] text-[#162455] ml-1">
            {`${seconds}s`}
          </AppText>
        </View>
      )}
    </View>
  );
}

/** Shared body of the two "Submit your code" screens (signup OTP / forgot-password OTP). */
export function OtpScreenBody(props: {
  topPadding: number;
  email: string;
  values: string[];
  inputRefs: (TextInput | null)[];
  onChangeDigit: (index: number, value: string) => void;
  canResend: boolean;
  seconds: number;
  onResend: () => void;
  resending?: boolean;
  isLoading: boolean;
  onVerify: () => void;
}) {
  return (
    <AuthScaffold>
      <Gap h={props.topPadding} />
      <AuthBackButton />
      <Gap h={14} />
      <AppText weight="bold" cls="text-[32px] text-ink">
        Submit your code
      </AppText>
      <Gap h={4} />
      <AppText weight="semibold" cls="text-[15px] text-muted">
        Enter the code we have sent to
      </AppText>
      <AppText weight="bold" cls="text-[15px] text-primary">
        {props.email.length > 0 ? props.email : "your email"}
      </AppText>
      <Gap h={24} />
      <OtpBoxes
        values={props.values}
        inputRefs={props.inputRefs}
        onChangeDigit={props.onChangeDigit}
      />
      <Gap h={8} />
      <ResendRow
        canResend={props.canResend}
        seconds={props.seconds}
        onResend={props.onResend}
        resending={props.resending}
      />
      <Gap h={28} />
      <AuthButton
        text="Verify Code"
        onPress={props.onVerify}
        loading={props.isLoading}
      />
      <Gap h={32} />
    </AuthScaffold>
  );
}

import { ReactNode } from "react";
import { ActivityIndicator, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import GradientButton from "@/components/ui/GradientButton";
import { getErrorMessage, isPendingReview } from "@/lib/errors";
import tw, { colors } from "@/lib/tailwind";

interface QueryStateProps {
  isLoading?: boolean;
  error?: unknown;
  onRetry?: () => void;
  /** true when the request succeeded but there is nothing to show */
  isEmpty?: boolean;
  emptyText?: string;
  /** extra classes for the centred box (e.g. "py-10" inside a scroll view) */
  cls?: string;
  children?: ReactNode;
}

/**
 * Loading / error / empty states for a screen section, built only from the app's existing pieces
 * (AppText, GradientButton, brand colour) - ADR-0007 keeps the Flutter design otherwise unchanged.
 * The error text is the backend's `error.message`; a pending customer sees the "being reviewed" message.
 */
export default function QueryState({ isLoading, error, onRetry, isEmpty, emptyText, cls = "", children }: QueryStateProps) {
  if (isLoading) {
    return (
      <View style={tw`flex-1 items-center justify-center py-10 ${cls}`}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  if (error) {
    const pending = isPendingReview(error);
    return (
      <View style={tw`flex-1 items-center justify-center px-6 py-10 ${cls}`}>
        <AppText weight="medium" cls="text-sm text-muted text-center">
          {getErrorMessage(error)}
        </AppText>
        {onRetry && !pending ? (
          <View style={tw`w-40 mt-4`}>
            <GradientButton text="Try again" onPress={onRetry} />
          </View>
        ) : null}
      </View>
    );
  }
  if (isEmpty) {
    return (
      <View style={tw`flex-1 items-center justify-center px-6 py-10 ${cls}`}>
        <AppText weight="medium" cls="text-sm text-muted text-center">
          {emptyText ?? "Nothing here yet."}
        </AppText>
      </View>
    );
  }
  return <>{children}</>;
}

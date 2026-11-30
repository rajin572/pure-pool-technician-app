import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useUpdateMeMutation } from "@/api/authApi";
import type { AuthUser } from "@/api/types";
import { useUploadFilesMutation, uploadImages } from "@/api/uploadApi";
import { AppText } from "@/components/ui/AppText";
import GradientButton from "@/components/ui/GradientButton";
import LabeledField from "@/components/ui/LabeledField";
import QueryState from "@/components/ui/QueryState";
import ScreenHeader from "@/components/ui/ScreenHeader";
import { useAuth } from "@/hooks/useAuth";
import { assetUrl } from "@/lib/asset";
import { getErrorMessage } from "@/lib/errors";
import tw, { colors } from "@/lib/tailwind";
import { errorMsg, successMsg } from "@/lib/toast";
import FlutterIcon from "@/components/ui/FlutterIcon";

/** Port of screen/edit_profile_screen.dart + controller/edit_profile_controller.dart */
export default function EditProfileScreen() {
  const { user, isLoading, error, refetch } = useAuth();
  if (!user) {
    return (
      <SafeAreaView style={tw`flex-1 bg-screen`}>
        <View style={tw`px-4 pt-3`}>
          <ScreenHeader title="Edit Profile" />
        </View>
        <QueryState isLoading={isLoading} error={error} onRetry={refetch} />
      </SafeAreaView>
    );
  }
  return <EditProfileForm user={user} />;
}

function EditProfileForm({ user }: { user: AuthUser }) {
  const [updateMe] = useUpdateMeMutation();
  const [upload] = useUploadFilesMutation();
  // a local file URI after picking a photo; the server URL (or nothing) until then
  const [avatarUrl, setAvatarUrl] = useState(assetUrl(user.avatarUrl) ?? "");
  const [name, setName] = useState(user.name);
  const [saving, setSaving] = useState(false);
  const email = user.email;
  const phone = user.phone ?? "";

  const onChangePhoto = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: false, quality: 1 });
      if (!result.canceled && result.assets[0]) setAvatarUrl(result.assets[0].uri);
    } catch {
      // picker unavailable - ignore (Flutter: TODO)
    }
  };

  const onSave = async () => {
    if (saving) return;
    const n = name.trim();
    if (n.length < 2) {
      errorMsg("Error", "Name must be at least 2 characters");
      return;
    }
    const picked = avatarUrl !== (assetUrl(user.avatarUrl) ?? "");
    if (n === user.name && !picked) {
      router.back();
      return;
    }
    setSaving(true);
    try {
      // only the name and the avatar can change; email and phone are office-managed (never send `phone`: 403)
      const body: { name?: string; avatarUrl?: string } = {};
      if (n !== user.name) body.name = n;
      if (picked) body.avatarUrl = (await uploadImages(upload, [avatarUrl], "avatar"))[0];
      await updateMe(body).unwrap();
      successMsg("Success", "Profile updated");
      router.back();
    } catch (e) {
      errorMsg("Error", getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={tw`flex-1 bg-screen`}>
      <KeyboardAvoidingView style={tw`flex-1`} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={tw`px-4 pt-3`}>
          <ScreenHeader title="Edit Profile" />
        </View>
        <ScrollView style={tw`flex-1`} contentContainerStyle={tw`p-4`} keyboardShouldPersistTaps="handled">
          {/* Avatar + camera badge */}
          <View style={tw`self-center w-[100px] h-[100px]`}>
            <View style={tw`w-[100px] h-[100px] rounded-full bg-line overflow-hidden`}>
              {avatarUrl ? <Image source={{ uri: avatarUrl }} style={tw`w-[100px] h-[100px]`} contentFit="cover" /> : null}
            </View>
            <Pressable
              onPress={onChangePhoto}
              style={tw`absolute -right-0.5 -bottom-0.5 w-[34px] h-[34px] rounded-full bg-[#7CB3FF] border-2 border-white items-center justify-center`}
            >
              <FlutterIcon name="photo-camera" size={18} color="#FFFFFF" />
            </Pressable>
          </View>
          <View style={tw`h-4`} />
          <LabeledField label="Full Name" value={name} onChangeText={setName} icon="person-outline" />
          <View style={tw`h-3`} />
          <LabeledField label="Email" value={email} icon="mail-outline" keyboardType="email-address" readOnly />
          <View style={tw`h-3`} />
          <LabeledField label="Phone Number" value={phone} icon={<FlutterIcon name="phone_outlined" size={20} color={colors.ink} />} keyboardType="phone-pad" readOnly />
          <View style={tw`h-4`} />

          {/* Orange info note */}
          <View style={tw`w-full p-3 rounded-lg bg-[#FAEFE6] border border-[#F3DCC8] flex-row items-start`}>
            <View style={tw`pt-px`}>
              <FlutterIcon name="info-outline" size={16} color={colors.warning} />
            </View>
            <AppText cls="flex-1 ml-2 text-xs leading-[16.8px] text-warning">
              {"Your email address and phone number cannot be changed. " +
                "If you need to update your contact information or experience " +
                "any issues, please contact Support for assistance."}
            </AppText>
          </View>
        </ScrollView>
        <View style={tw`px-4 pt-2 pb-4`}>
          <GradientButton text={saving ? "Saving..." : "Edit Profile"} height={48} onPress={onSave} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

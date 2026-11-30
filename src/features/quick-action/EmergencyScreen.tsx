import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { router, useLocalSearchParams } from "expo-router";
import { Fragment, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppText, fontFamily } from "@/components/ui/AppText";
import { GradientView } from "@/components/ui/Gradient";
import { errorMsg, successMsg } from "@/lib/toast";
import { getErrorMessage } from "@/lib/errors";
import { useReportIncidentMutation, type IncidentReportBody } from "@/api/incidentApi";
import { uploadImages, useUploadFilesMutation } from "@/api/uploadApi";
import tw from "@/lib/tailwind";
import { FLUTTER_INPUT_ML } from "@/lib/flutterText";
import type { PoolListItem } from "@/api/types";
import { AddPhotoTile, FieldLabel, OptionSheet, PhotoGrid } from "./components";
import PoolPicker from "./PoolPicker";
import { EMERGENCY_TYPES, SEVERITY_LEVELS } from "./data";
import FlutterIcon from "@/components/ui/FlutterIcon";

const RED = "#E5484D";

/** Backend `reportIncident` limits: attachments max 10, description max 8000 */
const MAX_PHOTOS = 10;
const MAX_DESCRIPTION = 8000;

/** Port of feature/quick_action/emergency_screen.dart + EmergencyController (REPORT_INCIDENT) */
export default function EmergencyScreen() {
  /** the picked pool (`pool._id` is the poolId the incident needs) */
  // opened from Service details -> Report issue with the visit's pool and visit (route params); from the "+" sheet they are empty
  const params = useLocalSearchParams<{ poolId?: string; poolName?: string; visitId?: string }>();
  const presetPoolId = params.poolId || null;
  const [pool, setPool] = useState<PoolListItem | null>(
    presetPoolId ? { _id: presetPoolId, name: params.poolName || "Pool" } : null,
  );
  const [description, setDescription] = useState("");
  const [selectedSeverity, setSelectedSeverity] = useState<string>("Caution");
  const [selectedEmergencyType, setSelectedEmergencyType] = useState("");
  const [photoPaths, setPhotoPaths] = useState<string[]>([]);
  const [photoPickerOpen, setPhotoPickerOpen] = useState(false);
  const [typePickerOpen, setTypePickerOpen] = useState(false);
  const [uploadFiles] = useUploadFilesMutation();
  const [reportIncident] = useReportIncidentMutation();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const pick = async (source: "gallery" | "camera") => {
    let picked: string | null = null;
    try {
      const options: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 0.8 };
      if (source === "gallery") {
        const result = await ImagePicker.launchImageLibraryAsync(options);
        if (!result.canceled) picked = result.assets[0].uri;
      } else {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (perm.granted) {
          const result = await ImagePicker.launchCameraAsync(options);
          if (!result.canceled) picked = result.assets[0].uri;
        }
      }
    } finally {
      setPhotoPickerOpen(false);
    }
    if (picked) {
      const uri = picked;
      setPhotoPaths((prev) => {
        if (prev.length >= MAX_PHOTOS) {
          errorMsg("Too many photos", `You can add up to ${MAX_PHOTOS} photos.`);
          return prev;
        }
        return [...prev, uri];
      });
    }
  };

  const removePhoto = (index: number) => setPhotoPaths((prev) => prev.filter((_, i) => i !== index));

  const submit = async () => {
    if (isSubmitting) return;
    const text = description.trim();
    if (!pool) return errorMsg("Check the report", "Select the customer's pool first.");
    if (!text) return errorMsg("Check the report", "Describe what happened.");
    if (text.length > MAX_DESCRIPTION) return errorMsg("Check the report", `The description is too long (max ${MAX_DESCRIPTION} characters).`);
    setIsSubmitting(true);
    try {
      const attachments = photoPaths.length ? await uploadImages(uploadFiles, photoPaths, "incident") : [];
      const body: IncidentReportBody = {
        poolId: pool._id,
        severity: selectedSeverity === "Critical" ? "CRITICAL" : "CAUTION",
        description: text,
      };
      if (selectedEmergencyType) body.type = selectedEmergencyType;
      if (attachments.length) body.attachments = attachments;
      // the visit only counts for the pool it belongs to (the backend rejects any other pool)
      if (params.visitId && pool._id === presetPoolId) body.visitId = params.visitId;
      const res = await reportIncident(body).unwrap();
      successMsg(
        "Emergency Request Submitted",
        res.data?.number ? `Reference ${res.data.number}. The office has been alerted.` : "The office has been alerted.",
      );
      router.back();
    } catch (e) {
      errorMsg("Error", getErrorMessage(e, "Could not submit emergency request. Please try again."));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={tw`flex-1 bg-screen`}>
      {/* Header */}
      <View style={tw`px-4 pt-3`}>
        <View style={tw`h-10 items-center justify-center`}>
          <AppText weight="bold" cls="text-[22px]" style={{ color: RED }}>
            Emergency
          </AppText>
          <Pressable onPress={() => router.back()} hitSlop={8} style={tw`absolute left-0`}>
            <GradientView cls="w-[38px] h-[38px] rounded-full items-center justify-center">
              <FlutterIcon name="chevron-left" size={22} color="#FFFFFF" />
            </GradientView>
          </Pressable>
        </View>
      </View>

      <ScrollView style={tw`flex-1`} contentContainerStyle={tw`p-4`} keyboardShouldPersistTaps="handled">
        <FieldLabel text="Customer Name" />
        <PoolPicker value={pool} onChange={setPool} hint="Search Customer Name" inputSize={14} hintSize={13} gap={6} />
        <View style={tw`h-4`} />
        <FieldLabel text="Severity" />
        <View style={tw`flex-row`}>
          {SEVERITY_LEVELS.map((level, i) => {
            const isSelected = selectedSeverity === level;
            return (
              <Fragment key={level}>
                {i > 0 ? <View style={tw`w-2`} /> : null}
                <Pressable
                  onPress={() => setSelectedSeverity(level)}
                  style={[
                    tw`flex-1 h-[52px] rounded-[10px] items-center justify-center`,
                    isSelected ? { backgroundColor: RED } : tw`bg-white border border-line`,
                  ]}
                >
                  <AppText weight="bold" cls={`text-[15px] ${isSelected ? "text-white" : "text-ink"}`}>
                    {level}
                  </AppText>
                </Pressable>
              </Fragment>
            );
          })}
        </View>
        <View style={tw`h-4`} />
        <FieldLabel text="Emergency Type" />
        <Pressable
          onPress={() => setTypePickerOpen(true)}
          style={tw`h-[52px] px-3 bg-white rounded-[10px] border border-line flex-row items-center`}
        >
          <AppText
            weight="semibold"
            cls={`flex-1 text-[13px] ${selectedEmergencyType === "" ? "text-placeholder" : "text-ink"}`}
          >
            {selectedEmergencyType === "" ? "Select Emergency type" : selectedEmergencyType}
          </AppText>
          <FlutterIcon name="keyboard-arrow-down" size={20} color="#9CA3AF" />
        </Pressable>
        <View style={tw`h-4`} />
        <FieldLabel text="Description" />
        <View style={tw`h-[100px] p-3 bg-white rounded-[10px] border border-line`}>
          <TextInput
            value={description}
            onChangeText={setDescription}
            multiline
            placeholder="Detail observations, pump status, pressure readings..."
            placeholderTextColor="#9CA3AF"
            textAlignVertical="top"
            style={[FLUTTER_INPUT_ML, [tw`flex-1 p-0 text-[13px] text-ink`, { fontFamily: fontFamily(description ? "medium" : "regular"), lineHeight: 20 }]]}
          />
        </View>
        <View style={tw`h-4`} />
        <FieldLabel text="Photo Evidence" />
        <PhotoGrid>
          {[
            ...photoPaths.map((path, i) => (
              <View key={`${path}-${i}`} style={tw`flex-1`}>
                <View style={tw`flex-1 rounded-[10px] overflow-hidden`}>
                  <Image source={{ uri: path }} style={tw`w-full h-full bg-line`} contentFit="cover" />
                </View>
                <Pressable
                  onPress={() => removePhoto(i)}
                  hitSlop={6}
                  style={tw`absolute top-1 right-1 w-[22px] h-[22px] rounded-full bg-black/60 items-center justify-center`}
                >
                  <FlutterIcon name="close" size={14} color="#FFFFFF" />
                </Pressable>
              </View>
            )),
            <AddPhotoTile key="add" onPress={() => setPhotoPickerOpen(true)} />,
          ]}
        </PhotoGrid>
      </ScrollView>

      <View style={tw`px-4 pt-2 pb-4`}>
        <Pressable
          onPress={submit}
          disabled={isSubmitting}
          style={({ pressed }) => [
            tw`w-full h-[52px] rounded-[10px] items-center justify-center`,
            { backgroundColor: isSubmitting ? "rgba(229,72,77,0.6)" : RED, opacity: pressed ? 0.85 : 1 },
          ]}
        >
          {isSubmitting ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <AppText weight="bold" cls="text-base text-white">
              Submit
            </AppText>
          )}
        </Pressable>
      </View>

      <OptionSheet
        visible={typePickerOpen}
        onClose={() => setTypePickerOpen(false)}
        titleStyle="onest14"
        options={EMERGENCY_TYPES.map((type) => ({
          title: type,
          onPress: () => {
            setSelectedEmergencyType(type);
            setTypePickerOpen(false);
          },
        }))}
      />

      <OptionSheet
        visible={photoPickerOpen}
        onClose={() => setPhotoPickerOpen(false)}
        titleStyle="default"
        options={[
          { title: "Choose from Gallery", icon: { lib: "flutter", name: "photo_library_outlined" }, onPress: () => void pick("gallery") },
          { title: "Take a Photo", icon: { lib: "flutter", name: "camera_alt_outlined" }, onPress: () => void pick("camera") },
        ]}
      />
    </SafeAreaView>
  );
}

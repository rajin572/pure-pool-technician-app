import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { router, useLocalSearchParams } from "expo-router";
import { Fragment, useState } from "react";
import { Pressable, ScrollView, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppText, fontFamily } from "@/components/ui/AppText";
import { GradientView } from "@/components/ui/Gradient";
import GradientButton from "@/components/ui/GradientButton";
import { errorMsg } from "@/lib/toast";
import { getErrorMessage } from "@/lib/errors";
import { useRequestQuoteMutation } from "@/api/quotesApi";
import { uploadImages, useUploadFilesMutation } from "@/api/uploadApi";
import tw from "@/lib/tailwind";
import { FLUTTER_INPUT_ML } from "@/lib/flutterText";
import type { PoolListItem, QuoteCategory, QuoteRequestBody, QuoteUrgency } from "@/api/types";
import { AddPhotoTile, FieldLabel, OptionSheet, PhotoGrid, ResultDialog, SearchField, SpecIcon } from "./components";
import PoolPicker from "./PoolPicker";
import { ISSUE_TYPES, IssueType, URGENCY_LEVELS } from "./data";
import FlutterIcon from "@/components/ui/FlutterIcon";

const PRIMARY = "#1668D6";

/** Backend policy `quoteDefaults.minTechnicianPhotos` and the `quoteRequest` limits (photos max 10, labour hours max 200) */
const MIN_PHOTOS = 2;
const MAX_PHOTOS = 10;
const MAX_LABOUR_HOURS = 200;
const URGENCY_CODES: Record<string, QuoteUrgency> = { "Can wait": "CAN_WAIT", "Do soon": "DO_SOON", "Doing now": "DOING_NOW" };

/** Port of feature/quick_action/request_quote_screen.dart + RequestQuoteController */
export default function RequestQuoteScreen() {
  // Steps: 0 Issue Type, 1 Information, 2 Photo Evidence, 3 Note
  const [currentStep, setCurrentStep] = useState(0);
  const [selectedIssueId, setSelectedIssueId] = useState("");

  /** the picked pool (`pool._id` is the poolId the quote needs, wired in task 07) */
  // opened from Work Done with the visit's pool and visit (route params); from the "+" sheet they are empty
  const params = useLocalSearchParams<{ poolId?: string; poolName?: string; visitId?: string }>();
  const presetPoolId = params.poolId || null;
  const [pool, setPool] = useState<PoolListItem | null>(
    presetPoolId ? { _id: presetPoolId, name: params.poolName || "Pool" } : null,
  );
  const [affectedEquipment, setAffectedEquipment] = useState("");
  const [replacementPart, setReplacementPart] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [laborHours, setLaborHours] = useState(1.5);
  const [selectedUrgency, setSelectedUrgency] = useState<string>("Can wait");

  const [photoPaths, setPhotoPaths] = useState<string[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);

  const [customerNote, setCustomerNote] = useState("");
  const [officeNote, setOfficeNote] = useState("");

  const [uploadFiles] = useUploadFilesMutation();
  const [requestQuote] = useRequestQuoteMutation();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sentOpen, setSentOpen] = useState(false);

  const nextStep = () => setCurrentStep((s) => (s < 3 ? s + 1 : s));
  const previousStep = () => {
    if (currentStep > 0) setCurrentStep(currentStep - 1);
    else router.back();
  };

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
      setPickerOpen(false);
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

  const removePhoto = (path: string) => {
    setPhotoPaths((prev) => {
      const i = prev.indexOf(path);
      return i === -1 ? prev : [...prev.slice(0, i), ...prev.slice(i + 1)];
    });
  };

  /** the first problem found, with the step that holds it, or null */
  const validate = (): { step: number; message: string } | null => {
    if (!pool) return { step: 1, message: "Select the customer's pool first." };
    if (!Number.isInteger(quantity) || quantity <= 0) return { step: 1, message: "Quantity must be at least 1." };
    if (!Number.isFinite(laborHours) || laborHours < 0 || laborHours > MAX_LABOUR_HOURS)
      return { step: 1, message: `Labour hours must be between 0 and ${MAX_LABOUR_HOURS}.` };
    if (affectedEquipment.trim().length > 200) return { step: 1, message: "Affected equipment is too long (max 200 characters)." };
    if (replacementPart.trim().length > 200) return { step: 1, message: "Replacement part is too long (max 200 characters)." };
    if (photoPaths.length < MIN_PHOTOS) return { step: 2, message: `Add at least ${MIN_PHOTOS} photos. The customer sees them on the quote.` };
    if (photoPaths.length > MAX_PHOTOS) return { step: 2, message: `You can add up to ${MAX_PHOTOS} photos.` };
    if (customerNote.trim().length > 4000 || officeNote.trim().length > 4000) return { step: 3, message: "A note is too long (max 4000 characters)." };
    return null;
  };

  const submitQuote = async () => {
    if (isSubmitting) return;
    const problem = validate();
    if (problem || !pool) {
      if (problem) {
        setCurrentStep(problem.step);
        errorMsg("Check the quote", problem.message);
      }
      return;
    }
    setIsSubmitting(true);
    try {
      const photos = await uploadImages(uploadFiles, photoPaths, "quote");
      const body: QuoteRequestBody = {
        poolId: pool._id,
        photos,
        partQuantity: quantity,
        labourHours: laborHours,
        urgency: URGENCY_CODES[selectedUrgency],
      };
      if (selectedIssueId) body.category = selectedIssueId.toUpperCase() as QuoteCategory;
      if (affectedEquipment.trim()) body.affectedEquipment = affectedEquipment.trim();
      if (replacementPart.trim()) body.replacementPart = replacementPart.trim();
      if (customerNote.trim()) body.customerNote = customerNote.trim();
      if (officeNote.trim()) body.officeNote = officeNote.trim();
      // the visit only counts for the pool it belongs to (the backend rejects any other pool)
      if (params.visitId && pool._id === presetPoolId) body.visitId = params.visitId;
      await requestQuote(body).unwrap();
      setSentOpen(true);
    } catch (e) {
      errorMsg("Error", getErrorMessage(e, "Could not submit quote. Please try again."));
    } finally {
      setIsSubmitting(false);
    }
  };

  const isLastStep = currentStep === 3;

  return (
    <SafeAreaView style={tw`flex-1 bg-screen`}>
      {/* Header (back button + fixed title) */}
      <View style={tw`px-4 pt-3`}>
        <View style={tw`h-9 items-center justify-center`}>
          <AppText weight="bold" cls="text-xl text-ink">
            Request a Quote
          </AppText>
          <Pressable onPress={previousStep} hitSlop={8} style={tw`absolute left-0 top-[-2px]`}>
            <GradientView cls="w-10 h-10 rounded-full items-center justify-center">
              <FlutterIcon name="chevron-left" size={22} color="#FFFFFF" />
            </GradientView>
          </Pressable>
        </View>
      </View>

      <View style={tw`flex-1`}>
        {currentStep === 0 ? (
          <ScrollView contentContainerStyle={tw`p-4`}>
            {ISSUE_TYPES.map((issue, i) => (
              <Fragment key={issue.id}>
                {i > 0 ? <View style={tw`h-[10px]`} /> : null}
                <IssueRow issue={issue} isSelected={selectedIssueId === issue.id} onPress={() => setSelectedIssueId(issue.id)} />
              </Fragment>
            ))}
          </ScrollView>
        ) : currentStep === 1 ? (
          <ScrollView contentContainerStyle={tw`p-4`} keyboardShouldPersistTaps="handled">
            <FieldLabel text="Customer Name" />
            <PoolPicker value={pool} onChange={setPool} hint="Search Customer Name" inputSize={13} hintSize={14} gap={8} />
            <View style={tw`h-4`} />
            <FieldLabel text="Affected Equipment" />
            <SearchField
              value={affectedEquipment}
              onChange={setAffectedEquipment}
              hint="e.g. AstralPool Victoria Plus 1.5 CV"
              inputSize={13}
              hintSize={14}
              gap={8}
            />
            <View style={tw`h-4`} />
            <FieldLabel text="Replacement Part" />
            <SearchField
              value={replacementPart}
              onChange={setReplacementPart}
              hint="Pentair Commercial Dual Pump"
              inputSize={13}
              hintSize={14}
              gap={8}
            />
            <View style={tw`h-4`} />
            <FieldLabel text="Quantity" />
            <StepperRow
              display={String(Math.trunc(quantity))}
              onIncrement={() => setQuantity((q) => q + 1)}
              onDecrement={() => setQuantity((q) => (q > 1 ? q - 1 : q))}
            />
            <View style={tw`h-4`} />
            <FieldLabel text="Est. Labour hour" />
            <StepperRow
              display={`${laborHours.toFixed(1)} h`}
              onIncrement={() => setLaborHours((h) => h + 0.5)}
              onDecrement={() => setLaborHours((h) => (h > 0.5 ? h - 0.5 : h))}
            />
            <View style={tw`h-4`} />
            <FieldLabel text="Urgency Level" />
            <View style={tw`flex-row`}>
              {URGENCY_LEVELS.map((level, i) => (
                <Fragment key={level}>
                  {i > 0 ? <View style={tw`w-2`} /> : null}
                  <View style={tw`flex-1`}>
                    <UrgencyChip level={level} isSelected={selectedUrgency === level} onPress={() => setSelectedUrgency(level)} />
                  </View>
                </Fragment>
              ))}
            </View>
          </ScrollView>
        ) : currentStep === 2 ? (
          <ScrollView contentContainerStyle={tw`p-4`}>
            <FieldLabel text="Photo Evidence" />
            <PhotoGrid>
              {[
                ...photoPaths.map((path, i) => <PhotoThumb key={`${path}-${i}`} path={path} onRemove={() => removePhoto(path)} />),
                <AddPhotoTile key="add" onPress={() => setPickerOpen(true)} />,
              ]}
            </PhotoGrid>
            <View style={tw`h-4`} />
            <View style={tw`w-full p-3 bg-primary-soft rounded-[10px] border border-[#BFD9FA] flex-row items-start`}>
              <FlutterIcon name="camera_alt_outlined" size={18} color={PRIMARY} />
              <View style={tw`w-2`} />
              <AppText weight="medium" cls="flex-1 text-xs text-primary" style={{ lineHeight: 16.8 }}>
                {"These become the photos the customer sees on the quote, so " +
                  "this step matters more than usual. Minimum 2 clear photos required."}
              </AppText>
            </View>
          </ScrollView>
        ) : (
          <ScrollView contentContainerStyle={tw`p-4`} keyboardShouldPersistTaps="handled">
            <NoteCard title="Customer Note" value={customerNote} onChange={setCustomerNote} />
            <View style={tw`h-[10px]`} />
            <NoteCard title="Office Notes" value={officeNote} onChange={setOfficeNote} />
          </ScrollView>
        )}
      </View>

      {/* Bottom button (Next Step / Submit quote) */}
      <View style={tw`px-4 pt-2 pb-4`}>
        <GradientButton
          text={isLastStep ? "Submit quote" : "Next Step"}
          height={52}
          icon={isLastStep ? undefined : "arrow-forward-ios"}
          iconTrailing
          onPress={isLastStep ? submitQuote : nextStep}
          disabled={isSubmitting}
        />
      </View>

      <OptionSheet
        visible={pickerOpen}
        onClose={() => setPickerOpen(false)}
        titleStyle="default"
        options={[
          { title: "Choose from Gallery", icon: { lib: "flutter", name: "photo_library_outlined" }, onPress: () => void pick("gallery") },
          { title: "Take a Photo", icon: { lib: "flutter", name: "camera_alt_outlined" }, onPress: () => void pick("camera") },
        ]}
      />

      <ResultDialog
        visible={sentOpen}
        title="Quote Sent Successfully"
        message="The quote has been sent to the Back Office for review."
        onDone={() => {
          setSentOpen(false); // close dialog
          router.back(); // back from the request quote screen
        }}
      />
    </SafeAreaView>
  );
}

function IssueRow({ issue, isSelected, onPress }: { issue: IssueType; isSelected: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={tw`p-3 bg-white rounded-lg border border-line flex-row items-center`}>
      <View style={[tw`w-[50px] h-[50px] rounded-lg items-center justify-center`, { backgroundColor: isSelected ? PRIMARY : "#F0F1F3" }]}>
        <SpecIcon icon={issue.icon} size={22} color={isSelected ? "#FFFFFF" : "#5E6062"} />
      </View>
      <View style={tw`w-3`} />
      <View style={tw`flex-1`}>
        <AppText weight="bold" cls="text-[15px] text-ink">
          {issue.title}
        </AppText>
        <AppText weight="medium" cls="text-xs text-body mt-0.5">
          {issue.subtitle}
        </AppText>
      </View>
      <View style={tw`w-2`} />
      <View
        style={[
          tw`w-[22px] h-[22px] rounded-full items-center justify-center`,
          isSelected ? { backgroundColor: PRIMARY } : tw`border-[1.5px] border-line-strong`,
        ]}
      >
        {isSelected ? <FlutterIcon name="check" size={14} color="#FFFFFF" /> : null}
      </View>
    </Pressable>
  );
}

function StepperRow({ display, onIncrement, onDecrement }: { display: string; onIncrement: () => void; onDecrement: () => void }) {
  return (
    <View style={tw`h-[46px] px-1 bg-white rounded-[10px] border border-line flex-row items-center`}>
      <Pressable onPress={onDecrement} style={tw`w-9 h-9 items-center justify-center`}>
        <FlutterIcon name="remove" size={18} color="#1B1C1C" />
      </Pressable>
      <View style={tw`flex-1 items-center justify-center`}>
        <AppText weight="bold" cls="text-sm text-ink">
          {display}
        </AppText>
      </View>
      <Pressable onPress={onIncrement} style={tw`w-9 h-9 items-center justify-center`}>
        <FlutterIcon name="add" size={18} color="#1B1C1C" />
      </Pressable>
    </View>
  );
}

function UrgencyChip({ level, isSelected, onPress }: { level: string; isSelected: boolean; onPress: () => void }) {
  const label = (
    <AppText weight="bold" cls={`text-sm ${isSelected ? "text-white" : "text-ink"}`}>
      {level}
    </AppText>
  );
  return (
    <Pressable onPress={onPress}>
      {isSelected ? (
        <GradientView cls="h-[52px] rounded-[10px] items-center justify-center">{label}</GradientView>
      ) : (
        <View style={tw`h-[52px] bg-white rounded-[10px] border border-line items-center justify-center`}>{label}</View>
      )}
    </Pressable>
  );
}

function PhotoThumb({ path, onRemove }: { path: string; onRemove: () => void }) {
  return (
    <View style={tw`flex-1`}>
      <View style={tw`flex-1 rounded-[10px] overflow-hidden`}>
        <Image source={{ uri: path }} style={tw`w-full h-full bg-line`} contentFit="cover" />
      </View>
      <Pressable
        onPress={onRemove}
        hitSlop={6}
        style={tw`absolute top-1 right-1 w-[22px] h-[22px] rounded-full bg-black/60 items-center justify-center`}
      >
        <FlutterIcon name="close" size={14} color="#FFFFFF" />
      </Pressable>
    </View>
  );
}

function NoteCard({ title, value, onChange }: { title: string; value: string; onChange: (v: string) => void }) {
  return (
    <View style={tw`w-full p-3 bg-white rounded-[14px] border border-line`}>
      <AppText weight="bold" cls="text-[15px] text-primary">
        {title}
      </AppText>
      <View style={tw`h-2`} />
      <View style={tw`h-[100px] px-3 py-1 bg-surface rounded-[10px]`}>
        <TextInput
          value={value}
          onChangeText={onChange}
          multiline
          placeholder="Add Note"
          placeholderTextColor="#9CA3AF"
          textAlignVertical="top"
          style={[FLUTTER_INPUT_ML, [tw`flex-1 p-0 text-sm text-ink`, { fontFamily: fontFamily(value ? "medium" : "regular"), lineHeight: 21 }]]}
        />
      </View>
    </View>
  );
}

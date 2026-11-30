# purepool_technician_flutter → purepool_technician_app (React Native) conversion guide

Source of truth for the design: `../purepool_technician_flutter/lib/` (Flutter + GetX).
This app is a **design-only, 1:1 port**: every screen, widget, text, spacing, size, colour, radius,
shadow, icon and interaction state from Flutter is reproduced. Nothing is dropped and nothing is added.
No API calls: the dummy data in each GetX controller is ported as-is (local state / constants).

It was started from `../purepool_main_app` (the customer app port, itself built on `app-template`),
because the technician Flutter app shares many files verbatim with the customer app (forgot-password
flow, profile sub-screens, legal/FAQ/language, logout/delete dialogs). Those RN files were reused and
only the technician differences applied (sign-in without back button / sign-up link, profile menu
with "My Works", 40px ScreenHeader button, GradientButton radius 14 / 16px).

Not ported (dead code in Flutter — whole files are wrapped in `/* ... */`):
`lib/services/*`, `feature/homepage/notifications_screen.dart`, `feature/homepage/controller/notifications_controller.dart`,
`feature/homepage/binding/notification_binding.dart`.

## Stack

Expo SDK 57 + Expo Router, styling with **twrnc** (`tw` from `@/lib/tailwind`), tokens in `tailwind.config.js`.
Extra deps: `expo-linear-gradient`, `@react-native-masked-view/masked-view`, `@expo-google-fonts/{onest,inter,barlow}`.

## Flutter → RN mapping rules

| Flutter | React Native |
|---|---|
| `GoogleFonts.onest(fontSize: n, fontWeight: w)` | `<AppText weight=".." cls="text-[n px]">` (`font="inter"` / `font="barlow"` for those families). w400 regular, w500 medium, w600 semibold, w700 bold |
| `Color(0xFF1B1C1C)` etc. | token classes: `text-ink` 1B1C1C, `text-body` 313233, `text-ink-dark` 1A1A1A, `text-muted` 5E6062, `text-placeholder` 9CA3AF, `text-nav-muted` 8C929C, `border-line` E5E7EB, `border-line-strong` D1D5DB, `border-nav-line` E5E8EA, `bg-screen` F9FAFB, `bg-surface` F3F4F6, `text-primary` 1668D6, `text-primary-light` 21B8E0, `bg-primary-soft` EAF2FF, `text-danger` E5484D, `bg-danger-soft` FBE9E9, `text-warning` EF9A3C, `text-success` 22C55E. Other colours: arbitrary value `bg-[#3B1F1F]`, opacity `bg-black/40` or `rgba()` |
| `LinearGradient([0xFF21B8E0, 0xFF1668D6])` | `<GradientView cls="...">` (`@/components/ui/Gradient`), `direction="vertical"` for top→bottom, `colors={[...]}` for others |
| `ShaderMask` gradient text | `<GradientText weight="bold" cls="text-xs">` |
| `SvgPicture.asset(ImagesLink.x, colorFilter: ...)` | `<SvgIcon source={ImagesLink.x} size={..} tintColor=".." />` (`@/config/images`) |
| `Image.asset(ImagesLink.png)` | `Image` from `expo-image` with `source={ImagesLink.x}` |
| `Icons.some_name` (Material) | `<FlutterIcon name="some_name" />` (`@/components/ui/FlutterIcon`): Flutter's own MaterialIcons font, exact glyphs. The name must exist in `flutterIconCodepoints.ts` (regenerate it from Flutter's `icons.dart` for a new icon) |
| `GradientButton` (radius 14, Onest 16 bold, `iconTrailing`), `LabeledField`, `ScreenHeader` (40px back button) | same-named components in `src/components/ui/` |
| `Scaffold(backgroundColor) + SafeArea` | `SafeAreaView` from `react-native-safe-area-context` with `edges` matching (Flutter SafeArea default = all sides) |
| `SingleChildScrollView` / `ListView` | `ScrollView` / `FlatList`; keep paddings exactly |
| `SizedBox(height: n)` | `<View style={tw\`h-[n px]\`} />` or margin |
| `EdgeInsets`, radius, sizes | exact px via arbitrary values (`px-[18px]`, `rounded-[14px]`) or the equal Tailwind step (4px units) |
| `BoxShadow(color, blur, offset)` | `shadowColor/shadowOpacity/shadowRadius(blur/2)/shadowOffset` + `elevation` on Android |
| `Obx` / `.obs` controller state | `useState` in the screen; state shared across several screens → a React context in `src/features/<feature>/` |
| `Get.toNamed(AppRoutes.X)` / `Get.back()` / `Get.offAllNamed` | `router.push(route)` / `router.back()` / `router.replace(route)` (use `router.dismissAll()` first when clearing a stack) |
| `Get.arguments` | `router.push({ pathname, params })` + `useLocalSearchParams()` (JSON-stringify objects) |
| `Get.snackbar(...)` | `successMsg()` / `errorMsg()` from `@/lib/toast` |
| `showDialog` / `Get.dialog` | RN `Modal` transparent + fade, same card design |
| `showModalBottomSheet` | RN `Modal` transparent + slide, sheet anchored to bottom, same design |
| `image_picker` | `expo-image-picker` |
| `TextField` | RN `TextInput` with `fontFamily` from `fontFamily()` (AppText.tsx) and `placeholderTextColor` |

## Route table (Flutter AppRoutes → Expo Router path)

| Flutter | RN route |
|---|---|
| SPLASHSCREEN | `/(splash-screen)` (→ sign-in after 3 s) |
| SIGNINSCREEN | `/(auth)/sign-in` |
| FORGOTPASSWORDEMAILSCREEN / FORGOTPASSWORDOTPSCREEN / SETNEWPASSWORDSCREEN | `/(auth)/forgot-password-email`, `/(auth)/forgot-password-otp`, `/(auth)/set-new-password` |
| NAVIGATIONBAR | `/(tabs)` — tabs `index` (Home), `schedule`, `chat`, `profile`; centre "+" opens the Quick Action sheet (`TechTabBar`) |
| EDIT_PROFILE, PASSWORD_SECURITY, CHANGE_PASSWORD, MY_WORKS, NOTIFICATION_SETTINGS, LANGUAGE, FAQ, TERMS_CONDITIONS, PRIVACY_POLICIES | `/(main)/edit-profile`, `password-security`, `change-password`, `my-works`, `notification-settings`, `language`, `faq`, `terms`, `privacy` |
| REQUEST_QUOTE | `/(main)/request-quote` |
| REPORT_INCIDENT | `/(main)/report-incident` (EmergencyScreen) |
| CHAT_DETAILS | `/(main)/chat-details` |
| SERVICE_DETAILS | `/(main)/service-details` |
| SERVICE_VISIT | `/(main)/service-visit` |
| POOL_DATA_VERIFICATION | `/(main)/pool-data-verification` |

Route files are thin re-exports; screen code, local widgets, dummy data and stores live in
`src/features/<feature>/` (`auth`, `profile`, `home`, `schedule`, `chat`, `quick-action`, `service-visit`).

## Tab bar

Unlike the customer app, the technician nav is **not floating**: `Column[Expanded(IndexedStack), nav]`.
`TechTabBar` renders a white bar (padding 4 + bottom inset) under the screens, so tab screens do not
need extra bottom padding beyond what the Flutter code itself sets.

## Status (2026-11-28)

All 22 Flutter routes + the 4 tabs and the quick-action sheet are ported (`tsc --noEmit` clean,
`expo export --platform android` bundles). Not yet checked on a device.

Known, deliberate deviations (RN limits):
- Snackbars → the template toast card (`successMsg`/`errorMsg`); sheets render their own `<Toast>` so it shows above the Modal.
- Dashed borders → native `borderStyle: "dashed"` (`react-native-svg` not installed).
- Ripples → pressed tint/opacity; Material `ListTile`/`DropdownButton` popups rebuilt as RN Modals with M3 default metrics.
- RobotoMono (part code) → Menlo (iOS) / monospace (Android).
- Quick-action sheet close button is tappable (in Flutter it sits outside its hit-test box and barely reacts).
- Service submitted "Done" uses `router.dismissTo("/(tabs)")` (= `Get.until(NAVIGATIONBAR)`).

Shared state: `features/auth/forgot.store.ts`, `features/profile/languageStore.ts`,
`features/service-visit/serviceVisitStore.ts` (context shared with the add-* sheets).

## Visual verification against the Flutter build (2026-11-29)

Method: the Flutter app was built for web (a scratch copy, `flutter create --platforms=web` + `flutter build web`) and the RN app
exported as a single-page web build; every screen, sheet and dialog was captured side by side at 390x844 and pixel-diffed.
All 22 routes + 4 tabs, the quick-action sheet, all 7 Service Visit steps, the Add Chemical/Part/Equipment sheets, the submitted dialogs and Chat details now line up to the pixel in
layout (dividers, field edges, text start positions); remaining pixel differences are glyph rasterisation (CanvasKit vs the
browser/native text engine: bold looks slightly lighter in Flutter, borderline line breaks can differ).

Final run (both apps, 85 jobs / 143 screenshots after the FlutterIcon + text-box fixes): mean pixel diff 2.2%, no screen
above 6.4% except tech step 3 Water Readings (11.7%) - a uniform 16px scroll offset only, because the Flutter web build uses
desktop (compact) density for the "Need no changes" TextButton (32px) while RN keeps the phone 48px tap target. Other top
diffs: avatars that Flutter web cannot load (CORS) and glyph rasterisation. A final check on a real device is still recommended.

Rules learned from the measurements (already applied app-wide, keep them when adding screens):
- **Text box**: Flutter `Text` inherits M3 `bodyMedium` -> `height: 1.43`, `letterSpacing: 0.25`, and every line box is rounded to a
  whole pixel. `AppText` applies this by default (and rounds explicit `height`/`leading-*` too). Do not use twrnc's Tailwind line heights.
- **TextField**: text and hint inherit `bodyLarge` -> `letterSpacing: 0.5` (spread `FLUTTER_INPUT` first in the TextInput style).
  An outlined TextField is its own height (14px text + 2x14 padding = 48px) even inside a taller `SizedBox`; prefix/suffix
  48px icon boxes overhang the border by 4px; text without a prefix starts 19px inside the border.
- **Fonts**: `assets/fonts/*` are the exact files `google_fonts` downloads at runtime (fonts.gstatic.com, sha256-checked).
- **Borders**: `Material(shape: ...side)` borders take no layout space (subtract 1px from the padding); `Container` borders do.
- **Dialogs**: M3 `Dialog` has no shadow (`shadowColor` transparent). Dropdown menus keep elevation 8, surface `#FFF7FB`
  (from `ColorScheme.fromSeed(0xFFF5E6F3)`), 8px vertical padding.
- **twrnc**: arbitrary flex (`flex-[3]`) is silently ignored - use `style={{ flex: 3 }}`.
- **Web only**: with `web.output: "static"` the pre-render has window width 0, so `useWindowDimensions()` styles break in a static
  web export (native is unaffected). Prefer parent-relative layout (`flex-1` + `aspectRatio`, like Flutter's GridView).
- Splash glow is `assets/images/splash_glow.png`, generated with Flutter's own BoxShadow gaussian.
- **Icons**: every icon is `FlutterIcon` (`src/components/ui/FlutterIcon.tsx`) rendering Flutter's own MaterialIcons font
  (`assets/fonts/FlutterMaterialIcons.otf`, copied from the Flutter SDK), so `Icons.x_outlined` glyphs are exact. Use the Flutter
  name (`"visibility_off_outlined"`; hyphens also work). New icon -> regenerate `flutterIconCodepoints.ts` from `icons.dart`.
- **Theme colours**: the Flutter theme is `ColorScheme.fromSeed(0xFFF5E6F3)` (M3). Widgets that take colours from the theme use:
  onSurface `#1F1A1F` (ListTile title, TextField text without a colour), onSurfaceVariant `#4C444C` (ListTile icon, unchecked
  Checkbox border), surface `#FFF7FB` (dropdown menu), surfaceContainerHigh `#F0E5EC`, outline `#7E747D`.
- **Density**: the phone build uses standard density + padded tap targets (TextButton reserves 48px, ListTile 56px). The Flutter
  *web* build runs with desktop (compact) density, so those few controls look smaller there - the RN port follows the phone values.
- **Multiline TextField**: text and hint lines are round(fontSize x 1.5) (bodyLarge height) unless Flutter sets `height`.
- Tab bar active icon on web uses a CSS mask fallback (`MaskedView` has no web implementation); native uses MaskedView.
- **Multiline TextField**: text and hint lines are round(fontSize x 1.5) (bodyLarge height) unless Flutter sets `height`.

## API integration (planned 2026-11-30)

This app is track **TA** of the workspace integration plan (technician app). Before wiring any screen read, in `../project-docs/`:
`04-architecture/adr/0007-mobile-apps-join-the-integration.md`, `05-delivery/implementation-plan.md` (app status board and
order), the "Mobile apps" section of the task file you work on (`05-delivery/tasks/NN-*.md`: endpoints, field mappings, test
cases), and `05-delivery/test-plan.md` (device testing). Task 00 (the API foundation) was built on 2026-11-30: `src/api/*`,
`src/features/auth/session.ts`, `QueryState`, `assetUrl()`, SecureStore sessions; next is task 01. Existing screens keep their
design; missing screens are built in this app's design (ADR-0007 amendment).

- **Delete account dialog text** (owner approved 2026-11-30): the Flutter line "This action is permanent and cannot be undone." is now "Our team will review your request and confirm by email.", because the backend only records a deletion request (`POST /auth/me/deletion-request`); the office confirms by email and the account stays active until then. Nothing else in the dialog changed.

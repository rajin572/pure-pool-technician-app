# Expo SDK 57

Read the versioned docs at https://docs.expo.dev/versions/v57.0.0/ before writing Expo code.

This app is a 1:1 React Native port of `../purepool_technician_flutter` (design only, no API yet).
Read `docs/CONVERSION.md` before changing any screen: it has the Flutter → RN mapping rules and the route table.

## Conventions (read before adding code)

- Routing: Expo Router, files in `src/app`. Route groups: `(splash-screen)`, `(auth)` (sign-in + forgot password), `(tabs)` (Home / Schedule / Chat / Profile with `TechTabBar` and its centre "+" quick-action button), `(main)` (every pushed screen). Route files are thin; screen code lives in `src/features/<feature>/`.
- Styling: `twrnc`. Import `tw` from `@/lib/tailwind`. Design tokens live ONLY in `tailwind.config.js`.
- Colours: use tokens (`bg-screen`, `text-ink`, `text-muted`, `border-line`, `text-primary`, `text-danger` ...); a colour used once or twice in the Flutter design may be an arbitrary value (`bg-[#FBE9E9]`).
- Brand gradient (#21B8E0 → #1668D6): `<GradientView>` / `<GradientText>` from `@/components/ui/Gradient`.
- Text: `<AppText weight="semibold" cls="text-sm text-ink">` (Onest by default, `font="inter"` / `font="barlow"`).
- SVG icons: `<SvgIcon source={ImagesLink.x} />` (`@/config/images`). Material icons: `<FlutterIcon name="chevron_left" />` (Flutter `Icons.*` name, exact glyphs from Flutter's own font) - not `@expo/vector-icons`.
- Text: `AppText` already applies Flutter's default text box (height 1.43, letterSpacing 0.25, whole-pixel lines); don't add Tailwind line heights.
- Shared UI: `GradientButton`, `LabeledField`, `ScreenHeader` in `src/components/ui/`.
- API: integration plan = track **TA** in `../project-docs/` (ADR-0007; each task file's "Mobile apps" section). RTK Query. Add endpoints with `baseApi.injectEndpoints` in `src/api/*Api.ts`. Add new cache tags to `baseApi.tagTypes`.
- Feedback: `successMsg()` / `errorMsg()` from `@/lib/toast`.
- Secrets/tokens: only via `@/utils/authStorage` (SecureStore). Never hardcode API keys; use `EXPO_PUBLIC_*` env for public config only.

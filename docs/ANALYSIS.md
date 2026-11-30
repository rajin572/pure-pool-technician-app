# Analysis of the three source apps

Source: `customer-app`, `merchant-app`, `rider-app` (all Expo SDK 57, RN 0.86, Expo Router, RTK Query, twrnc, react-hook-form, Manrope font, olive `#5B7410` brand).

## What was identical in all three (-> became the template core)

- Boot flow: fonts -> session check -> route (`app/index.tsx`), splash/onboarding group, `(auth)` group, tab group
- Auth flow: login, register, email OTP, forgot password -> OTP -> reset, profile setup gate
- Profile: personal info, change password, delete account, about / privacy / terms (CMS HTML), notifications list
- RTK Query `baseApi` (Bearer token from AsyncStorage, FormData handling), `authApi`, `staticApi`, notifications API
- Custom pill bottom tab bar (copy-pasted 6 times with only the item list differing)
- UI kit: Button, BackButton header, FormTextInput, FormPasswordInput, toast config, confirm modal, skeletons

## What is app-specific (-> intentionally left out)

| App | Left out |
|-----|----------|
| customer | products, shops, restaurants, hotels, buses/seats, cart, favourites, orders, live order tracking, delivery addresses, Google login, maps, realtime (Echo/Pusher) |
| merchant | 4 role dashboards (e-commerce, hotel, restaurant, bus), product/hotel/bus forms, analytics + charts, payouts/wallet, seat view |
| rider | deliveries, live map + directions, online/offline, wallet + payout, vehicle/licence documents, delivery OTP |

(The multi-role *pattern* from merchant - role -> tab group mapping - is kept in `src/config/roles.ts`.)

## Problems found in the originals (fixed in the template)

1. **Hard-coded Google Maps API key** in `customer-app/app.json` and `rider-app/app.json` (same key; also Google OAuth client IDs in source). Keys in a repo are public. -> Template has none. **Action for you: restrict (package + SHA-1 / bundle id) or rotate that key in Google Cloud.**
2. **Auth token in AsyncStorage** (plain text). -> Template uses `expo-secure-store` (Keychain/Keystore).
3. **Three different token storage schemes** (`token`, `@user_auth_token` unused, `user` JSON) and rider/merchant `baseApi` without 401 handling; only customer handled expired sessions. -> One `baseApi` with global 401/blocked handling.
4. **API URL hard-coded** in `lib/url.ts`. -> `EXPO_PUBLIC_API_URL`.
5. **Auth-screen header/sheet duplicated** in 5+ screens per app. -> `AuthShell`.
6. **Hard-coded colours/hex in many places** (`#5B7410`, `#5A7314`, `#F86B17`... two slightly different "olives"). -> design tokens in `tailwind.config.js`.
7. **Font utility names like `font-Manrope-SemiBold.ttf`** (accidental `.ttf` in class names). -> `<AppText weight>`.
8. **Package names `stickersmash` / `react-native-templete`** left from scaffolding in 3 package.json files.
9. **Error handling copy-pasted** as a 6-line ternary in every catch. -> `getErrorMessage()`.
10. **Version drift between apps** (expo ~57.0.15 / .16 / .24, RN 0.86.2 / 0.86.3, async-storage 2.2.0 vs 3.1.1). -> template pinned to the newest Expo-validated set (`expo install` checked).
11. Unused / dead files: `src/utils/authStorage.ts` fully commented out (customer), `(auth)/index.tsx` placeholder, commented-out tab screens (rider), duplicate `PasswordInput`/`FormPasswordInput`, `CustomInput`/`FormTextInput`. -> one component each.
12. Rider tab layout `HIDDEN_ROUTES` lists routes that do not exist (copy-paste from customer). -> bar renders only routes listed in `TAB_ITEMS`.
13. Account deletion present (good, needed for App Store / Play) - kept.

## Decisions

- Kept: Expo Router + RTK Query + twrnc + react-hook-form (same as all apps, so your team's knowledge carries over).
- Dropped: `@expo/ui`, `expo-glass-effect`, `expo-symbols`, `react-native-keyboard-aware-scroll-view` (old), `react-native-vector-icons` (duplicate of `@expo/vector-icons`), `react-native-svg` + hand-written SVG string icons (Ionicons instead), `expo-location`, `expo-device`, `expo-web-browser`, `expo-linear-gradient`, datetimepicker - none are needed by the foundation.
- Icons: Ionicons everywhere (the originals mixed ~200 lines of inline SVG strings with Ionicons).
- Onboarding uses icons, not stock Unsplash URLs / brand images from the source apps.

## Verification done

`npm install` Â· `npx expo install expo-secure-store` Â· `tsc --noEmit` (0 errors) Â· `expo export --platform android` (bundle built) Â· `expo-doctor` (21/21 checks pass; render-html "unmaintained" notice excluded in package.json).
Not done: running on a device/emulator and real backend calls (no access to your API) - do a smoke test of login -> OTP -> tabs against your backend first.


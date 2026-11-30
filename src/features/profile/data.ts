import type { Locale } from "@/api/types";
import { FaqItem, LegalSection } from "./types";

// Static content (FAQ and legal text are placeholders until the client supplies them).

export const APP_VERSION = "1.0.0";

export const FAQS: FaqItem[] = Array.from({ length: 5 }, () => ({
  question: "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do e",
  answer: "Show the code on your pass to staff at the venue entrance. They'll scan it and let you in.",
}));

const LOREM1 =
  "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod " +
  "tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim " +
  "veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea " +
  "commodo consequat. Duis aute irure dolor in reprehenderit in voluptate " +
  "velit esse cillum dolore eu fugiat nulla pariatur.";

const LOREM2 =
  "Magna etiam tempor orci eu lobortis elementum nibh. Vulputate enim nulla " +
  "aliquet porttitor lacus. Orci sagittis eu volutpat odio. Cras semper " +
  "auctor neque vitae tempus quam pellentesque nec. Non quam lacus " +
  "suspendisse faucibus interdum posuere lorem ipsum dolor.";

const LOREM3 =
  "Consequat id porta nibh venenatis cras sed. Ipsum nunc aliquet bibendum " +
  "enim facilisis gravida neque. Nibh tellus molestie nunc non blandit " +
  "massa. Quam pellentesque nec nam aliquam sem et tortor consequat id.";

export const LEGAL_SECTIONS: LegalSection[] = [
  { title: "1. Types of Data We Collect", body: LOREM1 },
  { title: "2. Use of Your Personal Data", body: LOREM2 },
  { title: "3. Disclosure of Your Personal Data", body: LOREM3 },
];

/** Display name -> backend `preferredLocale` (the app has no translations yet; the value is only stored). */
export const LANGUAGES: { label: string; code: Locale }[] = [
  { label: "English", code: "en" },
  { label: "Spanish", code: "es" },
  { label: "German", code: "de" },
  { label: "French", code: "fr" },
  { label: "Dutch", code: "nl" },
];

export const languageLabel = (code?: string | null) => LANGUAGES.find((l) => l.code === code)?.label ?? "";

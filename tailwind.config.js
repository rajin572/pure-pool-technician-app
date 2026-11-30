/**
 * SINGLE SOURCE OF TRUTH for the design system (ported 1:1 from purepool_flutter).
 * Consumed by twrnc (see src/lib/tailwind.ts) - not by web Tailwind.
 *
 * Brand gradient (Flutter LinearGradient [0xFF21B8E0, 0xFF1668D6]) = brand-start -> brand-end.
 * Colours used only once or twice in the Flutter code are written as arbitrary values
 * (e.g. bg-[#FBE9E9]) in the screen itself.
 *
 * @type {import('tailwindcss').Config}
 */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      screens: {
        sm: "360px",
        md: "420px",
        lg: "680px",
      },
      colors: {
        primary: {
          DEFAULT: "#1668D6", // AppColors.primaryColor, gradient end
          light: "#21B8E0", // gradient start
          soft: "#EAF2FF",
        },
        "brand-start": "#21B8E0",
        "brand-end": "#1668D6",
        ink: "#1B1C1C", // headings / main text
        body: "#313233", // body text
        "ink-dark": "#1A1A1A",
        muted: "#5E6062", // secondary text
        placeholder: "#9CA3AF", // hints / tertiary text
        "nav-muted": "#8C929C", // inactive nav labels
        line: "#E5E7EB", // borders / dividers
        "line-strong": "#D1D5DB",
        "nav-line": "#E5E8EA",
        screen: "#F9FAFB", // scaffold background
        surface: "#F3F4F6",
        danger: "#E5484D",
        "danger-soft": "#FBE9E9",
        warning: "#EF9A3C",
        success: "#22C55E",
      },
      // Prefer <AppText weight="..." font="..."> which maps these for you.
      fontFamily: {
        onest: ["Onest_400Regular"],
        "onest-medium": ["Onest_500Medium"],
        "onest-semibold": ["Onest_600SemiBold"],
        "onest-bold": ["Onest_700Bold"],
        inter: ["Inter_400Regular"],
        "inter-medium": ["Inter_500Medium"],
        "inter-semibold": ["Inter_600SemiBold"],
        "inter-bold": ["Inter_700Bold"],
        barlow: ["Barlow_400Regular"],
        "barlow-medium": ["Barlow_500Medium"],
        "barlow-semibold": ["Barlow_600SemiBold"],
        "barlow-bold": ["Barlow_700Bold"],
      },
    },
  },
  plugins: [],
};

import { create } from "twrnc";

// Single twrnc instance configured from tailwind.config.js (the design-system source of truth)
const tw = create(require("../../tailwind.config"));

export default tw;

/** Raw colour values for places that cannot use classes (icons, gradients, ActivityIndicator...). */
export const colors = {
  primary: tw.color("primary") ?? "#1668D6",
  primaryLight: tw.color("primary-light") ?? "#21B8E0",
  ink: tw.color("ink") ?? "#1B1C1C",
  body: tw.color("body") ?? "#313233",
  muted: tw.color("muted") ?? "#5E6062",
  placeholder: tw.color("placeholder") ?? "#9CA3AF",
  navMuted: tw.color("nav-muted") ?? "#8C929C",
  line: tw.color("line") ?? "#E5E7EB",
  screen: tw.color("screen") ?? "#F9FAFB",
  danger: tw.color("danger") ?? "#E5484D",
  warning: tw.color("warning") ?? "#EF9A3C",
  success: tw.color("success") ?? "#22C55E",
  white: "#FFFFFF",
};

/** Flutter `LinearGradient(colors: [0xFF21B8E0, 0xFF1668D6])` - default direction is left -> right. */
export const brandGradient = ["#21B8E0", "#1668D6"] as const;

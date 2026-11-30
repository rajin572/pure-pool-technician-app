import { ComponentProps } from "react";
import FlutterIcon from "@/components/ui/FlutterIcon";

/** Flutter IconData: a FlutterIcon glyph, or the closest FlutterIcon glyph for `*_outlined` ones. */
/** Flutter `Icons.<name>` rendered with FlutterIcon */
export type IconSpec = { lib: "flutter"; name: ComponentProps<typeof FlutterIcon>["name"] };

/** Port of model/quick_action_item.dart + QuickActionController.actions */
export interface QuickActionItem {
  id: "request_quote" | "report_incident";
  title: string;
  subtitle: string;
  icon: IconSpec;
  color: string;
  /** Color.withOpacity(0.4) of `color`, used for the border */
  borderColor: string;
  bgColor: string;
}

export const QUICK_ACTIONS: QuickActionItem[] = [
  {
    id: "request_quote",
    title: "Request a quote",
    subtitle: "Equipment replacement, repairs, upgrades",
    icon: { lib: "flutter", name: "description_outlined" }, // Icons.description_outlined
    color: "#1668D6",
    borderColor: "rgba(22,104,214,0.4)",
    bgColor: "#EAF2FF",
  },
  {
    id: "report_incident",
    title: "Report Incident",
    subtitle: "Leak, equipment failure, safety hazard",
    icon: { lib: "flutter", name: "warning-amber" }, // Icons.warning_amber_rounded
    color: "#E5484D",
    borderColor: "rgba(229,72,77,0.4)",
    bgColor: "#FBE9E9",
  },
];

/** Port of model/issue_type.dart + RequestQuoteController.issueTypes */
export interface IssueType {
  id: string;
  title: string;
  subtitle: string;
  icon: IconSpec;
}

export const ISSUE_TYPES: IssueType[] = [
  {
    id: "equipment_failure",
    title: "Equipment failure",
    subtitle: "Pump seized, motor burnt out, electronics error",
    icon: { lib: "flutter", name: "warning-amber" },
  },
  {
    id: "worn_part",
    title: "Worn part",
    subtitle: "Impeller, seals, gaskets, filter cartridge degraded",
    icon: { lib: "flutter", name: "settings_outlined" }, // settings_outlined
  },
  {
    id: "leak",
    title: "Leak",
    subtitle: "Pipe fracture, valve dripping, fitting cracked",
    icon: { lib: "flutter", name: "water_drop_outlined" }, // water_drop_outlined
  },
  {
    id: "structural_damage",
    title: "Structural damage",
    subtitle: "Cracked skimmer, broken tile, coping stone loose",
    icon: { lib: "flutter", name: "broken_image_outlined" }, // broken_image_outlined
  },
  {
    id: "upgrade_recommended",
    title: "Upgrade recommended",
    subtitle: "Variable speed pump, LED lighting, salt system",
    icon: { lib: "flutter", name: "build_outlined" }, // build_outlined
  },
  {
    id: "other",
    title: "Other",
    subtitle: "Custom repair or specialized installation needed",
    icon: { lib: "flutter", name: "help-outline" },
  },
];

export const URGENCY_LEVELS = ["Can wait", "Do soon", "Doing now"] as const;

export const SEVERITY_LEVELS = ["Caution", "Critical"] as const;

export const EMERGENCY_TYPES = ["Pipe leak", "Electrical failure", "Pump flooding", "Chemical spill", "Other"] as const;

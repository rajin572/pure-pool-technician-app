import { Redirect } from "expo-router";

/** BOOT GATE: fonts are loaded in the root layout; hand over to the animated splash (Flutter initialRoute = SPLASHSCREEN). */
export default function Index() {
  return <Redirect href="/(splash-screen)" />;
}

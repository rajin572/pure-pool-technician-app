import LegalScaffold from "../components/LegalScaffold";
import { LEGAL_SECTIONS } from "../data";

/** screen/terms_screen.dart */
export const TermsScreen = () => <LegalScaffold title="Terms of Service" sections={LEGAL_SECTIONS} />;

/** screen/privacy_screen.dart */
export const PrivacyScreen = () => <LegalScaffold title="Privacy Policy" sections={LEGAL_SECTIONS} />;

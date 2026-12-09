import type { Metadata } from "next";
import { InfoTextPage } from "@/components/info-text-page";

export const metadata: Metadata = { title: "פרטיות", description: "איזה מידע ROBOSOURCE שומר ולמה.", alternates: { canonical: "/privacy" } };

/** The text is the admin's (הגדרות, תוכן האתר); the facts come from פרטי העסק. */
export default function PrivacyPage() {
  return <InfoTextPage page="privacy" />;
}

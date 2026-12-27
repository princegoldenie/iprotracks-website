import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./experience.css";
import "./account-experience.css";
import "./lesson-audio-reader.css";
import "./lms-assistant.css";
import "./floating-lms-assistant.css";
import FloatingLmsAssistant from "@/components/learning/floating-lms-assistant";
import GlobalPreferences from "./global-preferences";

export const metadata: Metadata = {
  title: {
    default: "iProTracks | IPPN Global Academy",
    template: "%s | iProTracks",
  },
  description:
    "Structured practical learning pathways from IPPN Global Academy — learn skills, build portfolios, and prepare for global opportunities.",
  applicationName: "IPPN iProTracks",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#21150f",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body><GlobalPreferences />{children}<FloatingLmsAssistant /></body>
    </html>
  );
}

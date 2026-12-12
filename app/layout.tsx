import type { Metadata, Viewport } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import "./globals.css";
import "./styles/ticket.css";
import "./styles/features.css";
import "./styles/landing.css";

// One family throughout. Schibsted Grotesk was drawn for a newspaper, so it holds up in dense
// tables of prices and dates as well as at headline sizes.
const sans = Schibsted_Grotesk({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#15233a",
};

export const metadata: Metadata = {
  title: "Andiamo · Villanova ’27",
  description: "Plan a post-grad trip without the group-chat spiral. Italy and Greece, plus cheaper alternatives.",
  applicationName: "Andiamo",
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
  appleWebApp: { capable: true, title: "Andiamo", statusBarStyle: "default" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={sans.variable}>
      <body>{children}</body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import { Outfit, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import Shell from "@/components/Shell";
import { AuthProvider } from "@/lib/auth";
import { APP_NAME, APP_TAGLINE } from "@/lib/config";

const outfit = Outfit({ variable: "--font-outfit", subsets: ["latin"], weight: ["400", "500", "600"] });
const mono = JetBrains_Mono({ variable: "--font-jbmono", subsets: ["latin"] });

export const metadata: Metadata = { metadataBase: new URL("https://the-6ix-line.vercel.app"), title: APP_NAME, description: APP_TAGLINE, openGraph: { title: APP_NAME, description: APP_TAGLINE, images: ["/og.png"] }, twitter: { card: "summary_large_image", images: ["/og.png"] } };
export const viewport: Viewport = { themeColor: "#e7e7e7", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${outfit.variable} ${mono.variable}`}>
      <body className="min-h-dvh font-sans">
        <AuthProvider><Shell>{children}</Shell></AuthProvider>
      </body>
    </html>
  );
}

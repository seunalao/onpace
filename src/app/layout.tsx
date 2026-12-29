import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

// Inter is the font from the design. Next.js downloads it at build time,
// so the phone does not need to fetch it from Google.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Onpace",
  description: "Turn yearly goals into weekly steps and stay on pace together.",
  // The name iPhones suggest under the home screen icon.
  appleWebApp: { title: "Onpace", capable: false },
};

// Makes the page fit phone screens and tints the browser bar.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#F4F5FA",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}

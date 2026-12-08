import type { Metadata, Viewport } from "next";
import { Inter, Tomorrow } from "next/font/google";
import "./globals.css";

// Display: Tomorrow - wide, rounded-square letters, built like the logo. Upright for names and labels,
// italic for the giant model words and the numbers.
const tomorrow = Tomorrow({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-tomorrow",
  display: "swap",
});
// Body: a neutral sans for running text and stat descriptions.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: "Garage",
  description:
    "Look at a sports car, then take it apart: orbit it, explode it, watch the air move over it and inspect how each part works.",
};

export const viewport: Viewport = {
  themeColor: "#ededeb",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${tomorrow.variable} ${inter.variable} h-full antialiased`}>
      <body className="h-full">{children}</body>
    </html>
  );
}

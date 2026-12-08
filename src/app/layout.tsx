import type { Metadata, Viewport } from "next";
import { Inter, Saira } from "next/font/google";
import { car } from "@/cars";
import "./globals.css";

// Display: Saira (variable, with its width axis) - the giant word, edge text, labels, headings.
const saira = Saira({ subsets: ["latin"], axes: ["wdth"], variable: "--font-saira", display: "swap" });
// Body: a neutral sans for running text and stat descriptions.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: `Garage - ${car.modelYear} ${car.fullName}`,
  description: `Look at the ${car.fullName} (${car.chassis}), then take it apart: orbit it, explode it, watch the air move over it and inspect how each part works.`,
};

export const viewport: Viewport = {
  themeColor: "#ededeb",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${saira.variable} ${inter.variable} h-full antialiased`}>
      <body className="h-full">{children}</body>
    </html>
  );
}

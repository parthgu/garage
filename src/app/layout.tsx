import type { Metadata, Viewport } from "next";
import { Archivo, Archivo_Black, IBM_Plex_Mono } from "next/font/google";
import { car } from "@/cars";
import "./globals.css";

const archivoBlack = Archivo_Black({ weight: "400", subsets: ["latin"], variable: "--font-archivo-black" });
const archivo = Archivo({ subsets: ["latin"], variable: "--font-archivo", axes: ["wdth"] });
const plexMono = IBM_Plex_Mono({ weight: ["400", "500"], subsets: ["latin"], variable: "--font-plex-mono" });

export const metadata: Metadata = {
  title: `Garage - ${car.modelYear} ${car.fullName}`,
  description: `Look at the ${car.fullName} (${car.chassis}), then take it apart: orbit it, explode it, watch the air move over it and inspect how each part works.`,
};

export const viewport: Viewport = {
  themeColor: "#dddbd6",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${archivoBlack.variable} ${archivo.variable} ${plexMono.variable} h-full antialiased`}>
      <body className="h-full">{children}</body>
    </html>
  );
}

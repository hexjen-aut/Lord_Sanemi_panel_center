import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import { PwaRegister } from "@/components/PwaRegister";
import { BandeauEchec } from "@/components/os/Effets";
import "./globals.css";

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
});

export const metadata: Metadata = {
  title: "Sanemi OS",
  description: "Dashboard personnel de Lord Sanemi — Hexjen Conceptions",
  appleWebApp: {
    title: "Sanemi OS",
    statusBarStyle: "black-translucent",
  },
  icons: {
    apple: "/apple-touch-icon.png",
  },
  other: {
    "apple-mobile-web-app-capable": "yes",
  },
};

export const viewport: Viewport = {
  themeColor: "#0c0c0d",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${archivo.variable} h-full`}
    >
      <body className="min-h-full bg-black text-ink font-sans antialiased">
        <PwaRegister />
        <BandeauEchec />
        {children}
      </body>
    </html>
  );
}

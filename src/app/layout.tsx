import type { Metadata } from "next";
import { Padauk, Noto_Serif_Myanmar, Cinzel, Cormorant_Garamond } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const padauk = Padauk({
  variable: "--font-padauk",
  subsets: ["myanmar"],
  weight: ["400", "700"],
});

const notoSerifMyanmar = Noto_Serif_Myanmar({
  variable: "--font-noto-myanmar",
  subsets: ["myanmar"],
  weight: ["400", "500", "600", "700"],
});

const cinzel = Cinzel({
  variable: "--font-cinzel",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "မသိဘူးငြင်းတယ် — Royal Rizz CTF",
  description: "A Burmese-royal-court prompt-injection challenge. Rizz your way into the heart of Prince Kanaung or Queen Suphayalat.",
  keywords: ["CTF", "prompt injection", "Myanmar", "Burmese", "rizz", "UITCTF"],
  authors: [{ name: "UIT CTF" }],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="my" suppressHydrationWarning>
      <body
        className={`${padauk.variable} ${notoSerifMyanmar.variable} ${cinzel.variable} ${cormorant.variable} antialiased`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}

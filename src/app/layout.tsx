import type { Metadata } from "next";
import { Outfit, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const outfitSans = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "Hitech Steel Industries — AI Chatbot",
  description:
    "Zero-hallucination AI chatbot for Hitech Steel Industries. Accurate product info, verified URLs, no fake prices. Fencing, gates & steel solutions.",
  keywords: [
    "Hitech Steel",
    "fencing",
    "gates",
    "steel",
    "Saudi Arabia",
    "AI chatbot",
    "hitechfence",
  ],
  authors: [{ name: "Hitech Steel Industries" }],
  icons: {
    icon: "https://www.hitechfence.com/wp-content/uploads/2023/01/cropped-Hitech-Logo-32x32.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${outfitSans.variable} ${jetbrainsMono.variable} antialiased bg-background text-foreground font-[var(--font-outfit)]`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}

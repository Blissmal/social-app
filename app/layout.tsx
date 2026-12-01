import type { Metadata } from "next";
import localFont from "next/font/local";
import "@astryxdesign/core/reset.css";
import "@astryxdesign/core/astryx.css";
import "./globals.css";
import { AstryxThemeProvider } from "@/components/providers/AstryxThemeProvider";
import { Toaster } from "react-hot-toast";
import Navbar from "@/components/layout/Navbar";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: "Bls | Socially",
  description: "A modern social media app powered by Next.js",
  icons: [{ url: "/favicon.ico", sizes: "any", type: "image/x-icon" }],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <AstryxThemeProvider>
          <div className="min-h-screen">
            <Navbar />
            <main className="py-8">
              <div className="max-w-7xl mx-auto px-2 md:px-4">{children}</div>
            </main>
          </div>
          <Toaster />
        </AstryxThemeProvider>
      </body>
    </html>
  );
}

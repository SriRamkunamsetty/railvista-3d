import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Railway 3D — Experience. Explore. Book.",
  description:
    "India's first immersive 3D train booking experience. Explore authentic Indian trains, inspect your seat in first-person view, and book with confidence.",
  icons: {
    icon: "/logo.jpg",
    apple: "/logo.jpg",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen bg-[#f2f5fa] text-[#0d192b] antialiased">
        {children}
      </body>
    </html>
  );
}

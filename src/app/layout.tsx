import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "RailVista 3D — Immersive Indian Railway Booking",
  description:
    "Explore authentic 3D Indian trains, walk inside realistic coaches, inspect your window view, and reserve exact seats and berths.",
  icons: {
    icon: "/logo.jpg",
    apple: "/logo.jpg",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen bg-[#f6f6f3] text-[#141413] antialiased">
        {children}
      </body>
    </html>
  );
}

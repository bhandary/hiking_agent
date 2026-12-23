import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Inter, Instrument_Serif } from "next/font/google";
import React from "react";
import { NuqsAdapter } from "nuqs/adapters/next/app";

const inter = Inter({
  subsets: ["latin"],
  preload: true,
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-instrument",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Hiking Trailhead",
  description: "Plan nearby hikes with park, trail, and weather guidance.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Hiking Trailhead",
    statusBarStyle: "black-translucent",
  },
  openGraph: {
    title: "Hiking Trailhead",
    description: "Plan nearby hikes with park, trail, and weather guidance.",
  },
  twitter: {
    title: "Hiking Trailhead",
    description: "Plan nearby hikes with park, trail, and weather guidance.",
  },
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/icons/icon.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#1B4332",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={instrumentSerif.variable}
    >
      <head>
        <meta
          name="apple-mobile-web-app-capable"
          content="yes"
        />
      </head>
      <body className={inter.className}>
        <NuqsAdapter>{children}</NuqsAdapter>
      </body>
    </html>
  );
}

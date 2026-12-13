import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import "./globals.css"
import Providers from "./providers"

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
})

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
})

export const metadata: Metadata = {
  title: {
    default: "DevTrack — Developer Productivity Dashboard",
    template: "%s | DevTrack",
  },
  description:
    "Auto-track coding contests (Codeforces, LeetCode, CodeChef), hackathons (Unstop), sync real-time algorithmic stats, generate AI project architectures, and organize sprint workflows.",
  keywords: [
    "developer dashboard",
    "codeforces tracker",
    "leetcode tracker",
    "hackathon tracker",
    "coding contests",
    "competitive programming",
    "project management",
    "developer productivity",
  ],
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "DevTrack",
    title: "DevTrack — Your Coding Life, Organized",
    description:
      "Auto-track coding contests, hackathons, and coding stats. AI-powered project planning for developers.",
  },
  twitter: {
    card: "summary_large_image",
    title: "DevTrack — Developer Productivity Dashboard",
    description:
      "Auto-track coding contests, hackathons, and coding stats. AI-powered project planning for developers.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: "/favicon.ico",
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="dark">
      <body className={`${geistSans.variable} ${geistMono.variable}`}>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  )
}

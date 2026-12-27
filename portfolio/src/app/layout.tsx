import type { Metadata } from "next";
import { Bricolage_Grotesque, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import Header from "./components/Header";
import LavaBackground from "./components/LavaBackground";
import { PERSON } from "@/lib/person";
import { FEED_TYPES, SITE_NAME, SITE_URL } from "@/lib/site";
import { Analytics } from "@vercel/analytics/next"

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
  description: PERSON.description,
  authors: [{ name: PERSON.name, url: SITE_URL }],
  alternates: { types: FEED_TYPES },
  openGraph: { type: "website", siteName: SITE_NAME },
  twitter: { card: "summary_large_image", creator: "@alexch3n" },
  icons: { icon: { url: '/frieren-spinning.gif', type: 'image/gif' } },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${jetbrainsMono.variable} ${bricolage.variable}`} suppressHydrationWarning>
        <div className="container">
          <Header />
          <main className="main-content">
            {children}
          </main>
        </div>
        <LavaBackground />
        <Analytics />
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import { JetBrains_Mono, Newsreader } from "next/font/google";
import "./globals.css";
import Header from "./components/Header";
import HalftoneWaves from "./components/HalftoneWaves";
import { INTRO_SEEN_SCRIPT } from "@/lib/intro";
import { FEED_TYPES, SITE_NAME, SITE_URL } from "@/lib/site";
import { Analytics } from "@vercel/analytics/next"

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
  description: "personal portfolio",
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
      <body className={`${jetbrainsMono.variable} ${newsreader.variable}`} suppressHydrationWarning>
        <script dangerouslySetInnerHTML={{ __html: INTRO_SEEN_SCRIPT }} />
        <div className="container">
          <Header />
          <main className="main-content">
            {children}
          </main>
        </div>
        <HalftoneWaves />
        <Analytics />
      </body>
    </html>
  );
}

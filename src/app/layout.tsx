import "./globals.css";
import type { Metadata, Viewport } from "next";
import { DM_Sans } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";

import { site } from "@/content/site";

const dmSans = DM_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-dm-sans",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.name, template: `%s · ${site.name}` },
  description: site.description,
  // Public pages add their own preview with pageMetadata().
  openGraph: {
    siteName: site.name,
    images: [{ url: site.ogImage.src, alt: site.ogImage.alt }],
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#070815" };

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={dmSans.className}>
      <body className="bg-[#070815] text-white">
        {children}
        {/* Cookie-free page counts; Web Analytics must be on in Vercel. */}
        <Analytics />
      </body>
    </html>
  );
}

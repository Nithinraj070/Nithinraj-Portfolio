import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "@fontsource/barlow-condensed/latin-600.css";
import "./globals.css";
import { Navigation } from "@/components/Navigation";
const site =
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL
    : "http://localhost:3000");
export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: {
    default: "Nithinraj P. — Software Engineering & Cybersecurity",
    template: "%s | Nithinraj P.",
  },
  description:
    "Projects, experiments and CTF results from Nithinraj P., a Computer Science Engineering student at VIT Chennai exploring software, security and creative technology.",
  openGraph: {
    type: "website",
    siteName: "Nithinraj P.",
    images: [
      {
        url: "/cover.jpg",
        width: 1200,
        height: 630,
        alt: "Nithinraj P. — Digital Monolith",
      },
    ],
  },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#0a0b0d" };
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={GeistSans.variable + " " + GeistMono.variable}
    >
      <body>
        <a href="#content" className="skip">
          Skip to content
        </a>
        <Navigation />
        <div id="content" tabIndex={-1}>
          {children}
        </div>
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import ScrollReset from "@/components/ScrollReset";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "MurtAPI — API Infrastructure for AI Agents",
  description: "One API key. Every e-commerce API your agent needs — handled reliably. Auth, rate limits, retries, and error normalization built in.",
  openGraph: {
    title: "MurtAPI — API Infrastructure for AI Agents",
    description: "One API key. Every e-commerce API your agent needs — handled reliably.",
    url: "https://murtapi.com",
    siteName: "MurtAPI",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "MurtAPI — API Infrastructure for AI Agents",
    description: "One API key. Every e-commerce API your agent needs — handled reliably.",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "name": "MurtAPI",
  "applicationCategory": "DeveloperApplication",
  "operatingSystem": "Web",
  "description": "The safety layer between AI agents and commerce APIs. MurtAPI prevents duplicate refunds, broken auth, and rate-limit crashes when AI agents operate your Shopify store. One API key. Every e-commerce API your agent needs — handled reliably.",
  "url": "https://murtapi.com",
  "offers": {
    "@type": "Offer",
    "price": "0",
    "priceCurrency": "USD",
    "description": "Free beta — sign up at murtapi.com"
  },
  "provider": {
    "@type": "Organization",
    "name": "MurtAPI",
    "url": "https://murtapi.com"
  },
  "featureList": [
    "Shopify GraphQL rate limit management — cost budgeting and queuing",
    "Auth vault with proactive OAuth token refresh across multiple APIs",
    "Idempotency envelope — webhook deduplication before agent sees events",
    "Mutation safety registry — blocks unsafe retries on non-idempotent Shopify mutations",
    "Normalized error format across Shopify, Klaviyo, Stripe, ShipStation, and more",
    "Response filtering — strips JSON bloat to agent-essential fields only",
    "GID to REST ID auto-translation for Shopify hybrid environments",
    "HMAC webhook signature validation at ingress"
  ],
  "audience": {
    "@type": "Audience",
    "audienceType": "Developers building AI agents on Shopify, DTC brands running autonomous e-commerce agents, Shopify Partners"
  }
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: `history.scrollRestoration='manual';` }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="min-h-full flex flex-col">
        <ScrollReset />
        {children}
      </body>
    </html>
  );
}

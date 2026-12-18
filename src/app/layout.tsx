import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import "./globals.css";
import { Providers } from "@/components/providers";
import { SessionProvider } from "@/components/session";
import { Footer, Navbar } from "@/components/chrome";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000"),
  title: {
    default: "EcoRx Al Dhafra",
    template: "%s · EcoRx Al Dhafra",
  },
  description: "Register unused, expired or damaged medicines in Al Dhafra, route each record to a safe pathway and follow its impact.",
  icons: { icon: "/img/mark.png", apple: "/img/mark.png" },
  openGraph: {
    title: "EcoRx Al Dhafra",
    description: "A safe way out for unused medicine in Al Dhafra.",
    images: ["/og.png"],
  },
};

export const viewport: Viewport = {
  themeColor: "#f7f4ee",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Every page carries a per-request CSP nonce, so nothing is prerendered.
  await connection();
  return (
    <html lang="en" dir="ltr" suppressHydrationWarning>
      <body className="min-h-dvh bg-page text-ink">
        <Providers>
          <SessionProvider>
          <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-[70] focus:rounded-lg focus:bg-card focus:px-4 focus:py-2">
            Skip to content
          </a>
          <Navbar />
          <main id="main">{children}</main>
          <Footer />
          </SessionProvider>
        </Providers>
      </body>
    </html>
  );
}

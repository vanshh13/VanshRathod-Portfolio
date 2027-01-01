import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import { AnalyticsConsent } from "@/components/analytics-consent";
import { QueryProvider } from "@/components/providers/query-provider";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { GlassesThemeToggle } from "@/components/theme/glasses-theme-toggle";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { env } from "@/lib/env";
import "./globals.css";
import "@/components/theme/glasses-theme-toggle.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(env.SITE_URL),
  title: "Vansh Rathod | Portfolio",
  description:
    "Computer Engineering graduate and software developer building practical web applications and full-stack solutions.",
  icons: {
    icon: "/site-favicon",
    shortcut: "/site-favicon",
  },
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Vansh Rathod | Portfolio",
    description:
      "Explore Vansh Rathod's software projects, professional background, and creative work.",
    type: "website",
    url: "/",
    siteName: "Vansh Rathod | Portfolio",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "Vansh Rathod portfolio",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Vansh Rathod | Portfolio",
    description:
      "Explore Vansh Rathod's software projects, professional background, and creative work.",
    images: ["/opengraph-image"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <Script id="theme-bootstrap" strategy="beforeInteractive">
          {`(() => {
            let theme;
            try {
              const saved = localStorage.getItem("vanshos-theme");
              if (saved === "light" || saved === "dark") theme = saved;
            } catch {}
            theme ??= matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
            const root = document.documentElement;
            root.dataset.theme = theme;
            root.classList.toggle("dark", theme === "dark");
            root.style.colorScheme = theme;
          })();`}
        </Script>
      </head>
      <body className="flex min-h-full flex-col">
        <ThemeProvider>
          <QueryProvider>
            <SiteHeader />
            <div className="flex-1">{children}</div>
            <SiteFooter />
            <AnalyticsConsent />
            <GlassesThemeToggle />
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

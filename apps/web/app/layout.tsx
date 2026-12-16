import type { Metadata, Viewport } from "next";
import { Hanken_Grotesk } from "next/font/google";
import Providers from "@/components/shared/Providers";
import {
  APP_DESCRIPTION,
  APP_NAME,
  APP_SHORT_NAME,
  THEME_COLOR_DARK,
  THEME_COLOR_LIGHT,
} from "@/lib/appMetadata";
import { cn } from "@/lib/utils";
import "./globals.css";

const hankenGrotesk = Hanken_Grotesk({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

/** The manifest (app/manifest.ts) and the icons (app/icon.svg, app/apple-icon.png) are added by file. */
export const metadata: Metadata = {
  title: { default: APP_NAME, template: `%s · ${APP_NAME}` },
  description: APP_DESCRIPTION,
  applicationName: APP_NAME,
  // Added to an iPhone's Home Screen, the app opens full screen with a light status bar.
  appleWebApp: { capable: true, title: APP_SHORT_NAME, statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: THEME_COLOR_LIGHT },
    { media: "(prefers-color-scheme: dark)", color: THEME_COLOR_DARK },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={cn("font-sans", hankenGrotesk.variable)}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import { Hanken_Grotesk } from "next/font/google";
import Providers from "@/components/shared/Providers";
import { cn } from "@/lib/utils";
import "./globals.css";

const hankenGrotesk = Hanken_Grotesk({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Stock & Sales", template: "%s · Stock & Sales" },
  description: "Stock, sales and profit for a small Italy → Bangladesh reseller.",
  applicationName: "Stock & Sales",
  appleWebApp: { capable: true, title: "Stock", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#1a1a19" },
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

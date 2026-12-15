import type { Metadata, Viewport } from "next";
import { getCopy } from "@/i18n";
import "./globals.css";

const copy = getCopy();

export const metadata: Metadata = {
  title: { default: copy.site.name, template: `%s · ${copy.site.name}` },
  description: copy.site.tagline,
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#2f6f5e",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-dvh antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:bg-white focus:p-2"
        >
          {copy.common.skipToContent}
        </a>
        {children}
      </body>
    </html>
  );
}

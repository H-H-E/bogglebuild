import type { Metadata, Viewport } from "next";
import { ProgressProvider } from "@/components/ProgressProvider";
import { SiteHeader } from "@/components/SiteHeader";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Boggle Build | Little cubes. Big discoveries.",
    template: "%s | Boggle Build",
  },
  description:
    "Build all 1,000 Fry words with one set of Boggle cubes. A touch-friendly spelling game, calibrated printable workbook, and a little room to learn.",
  applicationName: "Boggle Build",
  appleWebApp: {
    capable: true,
    title: "Boggle Build",
    statusBarStyle: "default",
  },
  icons: { icon: "/icon.svg", apple: "/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f7f5ee",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <ProgressProvider>
          <a className="skip-link" href="#main-content">
            Skip to content
          </a>
          <SiteHeader />
          {children}
          <footer className="site-footer no-print">
            <p>
              <span className="footer-wordmark">bogglebuild.</span> A little
              practice, a word at a time.
            </p>
            <p>Built for curious hands. Progress stays in this browser.</p>
            <p className="trademark-note">
              An independent learning tool. Boggle is a trademark of Hasbro. Not
              affiliated with or endorsed by Hasbro.
            </p>
          </footer>
        </ProgressProvider>
      </body>
    </html>
  );
}

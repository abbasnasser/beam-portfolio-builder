import type { Metadata } from "next";
import "./globals.css";

// Fonts are temporarily system fonts. The planned Arabic and Latin font
// pairing (IBM Plex Sans Arabic via next/font) is added in the RTL phase.
export const metadata: Metadata = {
  title: "Beam Portfolio",
  description: "Build and publish your professional portfolio.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}

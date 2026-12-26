import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Session Pass Studio",
  description:
    "Create shareable session post cards and verifiable completion certificates.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-bg text-ink">
        {children}
      </body>
    </html>
  );
}

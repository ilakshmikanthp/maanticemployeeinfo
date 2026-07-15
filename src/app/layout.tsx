import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "Maantic Employee Status Report",
  description: "Vendor employee sprint status dashboard"
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

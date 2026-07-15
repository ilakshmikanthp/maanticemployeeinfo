import type { Metadata } from "next";

import { LoadingProvider } from "@/components/LoadingProvider";

import "./globals.css";

export const metadata: Metadata = {
  title: "Maantic Employee Status Report",
  description: "Vendor employee sprint status dashboard",
  icons: {
    icon: "/favicon.png"
  }
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <html lang="en">
      <body>
        <LoadingProvider>{children}</LoadingProvider>
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Smart Room Monitor",
  description: "Real-time IoT room occupancy and smart lighting dashboard",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

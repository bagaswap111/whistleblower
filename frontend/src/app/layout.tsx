import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SuaraRakyat - Platform Pelaporan Anonim",
  description: "Laporkan dugaan korupsi dan penyimpangan secara anonim dan aman",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className="dark">
      <body>{children}</body>
    </html>
  );
}

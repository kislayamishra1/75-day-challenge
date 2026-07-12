import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "75 Day Challenge",
  description: "Build consistency together."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}

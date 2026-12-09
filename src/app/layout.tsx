import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "EventVerse AI — Plan. Predict. Perfect.",
  description:
    "Autonomous multi-agent event manager where Mastermind, Workhorse, and Devil's Advocate collaborate to plan, challenge, correct, and stress-test your event.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark h-full antialiased">
      <body className="min-h-full bg-[#080B14] text-[#F8FAFC] flex flex-col selection:bg-purple-500/30 selection:text-purple-100">
        {children}
      </body>
    </html>
  );
}

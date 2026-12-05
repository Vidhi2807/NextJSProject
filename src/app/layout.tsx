import type { Metadata } from "next";
import SidebarLayout from "@/components/SidebarLayout";
import "./globals.css";

export const metadata: Metadata = {
  title: "CampusHub — Equipment & Resource Booking System",
  description:
    "A simple, student-built campus equipment and resource booking management system by Vidhi Mandaliya.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans antialiased bg-slate-50 text-slate-900">
        <SidebarLayout>{children}</SidebarLayout>
      </body>
    </html>
  );
}

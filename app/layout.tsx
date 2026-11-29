import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import { Analytics } from "@vercel/analytics/next";

export const metadata: Metadata = {
    title: "Codertype | Minimalist typing practice for programmers",
    description: "Minimalist typing practice for programmers",
    icons: {
        icon: "/icon.svg",
    }
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en">
            <body className="font-mono antialiased dark min-h-screen flex flex-col">
                <Navbar />
                {children}
                <Analytics />
            </body>
        </html>
    );
}

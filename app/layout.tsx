import type { Metadata } from "next";
import { JetBrains_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer/Footer";
import { SettingsProvider } from "@/lib/settings";
import { TestActivityProvider } from "@/lib/test-activity";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/toast";
import CommandPalette from "@/components/CommandPalette";
import PendingResultSaver from "@/components/TypingArea/Results/PendingResultSaver";
import { MotionProvider } from "@/components/ui/motion";
import { Analytics } from "@vercel/analytics/next";

const jetbrainsMono = JetBrains_Mono({
    subsets: ["latin"],
    variable: "--font-jetbrains-mono",
    display: "swap",
});

export const metadata: Metadata = {
    title: {
        default: "codertype | minimalist typing practice for programmers",
        template: "%s | codertype",
    },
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
        <html lang="en" className={jetbrainsMono.variable}>
            <body className="font-mono antialiased dark min-h-screen flex flex-col">
                <MotionProvider>
                    <SettingsProvider>
                        <TestActivityProvider>
                            <TooltipProvider>
                                <Navbar />
                                {children}
                                <Footer />
                                <Toaster />
                                <CommandPalette />
                                <PendingResultSaver />
                            </TooltipProvider>
                        </TestActivityProvider>
                    </SettingsProvider>
                </MotionProvider>
                <Analytics />
            </body>
        </html>
    );
}

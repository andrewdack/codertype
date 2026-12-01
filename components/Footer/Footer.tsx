"use client";

import Link from "next/link";
import { Envelope, GithubLogo } from "@phosphor-icons/react/dist/ssr";
import ThemeSelector from "./ThemeSelector";
import { useSetting } from "@/lib/settings";
import { useTestRunning } from "@/lib/test-activity";
import { cn } from "@/lib/utils";

export default function Footer() {
    const [theme, setTheme] = useSetting("theme");
    const running = useTestRunning();

    return (
        <footer
            className={cn(
                "w-full transition-opacity duration-300",
                running && "opacity-0 hover:opacity-100 focus-within:opacity-100",
            )}
        >
            <div className="max-w-360 mx-auto px-4 sm:px-6 md:px-8 h-8 sm:h-10 flex items-center justify-between text-xs sm:text-sm">
                <div className="flex items-center gap-3 sm:gap-6 text-muted-foreground">
                    <Link
                        href="mailto:dackcodes@gmail.com"
                        aria-label="contact"
                        className="inline-flex items-center gap-1 leading-none hover:text-foreground transition-colors"
                    >
                        <Envelope weight="thin" className="w-3 h-3 sm:w-4 sm:h-4" />
                        <span className="hidden sm:inline">contact</span>
                    </Link>
                    <Link
                        href="https://github.com/andrewdack/codertype"
                        aria-label="github repository"
                        className="inline-flex items-center gap-1 leading-none hover:text-foreground transition-colors"
                        target="_blank"
                    >
                        <GithubLogo weight="thin" className="w-3 h-3 sm:w-4 sm:h-4" />
                        <span className="hidden sm:inline">github</span>
                    </Link>
                </div>

                <div className="flex items-center gap-3 sm:gap-6 text-muted-foreground">
                    <ThemeSelector selectedThemeName={theme} onSelectTheme={setTheme} />
                </div>
            </div>
        </footer>
    );
}

"use client";

import Link from "next/link";
import { Envelope, GithubLogo, Info, Keyboard, ShieldCheck } from "@phosphor-icons/react/dist/ssr";
import ThemeSelector from "./ThemeSelector";
import { useSetting } from "@/lib/settings";
import { useTestRunning } from "@/lib/test-activity";
import { cn } from "@/lib/utils";

const ICON = "w-3.5 h-3.5 sm:w-4 sm:h-4";
const LINK = "inline-flex items-center gap-1 rounded leading-none transition-colors hover:text-foreground";

const LINKS = [
    { href: "/about", label: "about", icon: Info },
    { href: "/about#keybinds", label: "shortcuts", icon: Keyboard },
    { href: "/about#privacy", label: "privacy", icon: ShieldCheck },
    { href: "mailto:dackcodes@gmail.com", label: "contact", icon: Envelope },
    { href: "https://github.com/andrewdack/codertype", label: "github", icon: GithubLogo, external: true },
];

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
            <div className="max-w-360 mx-auto px-4 sm:px-6 md:px-8 min-h-8 sm:min-h-10 py-2 flex items-center justify-between gap-4 text-xs sm:text-sm">
                <nav aria-label="footer" className="flex flex-wrap items-center gap-x-3 gap-y-1 sm:gap-x-6 text-muted-foreground">
                    {LINKS.map(({ href, label, icon: Icon, external }) => (
                        <Link
                            key={label}
                            href={href}
                            aria-label={label}
                            className={LINK}
                            {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
                        >
                            <Icon weight="thin" className={ICON} />
                            <span className="hidden md:inline">{label}</span>
                        </Link>
                    ))}
                </nav>

                <div className="flex items-center gap-3 sm:gap-6 text-muted-foreground">
                    <ThemeSelector selectedThemeName={theme} onSelectTheme={setTheme} />
                </div>
            </div>
        </footer>
    );
}

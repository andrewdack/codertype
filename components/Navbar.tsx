"use client";

import Link from "next/link";
import { Crown, Info, Keyboard, LogOut, Settings, SquareTerminal, User } from "lucide-react";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { signOutUser } from "@/lib/supabase/auth";
import { useTestRunning } from "@/lib/test-activity";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

const ICON = "size-5 sm:size-6";
const ICON_STROKE = 1.5;
const AUTH_ROUTES = ["/signin", "/createaccount", "/reset-password"];

function isActive(pathname: string, href: string) {
    return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

function NavIcon({ href, label, active, children }: {
    href: string;
    label: string;
    active: boolean;
    children: React.ReactNode;
}) {
    return (
        <Tooltip content={label}>
            <Link
                href={href}
                aria-label={label}
                aria-current={active ? "page" : undefined}
                className={cn(
                    "rounded p-1 transition-colors",
                    active ? "text-vscode-blue" : "text-muted-foreground hover:text-foreground",
                )}
            >
                {children}
            </Link>
        </Tooltip>
    );
}

export default function Navbar() {
    const router = useRouter();
    const pathname = usePathname();
    const running = useTestRunning();
    // null until the session is known, so signed-in users don't see the signed-out icons flash
    const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null);
    const [signingOut, setSigningOut] = useState(false);
    const [signOutError, setSignOutError] = useState(false);

    useEffect(() => {
        supabase.auth.getSession().then(({ data }) => {
            setIsLoggedIn(!!data.session);
        });

        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            setIsLoggedIn(!!session);
        });

        return () => subscription.unsubscribe();
    }, []);

    async function handleSignOut() {
        setSigningOut(true);
        setSignOutError(false);
        try {
            const { error } = await signOutUser();
            if (error) throw error;
            router.push("/signin");
            router.refresh();
        } catch {
            setSignOutError(true);
        } finally {
            setSigningOut(false);
        }
    }

    return (
        <nav
            aria-label="main"
            className={cn(
                "w-full transition-opacity duration-300",
                running && "opacity-0 hover:opacity-100 focus-within:opacity-100",
            )}
        >
            <div className="max-w-360 mx-auto px-4 sm:px-6 md:px-8 h-16 sm:h-20 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 sm:gap-6 min-w-0">
                    <Link href="/" aria-label="codertype home" className="flex items-center gap-2 rounded">
                        <SquareTerminal className="w-8 h-8 sm:w-12 sm:h-12 text-vscode-blue" strokeWidth={1.75} />
                        <span className="hidden min-[400px]:inline font-extrabold text-xl sm:text-3xl text-foreground">
                            codertype
                        </span>
                    </Link>
                    <div className="flex items-center gap-1 sm:gap-3">
                        <NavIcon href="/" label="test" active={isActive(pathname, "/")}>
                            <Keyboard className={ICON} strokeWidth={ICON_STROKE} />
                        </NavIcon>
                        <NavIcon href="/leaderboard" label="leaderboard" active={isActive(pathname, "/leaderboard")}>
                            <Crown className={ICON} strokeWidth={ICON_STROKE} />
                        </NavIcon>
                        <NavIcon href="/about" label="about" active={isActive(pathname, "/about")}>
                            <Info className={ICON} strokeWidth={ICON_STROKE} />
                        </NavIcon>
                        <NavIcon href="/settings" label="settings" active={isActive(pathname, "/settings")}>
                            <Settings className={ICON} strokeWidth={ICON_STROKE} />
                        </NavIcon>
                    </div>
                </div>
                <div className="flex items-center gap-1 sm:gap-3">
                    {isLoggedIn === null ? (
                        <span className="block size-7 sm:size-8" aria-hidden />
                    ) : isLoggedIn ? (
                        <>
                            <NavIcon href="/account" label="account" active={isActive(pathname, "/account")}>
                                <User className={ICON} strokeWidth={ICON_STROKE} />
                            </NavIcon>
                            <Tooltip content={signingOut ? "signing out…" : "sign out"}>
                                <button
                                    type="button"
                                    aria-label="sign out"
                                    onClick={handleSignOut}
                                    disabled={signingOut}
                                    className="rounded p-1 text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
                                >
                                    <LogOut className={ICON} strokeWidth={ICON_STROKE} />
                                </button>
                            </Tooltip>
                        </>
                    ) : (
                        <NavIcon href="/signin" label="sign in" active={AUTH_ROUTES.some((route) => isActive(pathname, route))}>
                            <User className={ICON} strokeWidth={ICON_STROKE} />
                        </NavIcon>
                    )}
                </div>
            </div>
            {signOutError && <p role="alert" className="px-4 text-center text-xs text-destructive">couldn’t sign out. try again.</p>}
        </nav>
    );
}

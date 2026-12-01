"use client";

import Link from "next/link";
import { SquareTerminal } from "lucide-react";
import { useEffect, useState } from "react";
import UserIcon from "./icons/UserIcon";
import LeaderboardRoundedIcon from "./icons/LeaderboardIcon";
import { supabase } from "@/lib/supabase/client";
import { signOutUser } from "@/lib/supabase/auth";
import { useRouter } from "next/navigation";

export default function Navbar() {
    const router = useRouter();
    const [isLoggedIn, setIsLoggedIn] = useState(false);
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
        <nav className="border-border w-full ">
            <div className="max-w-360 mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between">
                {/* Left side */}
                <div className="flex items-center gap-4 sm:gap-8">
                    {/* Logo */}
                    <Link
                        href="/"
                        className="flex items-center gap-2 cursor-pointer"
                    >
                        <SquareTerminal className="w-10 h-8 sm:w-12 sm:h-12 text-vscode-blue" />
                        <span className="font-extrabold text-xl sm:text-3xl text-foreground">
                            codertype
                        </span>
                    </Link>
                </div>
                <div className="flex items-center gap-4 sm:gap-8 ">
                    <Link href="/leaderboard" aria-label="Leaderboard" className="cursor-pointer">
                        <LeaderboardRoundedIcon className="size-6 transition-colors text-muted-foreground hover:text-foreground " />
                    </Link>
                    {isLoggedIn ? (
                        <>
                            <Link href="/account" aria-label="Account">
                                <UserIcon className="size-6 transition-colors text-muted-foreground hover:text-foreground" />
                            </Link>
                            <button type="button" onClick={handleSignOut} disabled={signingOut} className="text-xs text-foreground cursor-pointer hover:text-vscode-blue disabled:opacity-50 whitespace-nowrap">
                                {signingOut ? "signing out…" : "sign out"}
                            </button>
                        </>
                    ) : (
                        <Link href="/signin" aria-label="Sign in" className="cursor-pointer">
                            <UserIcon className="size-6 transition-colors text-muted-foreground hover:text-foreground" />
                        </Link>
                    )}
                </div>
            </div>
            {signOutError && <p role="alert" className="px-4 text-center text-xs text-destructive">Couldn’t sign out. Try again.</p>}
        </nav>
    );
}

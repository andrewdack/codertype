"use client";

import { GithubOriginalIcon, GoogleOriginalIcon } from "@devicon/react";
import { useState } from "react";
import { signInWithGithub, signInWithGoogle } from "@/lib/supabase/auth";

export default function AuthButtons() {
    const [pending, setPending] = useState(false);
    const [error, setError] = useState(false);

    async function signIn(provider: "google" | "github") {
        setPending(true);
        setError(false);
        try {
            const signIn = provider === "google" ? signInWithGoogle : signInWithGithub;
            const { error } = await signIn();
            if (error) throw error;
        } catch {
            setError(true);
        } finally {
            setPending(false);
        }
    }

    const buttonStyle = "flex items-center justify-center gap-3 px-4 py-3 bg-card rounded-lg hover:bg-muted transition-colors text-foreground font-medium cursor-pointer disabled:opacity-50";

    return (
        <div className="flex flex-col gap-3">
            <button type="button" onClick={() => signIn("google")} disabled={pending} className={buttonStyle}>
                <GoogleOriginalIcon className="w-5 h-5" />
                continue with google
            </button>
            <button type="button" onClick={() => signIn("github")} disabled={pending} className={buttonStyle}>
                <GithubOriginalIcon color="white" className="w-5 h-5" />
                continue with github
            </button>
            {error && <p role="alert" className="text-sm text-destructive">Couldn’t start sign-in. Try again.</p>}
        </div>
    );
}

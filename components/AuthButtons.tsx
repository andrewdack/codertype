"use client";

import { GithubOriginalIcon, GoogleOriginalIcon } from "@devicon/react";
import { useState } from "react";
import { signInWithGithub, signInWithGoogle } from "@/lib/supabase/auth";
import { Button } from "@/components/ui/button";
import { safeNextPath } from "@/lib/next-path";

export default function AuthButtons() {
    const [pending, setPending] = useState(false);
    const [error, setError] = useState(false);

    async function signIn(provider: "google" | "github") {
        setPending(true);
        setError(false);
        try {
            const signIn = provider === "google" ? signInWithGoogle : signInWithGithub;
            const next = new URLSearchParams(window.location.search).get("next");
            const { error } = await signIn(next ? safeNextPath(next) : undefined);
            if (error) throw error;
        } catch {
            setError(true);
        } finally {
            setPending(false);
        }
    }

    return (
        <div className="flex flex-col gap-3">
            <Button variant="secondary" onClick={() => signIn("google")} disabled={pending}>
                <GoogleOriginalIcon className="w-5 h-5" />
                continue with google
            </Button>
            <Button variant="secondary" onClick={() => signIn("github")} disabled={pending}>
                <GithubOriginalIcon color="white" className="w-5 h-5" />
                continue with github
            </Button>
            {error && <p role="alert" className="text-sm text-destructive">couldn’t start sign-in. try again.</p>}
        </div>
    );
}

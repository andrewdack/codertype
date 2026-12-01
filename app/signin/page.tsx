"use client";

import { type FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { signInWithEmail } from "@/lib/supabase/auth";
import AuthButtons from "@/components/AuthButtons";
import AuthCallbackError from "@/components/AuthCallbackError";
import { PageHeader, PageShell } from "@/components/ui/page-shell";
import { TextField } from "@/components/ui/text-field";
import { Button } from "@/components/ui/button";
import { Divider } from "@/components/ui/divider";
import { TextLink } from "@/components/ui/text-link";
import { safeNextPath } from "@/lib/next-path";

export default function SigninPage() {
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    async function handleSubmit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setError(null);

        if (!email || !password) {
            setError("please fill in all fields");
            return;
        }

        setLoading(true);
        try {
            const { error } = await signInWithEmail({ email: email.trim(), password });
            if (error) {
                setError(error.message);
                return;
            }
            router.replace(safeNextPath(new URLSearchParams(window.location.search).get("next")));
        } catch {
            setError("couldn’t sign in. try again.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <PageShell width="narrow" center>
            <PageHeader title="sign in" subtitle="track your progress and compete on leaderboards" />

            <AuthCallbackError message="couldn’t finish sign-in. try again, or request a new email link." />
            <AuthButtons />

            <Divider label="or" />

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <TextField
                    id="signin-email"
                    label="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                />
                <TextField
                    id="signin-password"
                    label="password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                />
                <TextLink href="/reset-password" className="self-end text-sm">forgot your password?</TextLink>
                {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
                <Button type="submit" disabled={loading} className="mt-1">
                    {loading ? "signing in…" : "sign in"}
                </Button>
            </form>

            <p className="text-center text-sm text-muted-foreground">
                don’t have an account?{" "}
                <TextLink href="/createaccount" subtle>create one</TextLink>
            </p>
        </PageShell>
    );
}

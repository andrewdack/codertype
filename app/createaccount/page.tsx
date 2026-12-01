"use client";

import { type FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import AuthButtons from "@/components/AuthButtons";
import { signUpWithEmail } from "@/lib/supabase/auth";
import { PageHeader, PageShell } from "@/components/ui/page-shell";
import { TextField } from "@/components/ui/text-field";
import { Button } from "@/components/ui/button";
import { Divider } from "@/components/ui/divider";
import { TextLink } from "@/components/ui/text-link";

export default function CreateAccountPage() {
    const router = useRouter();
    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [awaitingConfirmation, setAwaitingConfirmation] = useState(false);

    async function handleSubmit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setError(null);

        if (!username.trim() || !email.trim() || !password) {
            setError("please fill in all fields");
            return;
        }
        if (password.length < 8) {
            setError("password must be at least 8 characters");
            return;
        }

        setLoading(true);
        try {
            const { data, error } = await signUpWithEmail({ email: email.trim(), password, username: username.trim() });
            if (error) {
                setError(error.message);
            } else if (data.session) {
                router.replace("/account");
            } else {
                setAwaitingConfirmation(true);
            }
        } catch {
            setError("couldn’t create your account. try again.");
        } finally {
            setLoading(false);
        }
    }

    if (awaitingConfirmation) {
        return (
            <PageShell width="narrow" center className="gap-4">
                <PageHeader title="check your email" />
                <p role="status" className="text-sm text-foreground">open the confirmation link for {email.trim()} in this browser to finish creating your account.</p>
                <TextLink href="/signin" className="self-start text-sm">back to sign in</TextLink>
            </PageShell>
        );
    }

    return (
        <PageShell width="narrow" center>
            <PageHeader title="create account" subtitle="start tracking your progress and compete on leaderboards" />

            <AuthButtons />

            <Divider label="or" />

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <TextField
                    id="signup-username"
                    label="username"
                    name="username"
                    type="text"
                    required
                    placeholder="codertype_user"
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                />
                <TextField
                    id="signup-email"
                    label="email"
                    name="email"
                    type="email"
                    required
                    placeholder="you@example.com"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                />
                <TextField
                    id="signup-password"
                    label="password"
                    name="password"
                    type="password"
                    required
                    minLength={8}
                    placeholder="••••••••"
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                />
                {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
                <Button type="submit" disabled={loading} className="mt-1">
                    {loading ? "creating account…" : "create account"}
                </Button>
            </form>

            <p className="text-center text-sm text-muted-foreground">
                already have an account?{" "}
                <TextLink href="/signin" subtle>sign in</TextLink>
            </p>
        </PageShell>
    );
}

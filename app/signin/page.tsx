"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { signInWithEmail } from "@/lib/supabase/auth";
import AuthButtons from "@/components/AuthButtons";
import AuthCallbackError from "@/components/AuthCallbackError";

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
            router.replace("/account");
        } catch {
            setError("Couldn’t sign in. Try again.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <main className="flex-1 w-full px-4 py-8 flex items-center justify-center">
            <div className="w-full max-w-sm flex flex-col gap-8">

                <div className="flex flex-col gap-1">
                    <h1 className="text-3xl font-bold text-vscode-blue">sign in</h1>
                    <p className="text-muted-foreground text-sm">
                        track your progress and compete on leaderboards
                    </p>
                </div>

                <AuthCallbackError message="Couldn’t finish sign-in. Try again, or request a new email link." />
                <AuthButtons />

                {/* divider */}
                <div className="flex items-center gap-4">
                    <div className="flex-1 h-1 bg-border rounded" />
                    <span className="text-md text-foreground">or</span>
                    <div className="flex-1 h-1 bg-border rounded" />
                </div>

                {/* form */}
                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                    <div className="flex flex-col gap-1.5">
                        <label htmlFor="signin-email" className="text-xs text-foreground">email</label>
                        <input
                            id="signin-email"
                            name="email"
                            type="email"
                            autoComplete="email"
                            required
                            placeholder="you@example.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="bg-card rounded-lg px-4 py-3 text-foreground placeholder:text-muted-foreground focus-visible:outline-vscode-blue text-sm"
                        />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <label htmlFor="signin-password" className="text-xs text-foreground">password</label>
                        <input
                            id="signin-password"
                            name="password"
                            type="password"
                            autoComplete="current-password"
                            required
                            placeholder="••••••••"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="bg-card rounded-lg px-4 py-3 text-foreground placeholder:text-muted-foreground focus-visible:outline-vscode-blue text-sm"
                        />
                    </div>
                    <Link href="/reset-password" className="self-end text-sm text-foreground underline hover:text-vscode-blue">forgot your password?</Link>
                    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
                    <button
                        type="submit"
                        disabled={loading}
                        className="mt-1 px-4 py-3 bg-primary rounded-lg hover:bg-primary/90 transition-colors text-primary-foreground font-semibold disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                    >
                        {loading ? "signing in..." : "sign in"}
                    </button>
                </form>

                <p className="text-center text-sm text-muted-foreground">
                    don&apos;t have an account?{" "}
                    <Link href="/createaccount" className="text-foreground hover:text-vscode-blue transition-colors">
                        create one
                    </Link>
                </p>
            </div>
        </main>
    );
}

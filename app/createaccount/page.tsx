"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import AuthButtons from "@/components/AuthButtons";
import { signUpWithEmail } from "@/lib/supabase/auth";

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
            setError("Couldn’t create your account. Try again.");
        } finally {
            setLoading(false);
        }
    }

    if (awaitingConfirmation) {
        return (
            <main className="flex-1 w-full px-4 py-8 flex items-center justify-center">
                <div className="w-full max-w-sm flex flex-col gap-4">
                    <h1 className="text-3xl font-bold text-vscode-blue">check your email</h1>
                    <p role="status" className="text-sm text-foreground">Open the confirmation link for {email.trim()} in this browser to finish creating your account.</p>
                    <Link href="/signin" className="self-start text-sm text-foreground underline hover:text-vscode-blue">back to sign in</Link>
                </div>
            </main>
        );
    }

    return (
        <main className="flex-1 w-full px-4 py-8 flex items-center justify-center">
            <div className="w-full max-w-sm flex flex-col gap-8">

                <div className="flex flex-col gap-1">
                    <h1 className="text-3xl font-bold text-vscode-blue">create account</h1>
                    <p className="text-muted-foreground text-sm">
                        start tracking your progress and compete on leaderboards
                    </p>
                </div>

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
                        <label htmlFor="signup-username" className="text-xs text-foreground">username</label>
                        <input
                            id="signup-username"
                            name="username"
                            type="text"
                            required
                            placeholder="codertype_user"
                            autoComplete="username"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            className="bg-card rounded-lg px-4 py-3 text-foreground placeholder:text-muted-foreground focus-visible:outline-vscode-blue text-sm"
                        />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <label htmlFor="signup-email" className="text-xs text-foreground">email</label>
                        <input
                            id="signup-email"
                            name="email"
                            type="email"
                            required
                            placeholder="you@example.com"
                            autoComplete="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="bg-card rounded-lg px-4 py-3 text-foreground placeholder:text-muted-foreground focus-visible:outline-vscode-blue text-sm"
                        />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <label htmlFor="signup-password" className="text-xs text-foreground">password</label>
                        <input
                            id="signup-password"
                            name="password"
                            type="password"
                            required
                            minLength={8}
                            placeholder="••••••••"
                            autoComplete="new-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="bg-card rounded-lg px-4 py-3 text-foreground placeholder:text-muted-foreground focus-visible:outline-vscode-blue text-sm"
                        />
                    </div>
                    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
                    <button
                        type="submit"
                        disabled={loading}
                        className="mt-1 px-4 py-3 bg-primary rounded-lg hover:bg-primary/90 transition-colors text-primary-foreground font-semibold disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                    >
                        {loading ? "creating account..." : "create account"}
                    </button>
                </form>

                <p className="text-center text-sm text-muted-foreground">
                    already have an account?{" "}
                    <Link href="/signin" className="text-foreground hover:text-vscode-blue transition-colors">
                        sign in
                    </Link>
                </p>
            </div>
        </main>
    );
}

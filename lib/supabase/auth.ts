import { supabase } from "./client";

function callbackUrl(next?: string) {
    const callback = new URL("/auth/callback", window.location.origin);
    if (next) callback.searchParams.set("next", next);
    return callback.href;
}

// github sign in
export async function signInWithGithub(next?: string) {
    return supabase.auth.signInWithOAuth({
        provider: "github",
        options: { redirectTo: callbackUrl(next) },
    });
}

// google sign in
export async function signInWithGoogle(next?: string) {
    return supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: callbackUrl(next) },
    });
}

// manual sign in
export async function signInWithEmail({
    email,
    password,
}: {
    email: string;
    password: string;
}) {
    return supabase.auth.signInWithPassword({ email, password });
}

// manual sign up, add username as well
export async function signUpWithEmail({
    email,
    password,
    username,
}: {
    email: string;
    password: string;
    username: string;
}) {
    return supabase.auth.signUp({
        email,
        password,
        options: {
            data: { username },
            emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
    });
}

export async function requestPasswordReset(email: string) {
    const callback = new URL("/auth/callback", window.location.origin);
    callback.searchParams.set("next", "/reset-password/update");
    return supabase.auth.resetPasswordForEmail(email, { redirectTo: callback.href });
}

// sign out
export async function signOutUser() {
    return supabase.auth.signOut({ scope: "local" });
}

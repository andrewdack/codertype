import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
    const { searchParams, origin: urlOrigin } = new URL(request.url);
    const code = searchParams.get("code");
    const next = searchParams.get("next") ?? "/account";

    // vercel dev proxies the public port to an internal ephemeral port, and
    // request.url reflects that internal port rather than what the browser
    // is actually on. x-forwarded-host/proto survive the proxy correctly.
    const forwardedHost = request.headers.get("x-forwarded-host");
    const forwardedProto = request.headers.get("x-forwarded-proto") ?? "http";
    const origin = forwardedHost ? `${forwardedProto}://${forwardedHost}` : urlOrigin;

    if (code) {
        const supabase = await createClient();
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (!error) {
            return NextResponse.redirect(`${origin}${next}`);
        }
    }

    return NextResponse.redirect(`${origin}/signin?error=auth_error`);
}

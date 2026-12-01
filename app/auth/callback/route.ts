import { createClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/next-path";

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get("code");
    const next = safeNextPath(searchParams.get("next"));
    const isRecovery = next === "/reset-password/update";

    if (code) {
        const supabase = await createClient();
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (!error) {
            // A relative location keeps the browser on its public origin behind a proxy.
            return new Response(null, { status: 303, headers: { Location: next } });
        }
    }

    const failure = isRecovery ? "/reset-password" : "/signin";
    return new Response(null, { status: 303, headers: { Location: `${failure}?error=auth_error` } });
}

"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase/client";
import { clearPendingResult, readPendingResult } from "@/lib/results";
import { toast } from "@/components/ui/toast";
import { postResult } from "./useSaveResult";

/** Saves a guest's last result once they sign in. Mounted in app/layout.tsx. */
export default function PendingResultSaver() {
    const router = useRouter();

    useEffect(() => {
        let busy = false;
        async function flush(session: Session | null) {
            if (!session || busy) return;
            const pending = readPendingResult(sessionStorage, Date.now());
            if (!pending) return;
            busy = true;
            try {
                const response = await postResult(pending, session.access_token);
                if (response.ok) {
                    clearPendingResult(sessionStorage);
                    toast.success("saved your last result");
                    router.refresh();
                } else if (response.status === 422) {
                    clearPendingResult(sessionStorage);
                }
            } catch {
                // keep it for the next sign-in event
            } finally {
                busy = false;
            }
        }

        void supabase.auth.getSession().then(({ data }) => flush(data.session));
        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
            // supabase-js advises against awaiting other calls inside this callback
            if (event === "SIGNED_IN") window.setTimeout(() => void flush(session), 0);
        });
        return () => subscription.unsubscribe();
    }, [router]);

    return null;
}

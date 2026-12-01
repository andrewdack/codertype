import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AccountView } from "@/components/account/AccountView";

export const metadata: Metadata = { title: "account" };

export default async function Account() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        redirect("/signin?next=/account");
    }

    return <AccountView userId={user.id} email={user.email ?? null} createdAt={user.created_at} />;
}

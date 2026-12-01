import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/queries";
import UpdatePasswordForm from "./UpdatePasswordForm";
import { PageHeader, PageShell } from "@/components/ui/page-shell";

export default async function UpdatePasswordPage() {
    const user = await getUser();
    if (!user) redirect("/reset-password?error=auth_error");

    return (
        <PageShell width="narrow" center className="gap-5">
            <PageHeader title="choose a new password" />
            <UpdatePasswordForm />
        </PageShell>
    );
}

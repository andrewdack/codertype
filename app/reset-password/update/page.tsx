import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/queries";
import UpdatePasswordForm from "./UpdatePasswordForm";

export default async function UpdatePasswordPage() {
    const user = await getUser();
    if (!user) redirect("/reset-password?error=auth_error");

    return (
        <main className="flex flex-1 w-full items-center justify-center px-4 py-8">
            <div className="flex w-full max-w-sm flex-col gap-5">
                <h1 className="text-3xl font-bold text-vscode-blue">choose a new password</h1>
                <UpdatePasswordForm />
            </div>
        </main>
    );
}

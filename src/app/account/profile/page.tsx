import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { getProfile } from "@/lib/profiles";
import { BG, TEXT, SUB } from "@/components/v2/theme";
import AccountNav from "../AccountNav";
import ProfileForm from "./ProfileForm";

export const metadata: Metadata = {
  title: "My Account — MATNESS",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/account/login");

  const profile = await getProfile(user.id);

  return (
    <main className="min-h-[100svh] px-4 pb-24 pt-8 sm:px-8" style={{ background: BG, color: TEXT }}>
      <div className="mx-auto w-full max-w-lg">
        <AccountNav active="profile" />
        <h1 className="mt-6 text-2xl">Account details</h1>
        <p className="mt-1 text-sm" style={{ color: SUB }}>{user.email}</p>
        <ProfileForm
          initial={{
            name: profile?.name ?? "",
            phone: profile?.phone ?? "",
            shipping_address: profile?.shipping_address ?? {},
          }}
        />
      </div>
    </main>
  );
}

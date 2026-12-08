import type { Metadata } from "next";
import AdminDashboard from "@/components/admin/AdminDashboard";
import AdminLogin from "@/components/admin/AdminLogin";
import Snowfall from "@/components/Snowfall";
import { getAdminState } from "@/lib/data";
import { isAdmin } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Espace organisateur · Secret Santa NDRC" };

export default async function AdminPage() {
  const authed = await isAdmin();
  const state = authed ? await getAdminState() : null;
  return (
    <>
      <Snowfall />
      <main className="relative z-10 mx-auto min-h-dvh max-w-5xl px-4 py-10 sm:px-8 sm:py-14">
        {state ? <AdminDashboard initial={state} /> : <AdminLogin />}
      </main>
    </>
  );
}

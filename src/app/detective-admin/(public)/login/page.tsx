import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/components/admin/admin-login-form";
import { getAdminSession } from "@/lib/admin-session";

export const metadata: Metadata = {
  title: "Admin sign in",
  alternates: { canonical: "/detective-admin/login" },
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ expired?: string }>;
}) {
  const [params, session] = await Promise.all([
    searchParams,
    getAdminSession(),
  ]);
  if (session.kind === "authenticated") redirect("/detective-admin");
  if (session.kind === "unavailable") {
    return (
      <main className="mx-auto min-h-screen max-w-2xl px-6 py-24">
        <h1 className="text-2xl font-semibold">Sign in is temporarily unavailable</h1>
        <p role="alert" className="mt-3 text-muted-foreground">
          {session.message}
        </p>
      </main>
    );
  }

  return (
    <AdminLoginForm
      sessionExpired={params.expired === "1" || session.expired}
    />
  );
}

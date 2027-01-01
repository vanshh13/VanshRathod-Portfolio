import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminAuthProvider } from "@/components/admin/admin-auth-provider";
import { AdminShell } from "@/components/admin/admin-shell";
import { getAdminSession } from "@/lib/admin-session";

export const metadata: Metadata = {
  title: "Portfolio admin",
  alternates: { canonical: "/detective-admin" },
  robots: { index: false, follow: false },
};

export default async function ProtectedAdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await getAdminSession();

  if (session.kind === "unauthenticated") {
    redirect(
      session.expired
        ? "/detective-admin/login?expired=1"
        : "/detective-admin/login",
    );
  }

  if (session.kind === "unavailable") {
    return (
      <main className="mx-auto min-h-screen max-w-2xl px-6 py-24">
        <h1 className="text-2xl font-semibold">Admin is temporarily unavailable</h1>
        <p role="alert" className="mt-3 text-muted-foreground">
          {session.message}
        </p>
      </main>
    );
  }

  return (
    <AdminAuthProvider initialUser={session.user}>
      <AdminShell>{children}</AdminShell>
    </AdminAuthProvider>
  );
}

"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { adminRequest } from "@/lib/admin-api";
import { Button } from "@/components/ui/button";
import { TextInput } from "@/components/form-fields";

interface LoginResponse {
  user: { id: string; email: string; name: string };
  csrfToken: string;
}

export function AdminLoginForm({
  sessionExpired,
}: {
  sessionExpired: boolean;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      await adminRequest<LoginResponse>("auth/login", {
        method: "POST",
        body: { email, password },
      });
      router.replace("/detective-admin");
      router.refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to sign in.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <section className="w-full max-w-md rounded-3xl border border-border/70 bg-card/70 p-6 shadow-xl sm:p-8">
        <p className="text-sm font-medium text-primary">Private area</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">
          Admin sign in
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Sign in with an existing administrator account. Public registration is disabled.
        </p>
        {sessionExpired ? (
          <p role="status" className="mt-5 rounded-xl bg-muted p-3 text-sm">
            Your session expired. Sign in again to continue.
          </p>
        ) : null}
        {errorMessage ? (
          <p role="alert" className="mt-5 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm">
            {errorMessage}
          </p>
        ) : null}
        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <TextInput
            label="Email"
            name="email"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <TextInput
            label="Password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            trailingAction={
              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                onClick={() => setShowPassword((visible) => !visible)}
                className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand"
              >
                {showPassword ? (
                  <EyeOff aria-hidden="true" size={18} />
                ) : (
                  <Eye aria-hidden="true" size={18} />
                )}
              </button>
            }
          />
          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? "Signing in…" : "Sign in"}
          </Button>
        </form>
      </section>
    </main>
  );
}

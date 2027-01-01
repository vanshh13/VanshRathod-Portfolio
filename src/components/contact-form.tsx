"use client";

import { useRef, useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { z } from "zod";
import { FormStatus, TextArea, TextInput } from "@/components/form-fields";
import { Button } from "@/components/ui/button";

const contactSchema = z.object({
  senderName: z.string().trim().min(1, "Enter your name.").max(150),
  senderEmail: z.string().trim().email("Enter a valid email address.").max(255),
  subject: z.string().trim().max(200),
  message: z.string().trim().min(1, "Enter a message.").max(10000),
  consent: z.literal(true, {
    error: "Consent is required before sending your message.",
  }),
  website: z.string().max(0),
});

type ContactPayload = Omit<z.infer<typeof contactSchema>, "subject"> & {
  subject: string | null;
  sourcePage: string;
};

async function submitContact(payload: ContactPayload): Promise<void> {
  const response = await fetch("/api/public-content/contact", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  const body = (await response.json().catch(() => null)) as
    | { success: true }
    | { success: false; message?: string }
    | null;

  if (!response.ok || !body?.success) {
    throw new Error(
      body && "message" in body && body.message
        ? body.message
        : "Your message could not be sent. Please try again.",
    );
  }
}

export function ContactForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const mutation = useMutation({ mutationFn: submitContact });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const result = contactSchema.safeParse({
      senderName: formData.get("senderName"),
      senderEmail: formData.get("senderEmail"),
      subject: formData.get("subject") ?? "",
      message: formData.get("message"),
      consent: formData.get("consent") === "on",
      website: formData.get("website") ?? "",
    });

    if (!result.success) {
      const errors = result.error.flatten().fieldErrors;
      setFieldErrors(
        Object.fromEntries(
          Object.entries(errors).flatMap(([key, messages]) =>
            messages?.[0] ? [[key, messages[0]]] : [],
          ),
        ),
      );
      return;
    }

    setFieldErrors({});
    mutation.mutate(
      {
        ...result.data,
        subject: result.data.subject || null,
        sourcePage: window.location.pathname,
      },
      {
        onSuccess: () => formRef.current?.reset(),
      },
    );
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      className="relative rounded-3xl border border-border bg-card/60 p-6 sm:p-8"
    >
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">
          Send a message
        </p>
        <h3 className="mt-2 font-heading text-2xl font-semibold tracking-tight">
          Get in touch
        </h3>
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-[10000px] size-px overflow-hidden"
      >
        <label htmlFor="contact-website">Website</label>
        <input
          id="contact-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <TextInput
          id="contact-name"
          name="senderName"
          label="Name"
          autoComplete="name"
          required
          maxLength={150}
          error={fieldErrors.senderName}
        />
        <TextInput
          id="contact-email"
          name="senderEmail"
          label="Email"
          type="email"
          autoComplete="email"
          required
          maxLength={255}
          error={fieldErrors.senderEmail}
        />
        <div className="sm:col-span-2">
          <TextInput
            id="contact-subject"
            name="subject"
            label="Subject"
            maxLength={200}
            error={fieldErrors.subject}
          />
        </div>
        <div className="sm:col-span-2">
          <TextArea
            id="contact-message"
            name="message"
            label="Message"
            required
            maxLength={10000}
            error={fieldErrors.message}
          />
        </div>
      </div>

      <label className="mt-5 flex items-start gap-3 text-sm leading-6 text-muted-foreground">
        <input
          type="checkbox"
          name="consent"
          required
          aria-invalid={fieldErrors.consent ? true : undefined}
          aria-describedby={
            fieldErrors.consent ? "contact-consent-error" : undefined
          }
          className="mt-1 size-4 shrink-0 accent-brand"
        />
        <span>
          I agree to have my name, email, and message stored so I can receive a
          response.
        </span>
      </label>
      {fieldErrors.consent ? (
        <p
          id="contact-consent-error"
          className="mt-2 text-sm text-destructive"
        >
          {fieldErrors.consent}
        </p>
      ) : null}

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? "Sending…" : "Send message"}
        </Button>
        {mutation.isSuccess ? (
          <FormStatus message="Your message was sent. Thank you for reaching out." />
        ) : null}
        {mutation.isError ? (
          <FormStatus message={mutation.error.message} variant="error" />
        ) : null}
      </div>
    </form>
  );
}

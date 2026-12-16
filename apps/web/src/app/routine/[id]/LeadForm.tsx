"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import type { LeadChannel } from "@routinefit/core";
import { fill, getCopy } from "@/i18n";
import { saveLead, type LeadState } from "@/server/actions";

function Submit() {
  const { pending } = useFormStatus();
  const l = getCopy().leads;
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex min-h-11 items-center justify-center rounded-md bg-brand-dark px-4 font-semibold text-white disabled:opacity-60"
    >
      {pending ? l.submitting : l.submit}
    </button>
  );
}

export function LeadForm({ routineId }: { routineId: string }) {
  const copy = getCopy();
  const l = copy.leads;
  const [state, action] = useActionState<LeadState, FormData>(saveLead, { status: "idle" });
  const [channel, setChannel] = useState<LeadChannel>("email");
  // Controlled, so a validation error doesn't wipe what the person typed (React resets form fields
  // after an action).
  const [contact, setContact] = useState("");
  const [consent, setConsent] = useState(false);

  if (state.status === "saved") {
    return (
      <section className="rounded-lg bg-white p-4" aria-labelledby="lead-heading">
        <h2 id="lead-heading" className="text-lg font-semibold">
          {l.heading}
        </h2>
        <p role="status" className="mt-2">
          {l.saved}
        </p>
      </section>
    );
  }

  const error =
    state.status === "error"
      ? state.error === "invalid"
        ? l.errors.server
        : l.errors[state.error]
      : null;
  const errorId = "lead-error";

  return (
    <section className="rounded-lg bg-white p-4" aria-labelledby="lead-heading">
      <h2 id="lead-heading" className="text-lg font-semibold">
        {l.heading}
      </h2>
      <p className="mt-1 text-muted">{l.intro}</p>
      <form action={action} noValidate className="mt-3 flex flex-col gap-3">
        <input type="hidden" name="routineId" value={routineId} />
        <fieldset className="flex flex-wrap gap-2">
          <legend className="mb-1 font-medium">{l.channel}</legend>
          {(["email", "whatsapp"] as const).map((c) => (
            <label
              key={c}
              className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-black/15 px-3 has-[:checked]:border-brand-dark has-[:checked]:bg-brand/10"
            >
              <input
                type="radio"
                name="channel"
                value={c}
                checked={channel === c}
                onChange={() => setChannel(c)}
                className="size-5"
              />
              {l[c]}
            </label>
          ))}
        </fieldset>
        <div className="flex flex-col gap-1">
          <label htmlFor="lead-contact" className="font-medium">
            {channel === "email" ? l.emailLabel : l.whatsappLabel}
          </label>
          <input
            id="lead-contact"
            name="contact"
            type={channel === "email" ? "email" : "tel"}
            inputMode={channel === "email" ? "email" : "tel"}
            autoComplete={channel === "email" ? "email" : "tel"}
            required
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            aria-describedby={error ? errorId : undefined}
            className="min-h-11 rounded-md border border-black/30 bg-white px-3"
          />
        </div>
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            name="consent"
            value="yes"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-1 size-5 shrink-0"
          />
          <span>
            {fill(l.consent, { channel: l.channelWord[channel] })}{" "}
            <Link href="/privacy" target="_blank" className="text-brand-dark underline">
              {l.privacyLink}
            </Link>
          </span>
        </label>
        {error && (
          <p id={errorId} role="alert" className="font-medium text-red-800">
            {error}
          </p>
        )}
        <div>
          <Submit />
        </div>
      </form>
    </section>
  );
}

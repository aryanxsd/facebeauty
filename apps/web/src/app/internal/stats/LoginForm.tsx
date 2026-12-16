"use client";

import { useActionState } from "react";
import { getCopy } from "@/i18n";
import { statsLogin, type LoginState } from "./actions";

export function LoginForm() {
  const s = getCopy().stats;
  const [state, action] = useActionState<LoginState, FormData>(statsLogin, { error: null });
  return (
    <form action={action} className="flex max-w-sm flex-col gap-3">
      <h2 className="text-xl font-semibold">{s.loginHeading}</h2>
      <label htmlFor="stats-password" className="font-medium">
        {s.password}
      </label>
      <input
        id="stats-password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        className="min-h-11 rounded-md border border-black/30 bg-white px-3"
      />
      {state.error && (
        <p role="alert" className="font-medium text-red-800">
          {state.error === "rate" ? s.tooMany : s.wrongPassword}
        </p>
      )}
      <button
        type="submit"
        className="inline-flex min-h-11 items-center justify-center rounded-md bg-brand-dark px-4 font-semibold text-white"
      >
        {s.login}
      </button>
    </form>
  );
}

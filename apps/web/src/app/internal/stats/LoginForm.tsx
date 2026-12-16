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
        className="min-h-12 rounded-2xl border-2 border-ink bg-white px-4 text-lg"
      />
      {state.error && (
        <p role="alert" className="font-medium text-red-800">
          {state.error === "rate" ? s.tooMany : s.wrongPassword}
        </p>
      )}
      <button type="submit" className="btn-primary">
        {s.login}
      </button>
    </form>
  );
}

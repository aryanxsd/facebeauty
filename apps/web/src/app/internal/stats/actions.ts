"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { getServerEnv } from "@/env";
import { clientIp, limits } from "@/server/rate-limit";
import {
  STATS_COOKIE,
  STATS_SESSION_MS,
  makeStatsToken,
  passwordMatches,
} from "@/server/stats-auth";

export interface LoginState {
  error: "wrong" | "rate" | null;
}

export async function statsLogin(_prev: LoginState, fd: FormData): Promise<LoginState> {
  if (!limits.statsLogin.hit(clientIp(await headers())).ok) return { error: "rate" };
  const given = String(fd.get("password") ?? "");
  const { STATS_PASSWORD } = getServerEnv();
  if (!passwordMatches(given, STATS_PASSWORD)) return { error: "wrong" };
  (await cookies()).set(STATS_COOKIE, makeStatsToken(STATS_PASSWORD, Date.now()), {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/internal",
    maxAge: STATS_SESSION_MS / 1000,
  });
  redirect("/internal/stats");
}

export async function statsLogout(): Promise<void> {
  (await cookies()).delete({ name: STATS_COOKIE, path: "/internal" });
  redirect("/internal/stats");
}

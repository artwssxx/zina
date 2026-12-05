"use client";

import { LogIn, UserPlus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { getSupabase, supabaseConfigured } from "@/lib/supabase";
import { useZina } from "@/lib/store";

/** Email + password account (Supabase Auth). Progress from this browser is merged into the account on sign-in. */
export function AuthForm({ mode, name, onDone }: { mode: "signup" | "login"; name?: string; onDone?: () => void }) {
  const t = useTranslations("auth");
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  if (!supabaseConfigured()) return null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    try {
      const sb = getSupabase()!;
      if (mode === "signup") {
        const r = await fetch("/api/auth/signup", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ email, password, name: name ?? useZina.getState().profile.name }),
        });
        const j = (await r.json().catch(() => ({}))) as { error?: string };
        if (!r.ok) {
          setErr(j.error ?? "server_error");
          return;
        }
      }
      const { error } = await sb.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
      if (error) {
        setErr(/invalid/i.test(error.message) ? "invalid" : "server_error");
        return;
      }
      const p = useZina.getState().profile;
      useZina.getState().setProfile({ onboarded: true, name: p.name || name || email.split("@")[0] });
      onDone?.();
      router.push("/app");
    } catch {
      setErr("network");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div>
        <Label htmlFor={`${mode}-email`}>{t("account.email")}</Label>
        <Input id={`${mode}-email`} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </div>
      <div>
        <Label htmlFor={`${mode}-password`}>{t("account.password")}</Label>
        <Input
          id={`${mode}-password`}
          type="password"
          autoComplete={mode === "signup" ? "new-password" : "current-password"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={8}
        />
        {mode === "signup" && <p className="mt-1.5 text-sm text-fg-faint">{t("account.passwordHint")}</p>}
      </div>
      {err && (
        <p role="alert" className="rounded-xl bg-error-soft px-3.5 py-2.5 text-sm text-fg">
          {t(`account.errors.${["invalid", "exists", "weak_password", "bad_email", "network", "not_configured"].includes(err) ? err : "generic"}`)}
        </p>
      )}
      <Button type="submit" size="lg" className="w-full" loading={busy} disabled={!email || password.length < (mode === "signup" ? 8 : 1)}>
        {mode === "signup" ? <UserPlus /> : <LogIn />} {mode === "signup" ? t("account.signupSubmit") : t("account.loginSubmit")}
      </Button>
      <p className="text-xs text-fg-faint">{t("account.mergeNote")}</p>
    </form>
  );
}

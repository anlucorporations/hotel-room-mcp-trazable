"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import QRCode from "qrcode";
import { PublicShell } from "@/components/layout/PublicShell";

/**
 * Ayuda · QR del TOTP (RF-46, CU-46): página pública de la sección Ayuda donde un operador con
 * sesión activa genera el QR de su segundo factor para escanearlo con su app autenticadora.
 *
 * ¿Por qué aquí y no solo en el panel (`AdminSecurity`)? El responsable pidió un acceso directo
 * desde la Ayuda: tras iniciar sesión en `/sistema`, el operador entra a esta página y escanea el
 * QR sin navegar el back-office.
 *
 * ⚠️ El botón **rota** el segundo factor (`POST /api/auth/mfa/setup`): genera una semilla NUEVA y
 * 8 códigos de rescate nuevos, y deja sin validez la semilla anterior. Es el mismo endpoint que
 * usa el panel, de modo que la semilla queda persistida cifrada y el QR siempre verificable.
 */

const FIELD_BOX = "rounded-brand border border-line bg-shell p-5 shadow-sm";

interface MfaSetup {
  readonly uri: string;
  readonly secret: string;
  readonly recoveryCodes: readonly string[];
}

export function TotpQrPage() {
  const t = useTranslations("totpQr");
  const tCommon = useTranslations("common");

  const [username, setUsername] = useState<string | null | "loading">("loading");
  const [mfa, setMfa] = useState<(MfaSetup & { qr: string }) | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/auth/session", { headers: { accept: "application/json" } })
      .then((res) => res.json().catch(() => ({})))
      .then((data: { authenticated?: boolean; username?: string | null }) => {
        if (!cancelled) setUsername(data.authenticated ? data.username ?? null : null);
      })
      .catch(() => {
        if (!cancelled) setUsername(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const generate = useCallback(async (): Promise<void> => {
    setBusy(true);
    setError(null);
    setCopied(false);
    try {
      const res = await fetch("/api/auth/mfa/setup", { method: "POST" });
      const data: (MfaSetup & { message?: string }) | { message: string } = await res.json();
      if (!res.ok || !("uri" in data)) {
        throw new Error(("message" in data && data.message) || t("error"));
      }
      const qr = await QRCode.toDataURL(data.uri, { width: 256, margin: 2, errorCorrectionLevel: "M" });
      setMfa({ uri: data.uri, secret: data.secret, recoveryCodes: data.recoveryCodes, qr });
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : t("error"));
    } finally {
      setBusy(false);
    }
  }, [t]);

  const copy = useCallback(async (): Promise<void> => {
    if (!mfa) return;
    try {
      await navigator.clipboard.writeText([`${t("secretLabel")}: ${mfa.secret}`, `${t("uriLabel")}: ${mfa.uri}`, `${t("recoveryLabel")}: ${mfa.recoveryCodes.join(" ")}`].join("\n"));
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }, [mfa, t]);

  const ACTION =
    "min-h-touch rounded-pill bg-azure px-5 font-semibold text-shell transition-colors hover:bg-azure-deep disabled:opacity-60";

  return (
    <PublicShell>
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-5 py-10">
        <header>
          <h1 className="font-display text-h2 font-semibold tracking-tight">{t("title")}</h1>
          <p className="mt-1 text-body text-ink-soft">{t("tagline")}</p>
        </header>

        <div className={FIELD_BOX}>
          <p className="text-small text-ink-soft">{t("stepsHint")}</p>
          <ol className="mt-3 grid gap-2 text-small text-ink">
            <li>1. {t("step1")}</li>
            <li>2. {t("step2")}</li>
            <li>3. {t("step3")}</li>
          </ol>
        </div>

        {username === "loading" ? (
          <p className="text-small text-ink-soft" data-testid="totp-qr-loading">{t("checkingSession")}</p>
        ) : username === null ? (
          <p role="status" data-testid="totp-qr-needs-session" className={FIELD_BOX}>
            {t("needsSession")}{" "}
            <Link href="/sistema" className="font-semibold text-azure underline-offset-2 hover:underline">
              {t("goToSystem")}
            </Link>
          </p>
        ) : (
          <div className={FIELD_BOX}>
            <p className="text-small text-ink-soft">
              {t("sessionAs", { username })}
            </p>
            <button type="button" onClick={() => void generate()} disabled={busy} data-testid="totp-qr-generate" className={`mt-3 ${ACTION}`}>
              {busy ? tCommon("processing") : t("generate")}
            </button>
            <p className="mt-2 text-small text-coral-text" role="note">
              {t("rotateWarning")}
            </p>
          </div>
        )}

        {error && (
          <p role="alert" data-testid="totp-qr-error" className="rounded-brand border border-coral-text/40 bg-mist-2 px-4 py-3 text-small text-coral-text">
            {error}
          </p>
        )}

        {mfa && (
          <div data-testid="totp-qr-credentials" className="rounded-brand border border-success/40 bg-success-bg p-5">
            <p className="text-small text-ink-soft">{t("onceHint")}</p>
            <img src={mfa.qr} alt={t("qrAlt")} data-testid="totp-qr-image" width={256} height={256} className="mt-3 rounded-brand bg-white p-2" />
            <dl className="mt-3 grid gap-2 text-small">
              <div><dt className="text-ink-soft">{t("secretLabel")}</dt><dd className="break-all font-mono">{mfa.secret}</dd></div>
              <div><dt className="text-ink-soft">{t("uriLabel")}</dt><dd className="break-all font-mono">{mfa.uri}</dd></div>
              <div><dt className="text-ink-soft">{t("recoveryLabel")}</dt><dd className="break-all font-mono">{mfa.recoveryCodes.join(" ")}</dd></div>
            </dl>
            <button type="button" onClick={() => void copy()} data-testid="totp-qr-copy" className="mt-3 min-h-touch rounded-pill border border-line px-4 font-semibold text-ink transition-colors hover:bg-mist-2">
              {copied ? t("copied") : t("copy")}
            </button>
          </div>
        )}
      </div>
    </PublicShell>
  );
}

export default TotpQrPage;

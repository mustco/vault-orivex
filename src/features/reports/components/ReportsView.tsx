"use client";

import React, { useMemo, useState } from "react";
import { ArrowRight, ChevronLeft, CheckCircle2, CircleAlert, ShieldCheck } from "lucide-react";

import { PageBody, PageHeader, Panel } from "@/shared/ui/page/PageFrame";
import { Badge, Eyebrow } from "@/shared/ui/badge/Badge";
import { Button } from "@/shared/ui/button/Button";
import { EmptyState } from "@/shared/ui/empty-state/EmptyState";
import {
  scanExposedPasswords,
  scanInactive2FA,
  scanReusedPasswords,
  scanUnsecuredWebsites,
  scanWeakPasswords,
} from "@/features/reports/services/reports-service";
import { useVaultStore } from "@/features/vault/api/vault";
import type { VaultItem } from "@/features/vault/api/vault";

type Severity = "critical" | "high" | "moderate" | "low" | "healthy";

interface Finding {
  item: VaultItem;
  reason: string;
}

interface ReportDefinition {
  id: string;
  title: string;
  short: string;
  description: string;
  advice: string[];
  healthy: string;
  severityWhenFound: Exclude<Severity, "healthy">;
  findings: Finding[];
  /** Grouped findings for the reused-password report. */
  groups?: { key: string; findings: Finding[] }[];
}


const severityTone: Record<Severity, "danger" | "warning" | "info" | "primary"> = {
  critical: "danger",
  high: "danger",
  moderate: "warning",
  low: "info",
  healthy: "primary",
};

const severityOrder: Severity[] = ["critical", "high", "moderate", "low", "healthy"];

import { useTranslation } from "@/shared/i18n";

export const ReportsView: React.FC = () => {
  const { items, openItemModal } = useVaultStore();
  const [selectedReport, setSelectedReport] = useState<string | null>(null);
  const { t, isIndonesian } = useTranslation();

  const severityLabel: Record<Severity, string> = {
    critical: isIndonesian ? "Kritis" : "Critical",
    high: isIndonesian ? "Tinggi" : "High",
    moderate: isIndonesian ? "Sedang" : "Moderate",
    low: isIndonesian ? "Informasional" : "Informational",
    healthy: isIndonesian ? "Sehat" : "Healthy",
  };

  const reports = useMemo<ReportDefinition[]>(() => {
    const exposed = scanExposedPasswords(items);
    const reused = scanReusedPasswords(items);
    const weak = scanWeakPasswords(items);
    const unsecured = scanUnsecuredWebsites(items);
    const inactive2fa = scanInactive2FA(items);

    const reusedGroups = Object.entries(reused).map(([key, entries], index) => ({
      key: `group-${index}-${key.length}`,
      findings: entries,
    }));

    return [
      {
        id: "exposed",
        title: t.reports.exposedPasswords,
        short: isIndonesian ? "Kata sandi yang pernah bocor di publik" : "Passwords seen in known public breaches",
        description: isIndonesian
          ? "Menemukan kata sandi yang cocok dengan basis data kebocoran lokal di browser ini."
          : "Finds passwords that appear in the local breach heuristics available to this browser.",
        advice: isIndonesian
          ? [
              "Ubah kata sandi di situs terkait terlebih dahulu, lalu perbarui item di sini.",
              "Aktifkan verifikasi dua langkah jika situs tersebut mendukungnya.",
            ]
          : [
              "Change the password on the affected site first, then update the item here.",
              "Enable two-step login wherever the site supports it.",
            ],
        healthy: isIndonesian
          ? "Tidak ada kata sandi brankas yang cocok dengan pemeriksaan kebocoran data lokal."
          : "None of your vault passwords matched the local exposure checks.",
        severityWhenFound: "critical",
        findings: exposed,
      },
      {
        id: "reused",
        title: t.reports.reusedPasswords,
        short: isIndonesian ? "Kata sandi yang digunakan di beberapa item" : "Identical passwords across multiple items",
        description: isIndonesian
          ? "Menemukan kata sandi identik yang dipakai berulang di berbagai akun brankas kamu."
          : "Finds identical passwords reused across multiple services in your vault.",
        advice: isIndonesian
          ? [
              "Berikan kata sandi acak yang unik untuk setiap akun.",
              "Mulai dari akun yang memiliki akses pembayaran atau email utama.",
            ]
          : [
              "Give each account its own generated password.",
              "Start with the accounts that hold payment or email access.",
            ],
        healthy: isIndonesian
          ? "Setiap akun di brankas kamu menggunakan kata sandi yang unik."
          : "Every account in your vault uses a unique password.",
        severityWhenFound: "high",
        findings: reusedGroups.flatMap((group) => group.findings),
        groups: reusedGroups,
      },
      {
        id: "weak",
        title: t.reports.weakPasswords,
        short: isIndonesian ? "Kata sandi lemah yang mudah ditebak" : "Low-entropy passwords that are easy to guess",
        description: isIndonesian
          ? "Mengidentifikasi kata sandi dengan entropi rendah yang rentan terhadap tebakan atau brute-force."
          : "Identifies passwords with low entropy that could be guessed or brute-forced quickly.",
        advice: isIndonesian
          ? [
              "Gunakan generator kata sandi untuk mengganti kata sandi pendek atau mudah ditebak.",
              "Gunakan setidaknya 16 karakter dengan kombinasi huruf, angka, dan simbol.",
            ]
          : [
              "Use the generator to replace short or predictable values.",
              "Aim for at least 16 characters with mixed character sets.",
            ],
        healthy: isIndonesian
          ? "Semua kata sandi telah memenuhi standar kekuatan keamanan."
          : "All passwords meet the strength threshold used by these checks.",
        severityWhenFound: "moderate",
        findings: weak,
      },
      {
        id: "unsecured",
        title: t.reports.unsecureWebsites,
        short: isIndonesian ? "Item menggunakan http tanpa enkripsi" : "Items using http instead of https",
        description: isIndonesian
          ? "Mengidentifikasi item brankas yang mengarah ke alamat web http yang tidak terenkripsi."
          : "Identifies vault items pointing at unencrypted http addresses.",
        advice: isIndonesian
          ? [
              "Perbarui alamat tersimpan menjadi https jika situs mendukungnya.",
              "Hindari memasukkan kredensial pada halaman http.",
            ]
          : [
              "Update the saved address to https where the site supports it.",
              "Avoid entering credentials on http pages entirely.",
            ],
        healthy: isIndonesian
          ? "Semua alamat situs web yang tersimpan menggunakan koneksi aman https."
          : "Every saved web address uses a secure https connection.",
        severityWhenFound: "moderate",
        findings: unsecured,
      },
      {
        id: "inactive2fa",
        title: t.reports.inactive2fa,
        short: isIndonesian ? "Login tanpa kunci autentikator tersimpan" : "Logins without a stored authenticator key",
        description: isIndonesian
          ? "Mengidentifikasi item login yang dapat menyimpan kunci autentikator tetapi belum menyimpannya."
          : "Identifies logins that could hold an authenticator key but do not have one saved yet.",
        advice: isIndonesian
          ? [
              "Tambahkan kunci penyiapan situs ke item agar kode TOTP berputar muncul di samping kata sandi.",
              "Prioritaskan akun email, perbankan, dan pengembang.",
            ]
          : [
              "Add the site's setup key to the item so codes appear alongside the password.",
              "Prioritise email, banking, and developer accounts.",
            ],
        healthy: isIndonesian
          ? "Semua item login yang mendukung telah memiliki kunci autentikator tersimpan."
          : "Every login that supports it already has an authenticator key stored.",
        severityWhenFound: "low",
        findings: inactive2fa,
      },
    ];
  }, [items, isIndonesian, t.reports]);

  const activeItems = items.filter((item) => !item.deletedDate).length;
  const issueCount = reports.reduce((total, report) => total + report.findings.length, 0);
  const healthyCount = reports.filter((report) => report.findings.length === 0).length;
  const score = Math.max(0, Math.min(100, 100 - issueCount * 7));

  const severityOf = (report: ReportDefinition): Severity =>
    report.findings.length === 0 ? "healthy" : report.severityWhenFound;

  const current = reports.find((report) => report.id === selectedReport);

  if (current) {
    const severity = severityOf(current);
    const healthy = current.findings.length === 0;

    return (
      <PageBody width="wide" className="gap-8">
        <PageHeader
          eyebrow={isIndonesian ? "Laporan Keamanan" : "Security report"}
          title={current.title}
          description={current.description}
          actions={
            <Badge tone={severityTone[severity]} size="md">
              {severityLabel[severity]}
            </Badge>
          }
        />

        <div>
          <Button
            variant="ghost"
            size="sm"
            startIcon={<ChevronLeft aria-hidden="true" />}
            onClick={() => setSelectedReport(null)}
          >
            {isIndonesian ? "Semua laporan" : "All reports"}
          </Button>
        </div>

        <section className="grid gap-4 lg:grid-cols-[0.75fr_1.25fr]">
          <Panel>
            <div className="flex flex-col gap-5">
              <Eyebrow>{isIndonesian ? "Hasil Saat Ini" : "Current result"}</Eyebrow>
              <div className="flex items-end gap-3">
                <span className="type-display text-5xl tabular-nums">{current.findings.length}</span>
                <span className="mb-1.5 text-sm text-muted-foreground">
                  {isIndonesian ? "item terdampak" : `affected item${current.findings.length === 1 ? "" : "s"}`}
                </span>
              </div>
              <p className="m-0 text-sm leading-6 text-muted-foreground">
                {healthy ? current.healthy : current.advice[0]}
              </p>
            </div>
          </Panel>

          <Panel title={healthy ? (isIndonesian ? "Kondisi Aman" : "Looking good") : (isIndonesian ? "Langkah Yang Disarankan" : "Recommended next steps")}>
            <ul className="m-0 flex list-none flex-col gap-3 p-0 text-sm leading-6 text-muted-foreground">
              {(healthy ? [current.healthy] : current.advice).map((advice) => (
                <li key={advice} className="flex gap-3">
                  <span
                    aria-hidden="true"
                    className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary"
                  />
                  {advice}
                </li>
              ))}
            </ul>
          </Panel>
        </section>

        {healthy ? (
          <Panel flush>
            <EmptyState
              icon={ShieldCheck}
              title={isIndonesian ? "Tidak ada temuan masalah pada pemeriksaan ini" : "No findings in this check"}
              description={current.healthy}
            />
          </Panel>
        ) : current.groups ? (
          <div className="flex flex-col gap-3">
            {current.groups.map((group) => (
              <Panel
                key={group.key}
                title={isIndonesian ? `Digunakan oleh ${group.findings.length} item` : `Shared by ${group.findings.length} items`}
                description={isIndonesian ? "Berikan kata sandi acak unik untuk setiap akun ini." : "Give each of these accounts its own generated password."}
                flush
              >
                <ul className="m-0 flex list-none flex-col divide-y divide-border p-0">
                  {group.findings.map((finding) => (
                    <FindingRow
                      key={finding.item.id}
                      finding={finding}
                      onOpen={() =>
                        openItemModal("edit", finding.item.type, finding.item.id)
                      }
                      actionLabel={isIndonesian ? "Perbarui item" : "Update item"}
                    />
                  ))}
                </ul>
              </Panel>
            ))}
          </div>
        ) : (
          <Panel
            title={isIndonesian ? "Item brankas yang terdampak" : "Affected vault items"}
            description={isIndonesian ? "Buka item untuk meninjau detail tersimpan dan melakukan pembaruan." : "Open an item to review its saved values and make an update."}
            flush
          >
            <ul className="m-0 flex list-none flex-col divide-y divide-border p-0">
              {current.findings.map((finding) => (
                <FindingRow
                  key={finding.item.id}
                  finding={finding}
                  onOpen={() => openItemModal("edit", finding.item.type, finding.item.id)}
                  actionLabel={isIndonesian ? "Perbarui item" : "Update item"}
                />
              ))}
            </ul>
          </Panel>
        )}
      </PageBody>
    );
  }

  return (
    <PageBody width="wide" className="gap-9">
      <PageHeader
        eyebrow={t.nav.reports}
        title={t.reports.reportsTitle}
        description={t.reports.reportsSubtitle}
      />

      <section className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <Panel className="overflow-visible" flush>
          <div className="flex flex-col gap-7 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7">
            <div className="flex min-w-0 flex-col gap-3">
              <Eyebrow>{isIndonesian ? "Skor Kesehatan Brankas" : "Overall posture"}</Eyebrow>
              <div className="flex items-end gap-3">
                <span className="type-display text-5xl tabular-nums">{score}</span>
                <span className="mb-1.5 text-sm text-muted-foreground">/ 100</span>
              </div>
              <p className="m-0 max-w-md text-sm leading-6 text-muted-foreground">
                {issueCount === 0
                  ? (isIndonesian ? "Seluruh item aktif dalam kondisi aman. Terus tinjau keamanan saat menambahkan kredensial baru." : "Your active items are in good shape. Keep reviewing as you add new credentials.")
                  : (isIndonesian ? `${issueCount} temuan memerlukan perhatian lebih pada item aktif di brankas kamu.` : `${issueCount} finding${issueCount === 1 ? "" : "s"} deserve a closer look across your active vault items.`)}
              </p>
            </div>
            <div
              className="relative flex h-36 w-36 shrink-0 items-center justify-center rounded-full"
              style={{
                background: `conic-gradient(var(--primary) ${score * 3.6}deg, var(--muted) 0)`,
              }}
              role="img"
              aria-label={`Vault health score ${score} out of 100`}
            >
              <div className="flex h-28 w-28 flex-col items-center justify-center rounded-full bg-card">
                <ShieldCheck aria-hidden="true" className="h-5 w-5 text-primary" />
                <span className="mt-1 text-[0.7rem] text-muted-foreground">
                  {isIndonesian ? "skor lokal" : "local score"}
                </span>
              </div>
            </div>
          </div>
          <div className="grid border-t border-border sm:grid-cols-3">
            <Stat label={isIndonesian ? "Item aktif" : "Active items"} value={activeItems} />
            <Stat label={isIndonesian ? "Laporan diperiksa" : "Reports checked"} value={reports.length} />
            <Stat label={isIndonesian ? "Pemeriksaan aman" : "Healthy checks"} value={healthyCount} />
          </div>
        </Panel>

        <Panel
          title={isIndonesian ? "Cara Membaca Laporan" : "How to read this"}
          description={isIndonesian ? "Indikator dihitung di browser kamu dari data brankas yang didekripsi." : "Signals are calculated in your browser from decrypted vault data."}
        >
          <ul className="m-0 flex list-none flex-col gap-4 p-0 text-[0.8125rem] leading-5 text-muted-foreground">
            <li className="flex gap-3">
              <span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-destructive" />
              {isIndonesian ? "Temuan kritis dan tinggi harus segera ditangani terlebih dahulu." : "Critical and high findings should be handled first."}
            </li>
            <li className="flex gap-3">
              <span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-warning" />
              {isIndonesian ? "Temuan sedang adalah peluang bagus untuk memperkuat keamanan." : "Moderate findings are useful hardening opportunities."}
            </li>
            <li className="flex gap-3">
              <span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
              {isIndonesian ? "Laporan yang sehat tetap diperiksa secara berkala, bukan dilewati." : "Healthy reports are still checked, not skipped."}
            </li>
          </ul>
        </Panel>
      </section>

      <section className="flex flex-col gap-4">
        <div className="flex items-end justify-between gap-3">
          <div className="flex flex-col gap-1.5">
            <Eyebrow>{isIndonesian ? "Daftar Laporan" : "Review queue"}</Eyebrow>
            <h2 className="type-title m-0 text-lg">
              {isIndonesian ? "Seluruh Analisis Keamanan" : "Every signal, in context"}
            </h2>
          </div>
          <span className="text-xs text-muted-foreground">
            {isIndonesian ? `${reports.length} laporan` : `${reports.length} reports`}
          </span>
        </div>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {[...reports]
            .sort(
              (left, right) =>
                severityOrder.indexOf(severityOf(left)) - severityOrder.indexOf(severityOf(right)),
            )
            .map((report) => {
              const severity = severityOf(report);
              const healthy = severity === "healthy";
              return (
                <button
                  key={report.id}
                  type="button"
                  onClick={() => setSelectedReport(report.id)}
                  className="group flex min-h-32 cursor-pointer flex-col justify-between gap-5 rounded-xl border border-border bg-card p-5 text-left outline-none transition-[border-color,background-color,transform] duration-200 hover:-translate-y-0.5 hover:border-primary/35 hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex min-w-0 flex-col gap-1.5">
                      <h3 className="type-title m-0 text-[0.95rem]">{report.title}</h3>
                      <p className="m-0 text-[0.78rem] leading-5 text-muted-foreground">
                        {report.short}
                      </p>
                    </div>
                    {healthy ? (
                      <CheckCircle2 aria-hidden="true" className="h-5 w-5 shrink-0 text-primary" />
                    ) : (
                      <CircleAlert aria-hidden="true" className="h-5 w-5 shrink-0 text-warning" />
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <Badge tone={severityTone[severity]}>
                      {healthy
                        ? (isIndonesian ? "Sehat" : "Healthy")
                        : (isIndonesian
                            ? `${report.findings.length} temuan`
                            : `${report.findings.length} finding${report.findings.length === 1 ? "" : "s"}`)}
                    </Badge>
                    <ArrowRight
                      aria-hidden="true"
                      className="h-4 w-4 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-foreground"
                    />
                  </div>
                </button>
              );
            })}
        </div>
      </section>
    </PageBody>
  );
};

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col gap-1 border-t border-border px-6 py-4 first:border-t-0 sm:border-l sm:border-t-0 sm:first:border-l-0">
      <span className="type-label text-muted-foreground">{label}</span>
      <span className="type-title text-lg tabular-nums">{value}</span>
    </div>
  );
}

function FindingRow({ finding, onOpen, actionLabel }: { finding: Finding; onOpen: () => void; actionLabel?: string }) {
  return (
    <li className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 flex-col gap-1">
        <span className="truncate text-sm font-medium">{finding.item.name}</span>
        <span className="text-xs leading-5 text-muted-foreground">{finding.reason}</span>
      </div>
      <Button
        variant="outline"
        size="sm"
        endIcon={<ArrowRight aria-hidden="true" />}
        onClick={onOpen}
      >
        {actionLabel ?? "Update item"}
      </Button>
    </li>
  );
}

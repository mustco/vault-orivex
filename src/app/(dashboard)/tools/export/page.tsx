"use client";

import { useCallback, useState } from "react";
import { Download, LockKeyhole } from "lucide-react";

import { PageBody, PageHeader, Panel } from "@/shared/ui/page/PageFrame";
import { Button } from "@/shared/ui/button/Button";
import { Callout } from "@/shared/ui/callout/Callout";
import { PasswordInput } from "@/shared/ui/input/PasswordInput";
import { toast } from "@/shared/ui/toast/Toast";
import { getUserFacingErrorMessage } from "@/shared/errors/user-facing-error";
import { useVaultStore } from "@/features/vault/api/vault";
import { useSensitiveMemoryClearer } from "@/shared/security/use-sensitive-memory-clearer";

import { useTranslation } from "@/shared/i18n";

export default function ExportPage() {
  const createEncryptedBackup = useVaultStore((state) => state.createEncryptedBackup);
  const [backupPassword, setBackupPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isExporting, setIsExporting] = useState(false);
  const { t, isIndonesian } = useTranslation();

  useSensitiveMemoryClearer(
    useCallback(() => {
      setBackupPassword("");
      setConfirmPassword("");
      setIsExporting(false);
    }, []),
  );

  const handleExport = async (event: React.FormEvent) => {
    event.preventDefault();
    if (backupPassword.length < 12) {
      toast.error(
        isIndonesian
          ? "Kata sandi cadangan harus memiliki minimal 12 karakter."
          : "Backup password must contain at least 12 characters.",
      );
      return;
    }
    if (backupPassword !== confirmPassword) {
      toast.error(
        isIndonesian
          ? "Konfirmasi kata sandi cadangan tidak cocok."
          : "Backup passwords do not match.",
      );
      return;
    }

    setIsExporting(true);
    try {
      const encryptedBackup = await createEncryptedBackup(backupPassword);
      const downloadUrl = URL.createObjectURL(encryptedBackup);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = `web-vault-backup-${new Date().toISOString().slice(0, 10)}.wvault.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(downloadUrl);
      toast.success(
        isIndonesian
          ? "Berkas cadangan terenkripsi berhasil diunduh."
          : "Encrypted backup downloaded.",
      );
    } catch (error) {
      toast.error(
        getUserFacingErrorMessage(
          error,
          isIndonesian ? "Gagal membuat cadangan ini. Coba lagi." : "We could not create this backup. Try again.",
        ),
      );
    } finally {
      setBackupPassword("");
      setConfirmPassword("");
      setIsExporting(false);
    }
  };

  return (
    <PageBody>
      <PageHeader
        eyebrow={t.nav.tools}
        title={t.tools.exportVault}
        description={t.tools.exportDesc}
      />

      <Callout type="info" title={isIndonesian ? "Dienkripsi sebelum diunduh" : "Encrypted before download"}>
        {isIndonesian
          ? "Browser membuat kunci turunan dengan Argon2id dari kata sandi cadangan ini, mengenkripsi brankas dengan XChaCha20-Poly1305, dan hanya mengunduh ciphertext. Cadangan mencakup folder aktif, seluruh item, dan lampiran terenkripsi."
          : "The browser derives a key with Argon2id from this backup password, encrypts the vault with XChaCha20-Poly1305, and downloads ciphertext only. The backup includes active folders, items, and encrypted attachments."}
      </Callout>

      <Panel
        title={isIndonesian ? "Kata sandi cadangan (Backup Password)" : "Backup password"}
        description={
          isIndonesian
            ? "Terpisah dari kata sandi akun dan Master Password milikmu. Kehilangan kata sandi ini membuat cadangan tidak dapat dibuka."
            : "Separate from your account and Master Password. Losing it means this backup cannot be opened."
        }
        footer={
          <Button
            type="submit"
            form="export-form"
            variant="primary"
            loading={isExporting}
            startIcon={<Download aria-hidden="true" />}
          >
            {isIndonesian ? "Buat cadangan terenkripsi" : "Create encrypted backup"}
          </Button>
        }
      >
        <form
          id="export-form"
          onSubmit={(event) => void handleExport(event)}
          className="flex flex-col gap-5"
        >
          <div className="flex items-start gap-3 rounded-lg border border-border bg-surface p-4">
            <LockKeyhole aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <p className="m-0 text-[0.8125rem] leading-5 text-muted-foreground">
              {isIndonesian
                ? "Kata sandi ini tidak pernah meninggalkan browser. Simpan di tempat yang aman secara fisik bersama catatan Master Password milikmu."
                : "This password never leaves the browser. Store it somewhere physically safe alongside your Master Password records."}
            </p>
          </div>

          <PasswordInput
            label={isIndonesian ? "Kata sandi cadangan" : "Backup password"}
            copyLabel={isIndonesian ? "Kata sandi cadangan" : "Backup password"}
            allowCopy={false}
            value={backupPassword}
            onChange={(event) => setBackupPassword(event.target.value)}
            showStrengthMeter
            helperText={isIndonesian ? "Gunakan minimal 12 karakter." : "Use at least 12 characters."}
            autoComplete="new-password"
            required
          />

          <PasswordInput
            label={isIndonesian ? "Konfirmasi kata sandi cadangan" : "Confirm backup password"}
            copyLabel={isIndonesian ? "Konfirmasi kata sandi cadangan" : "Backup password confirmation"}
            allowCopy={false}
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            autoComplete="new-password"
            error={
              confirmPassword && confirmPassword !== backupPassword
                ? (isIndonesian ? "Konfirmasi kata sandi cadangan belum cocok." : "Backup passwords do not match yet.")
                : undefined
            }
            required
          />
        </form>
      </Panel>
    </PageBody>
  );
}

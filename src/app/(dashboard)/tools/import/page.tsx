"use client";

import { useCallback, useRef, useState } from "react";
import { FileUp, Upload, Verified, X } from "lucide-react";

import { cn } from "@/shared/styles/cn";
import { PageBody, PageHeader, Panel } from "@/shared/ui/page/PageFrame";
import { Button } from "@/shared/ui/button/Button";
import { Callout } from "@/shared/ui/callout/Callout";
import { PasswordInput } from "@/shared/ui/input/PasswordInput";
import { toast } from "@/shared/ui/toast/Toast";
import { getUserFacingErrorMessage } from "@/shared/errors/user-facing-error";
import { useVaultStore } from "@/features/vault/api/vault";
import { useSensitiveMemoryClearer } from "@/shared/security/use-sensitive-memory-clearer";

import { useTranslation } from "@/shared/i18n";

export default function ImportPage() {
  const importEncryptedBackup = useVaultStore((state) => state.importEncryptedBackup);
  const inputRef = useRef<HTMLInputElement>(null);
  const [backupFile, setBackupFile] = useState<File | null>(null);
  const [backupPassword, setBackupPassword] = useState("");
  const [isImporting, setIsImporting] = useState(false);
  const [dragging, setDragging] = useState(false);
  const { t, isIndonesian } = useTranslation();

  useSensitiveMemoryClearer(
    useCallback(() => {
      setBackupFile(null);
      setBackupPassword("");
      setIsImporting(false);
      setDragging(false);
      if (inputRef.current) inputRef.current.value = "";
    }, []),
  );

  const reset = () => {
    setBackupFile(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const handleImport = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!backupFile) {
      toast.error(
        isIndonesian
          ? "Pilih berkas cadangan brankas terenkripsi terlebih dahulu."
          : "Choose an encrypted vault backup file first.",
      );
      return;
    }
    if (backupPassword.length < 12) {
      toast.error(
        isIndonesian
          ? "Kata sandi cadangan harus memiliki minimal 12 karakter."
          : "Backup password must contain at least 12 characters.",
      );
      return;
    }

    setIsImporting(true);
    try {
      const result = await importEncryptedBackup(backupFile, backupPassword);
      toast.success(
        isIndonesian
          ? `Berhasil mengimpor ${result.items} item, ${result.folders} folder, dan ${result.attachments} lampiran.`
          : `Imported ${result.items} item(s), ${result.folders} folder(s), and ${result.attachments} attachment(s).`,
      );
      reset();
    } catch (error) {
      toast.error(
        getUserFacingErrorMessage(
          error,
          isIndonesian
            ? "Gagal mengimpor cadangan ini. Periksa kembali berkas dan kata sandi, lalu coba lagi."
            : "We could not import this backup. Check the file and password, then try again.",
        ),
      );
    } finally {
      setBackupPassword("");
      setIsImporting(false);
    }
  };

  return (
    <PageBody>
      <PageHeader
        eyebrow={t.nav.tools}
        title={t.tools.importVault}
        description={t.tools.importDesc}
      />

      <Callout
        type="warning"
        title={
          isIndonesian
            ? "Menambahkan data terverifikasi; tidak menimpa brankas kamu"
            : "Adds verified data; it does not replace your vault"
        }
      >
        {isIndonesian
          ? "Fitur impor mendekripsi dan memverifikasi cadangan langsung di sini, lalu mengenkripsi setiap item baru sebelum diunggah. Gunakan cadangan terbaru dan periksa brankas setelah proses selesai."
          : "Import decrypts and verifies the backup here, then encrypts each new item and attachment before upload. A connection failure can leave a partial import, so use a fresh backup and check the vault afterward."}
      </Callout>

      <Panel
        title={isIndonesian ? "Berkas cadangan terenkripsi" : "Encrypted backup file"}
        footer={
          <Button
            type="submit"
            form="import-form"
            variant="primary"
            loading={isImporting}
            startIcon={<Verified aria-hidden="true" />}
          >
            {isIndonesian ? "Verifikasi dan impor" : "Verify and import"}
          </Button>
        }
      >
        <form
          id="import-form"
          onSubmit={(event) => void handleImport(event)}
          className="flex flex-col gap-5"
        >
          <div
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              const file = event.dataTransfer.files?.[0];
              if (file) setBackupFile(file);
            }}
            className={cn(
              "flex flex-col items-center gap-3 rounded-xl border border-dashed border-border px-6 py-10 text-center transition-colors duration-200",
              dragging && "border-primary bg-primary/5",
            )}
          >
            <span
              aria-hidden="true"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-surface text-muted-foreground"
            >
              <FileUp className="h-5 w-5" />
            </span>
            <div className="flex flex-col gap-1">
              <p className="m-0 text-sm font-medium">
                {backupFile?.name ?? (isIndonesian ? "Tarik dan letakkan berkas cadangan di sini" : "Drop a backup file here")}
              </p>
              <p className="m-0 text-[0.8125rem] text-muted-foreground">
                {isIndonesian ? "Menerima berkas ekspor .wvault.json dari brankas ini." : "Accepts a .wvault.json export created by this vault."}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                startIcon={<Upload aria-hidden="true" />}
                onClick={() => inputRef.current?.click()}
              >
                {t.tools.selectFile}
              </Button>
              {backupFile ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  startIcon={<X aria-hidden="true" />}
                  onClick={reset}
                >
                  {isIndonesian ? "Hapus" : "Clear"}
                </Button>
              ) : null}
            </div>
            <input
              ref={inputRef}
              type="file"
              accept="application/json,.json,.wvault.json"
              className="sr-only"
              onChange={(event) => setBackupFile(event.target.files?.[0] ?? null)}
            />
          </div>

          <PasswordInput
            label={isIndonesian ? "Kata sandi cadangan" : "Backup password"}
            copyLabel={isIndonesian ? "Kata sandi cadangan" : "Backup password"}
            allowCopy={false}
            value={backupPassword}
            onChange={(event) => setBackupPassword(event.target.value)}
            helperText={
              isIndonesian
                ? "Ini adalah kata sandi cadangan, bukan kata sandi akun atau Master Password milikmu."
                : "This is the backup password, not your account password or Master Password."
            }
            autoComplete="off"
            required
          />
        </form>
      </Panel>

      <p className="m-0 text-xs leading-5 text-muted-foreground">
        {isIndonesian
          ? "Impor dari pengelola kata sandi lain akan didukung setelah setiap format sumber memiliki parser sisi-klien khusus."
          : "Imports from other password managers remain deferred until each source format has a dedicated client-side parser and validation path."}
      </p>
    </PageBody>
  );
}

"use client";

import React, { useState } from "react";
import { Check, ShieldCheck } from "lucide-react";

import { PageBody, PageHeader, Panel } from "@/shared/ui/page/PageFrame";
import { DynamicAvatar } from "@/shared/ui/avatar/DynamicAvatar";
import { Badge } from "@/shared/ui/badge/Badge";
import { Button } from "@/shared/ui/button/Button";
import { TextInput } from "@/shared/ui/input/TextInput";
import { ConfirmationDialog } from "@/shared/ui/modal/ConfirmationDialog";
import { toast } from "@/shared/ui/toast/Toast";
import { getUserFacingErrorMessage } from "@/shared/errors/user-facing-error";
import { useAuthStore } from "@/features/auth/api/auth";

import { useTranslation } from "@/shared/i18n";

export const AccountSettings: React.FC = () => {
  const { user, updateProfile, logoutOtherSessions } = useAuthStore();
  const { t, isIndonesian } = useTranslation();

  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [isSaving, setIsSaving] = useState(false);
  const [isRevokingSessions, setIsRevokingSessions] = useState(false);
  const [confirmRevoke, setConfirmRevoke] = useState(false);

  const handleSaveProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsSaving(true);
    try {
      await updateProfile({ name, email });
      toast.success(isIndonesian ? "Detail profil berhasil diperbarui" : "Profile details updated");
    } catch (error) {
      toast.error(
        getUserFacingErrorMessage(
          error,
          isIndonesian ? "Gagal memperbarui profil kamu. Coba lagi." : "We could not update your profile. Try again.",
        ),
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleRevoke = async () => {
    setIsRevokingSessions(true);
    try {
      await logoutOtherSessions();
      toast.success(isIndonesian ? "Sesi perangkat lain berhasil dicabut." : "Other account sessions were revoked.");
      setConfirmRevoke(false);
    } catch (error) {
      toast.error(
        getUserFacingErrorMessage(
          error,
          isIndonesian ? "Gagal mencabut sesi lainnya. Coba lagi." : "We could not revoke the other sessions. Try again.",
        ),
      );
    } finally {
      setIsRevokingSessions(false);
    }
  };

  return (
    <PageBody width="narrow">
      <PageHeader
        eyebrow={isIndonesian ? "Pengaturan / Akun" : "Settings / account"}
        title={t.settings.account}
        description={isIndonesian ? "Perbarui detail profil dan kontak yang ditampilkan di brankas." : "Update the profile mark and contact details shown in the vault."}
      />

      <Panel title={t.settings.accountProfile}>
        <form onSubmit={(event) => void handleSaveProfile(event)} className="flex flex-col gap-5">
          <div className="flex items-center gap-3 rounded-lg border border-border bg-surface p-3">
            <DynamicAvatar name={user?.name || "Vault"} size="lg" />
            <div className="flex min-w-0 flex-col gap-0.5">
              <div className="flex items-center gap-2">
                <p className="m-0 truncate text-sm font-medium">{user?.name || (isIndonesian ? "Brankas Kamu" : "Your vault")}</p>
                {user?.premium ? <Badge tone="primary">Premium</Badge> : null}
              </div>
              <p className="m-0 flex items-center gap-1.5 text-xs text-muted-foreground">
                {user?.emailVerified ? (
                  <>
                    <Check aria-hidden="true" className="h-3.5 w-3.5 text-primary" />
                    <span className="truncate">{isIndonesian ? `Email terverifikasi (${user?.email})` : `Email verified (${user?.email})`}</span>
                  </>
                ) : (
                  <span className="truncate">{user?.email || (isIndonesian ? "Tidak ada email tersimpan" : "No email on file")}</span>
                )}
              </p>
            </div>
          </div>

          <TextInput
            label={isIndonesian ? "Nama tampilan" : "Display name"}
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={isIndonesian ? "Nama lengkap kamu" : "Your full name"}
            autoComplete="name"
          />

          <TextInput
            label={t.auth.email}
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
          />

          <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
            <p className="m-0 text-xs text-muted-foreground">
              {isIndonesian
                ? "Mengubah email memerlukan konfirmasi dari penyedia akun kamu."
                : "Changing your email requires confirmation from your account provider."}
            </p>
            <Button type="submit" variant="primary" loading={isSaving}>
              {t.common.saveChanges}
            </Button>
          </div>
        </form>
      </Panel>

      <Panel title={isIndonesian ? "Verifikasi Dua Langkah" : "Two-step login"} description={isIndonesian ? "Dikelola dari Pengaturan Keamanan." : "Managed from Security settings."}>
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary"
            >
              <ShieldCheck className="h-4 w-4" />
            </span>
            <div className="flex flex-col gap-0.5">
              <p className="m-0 text-sm font-medium">{isIndonesian ? "Aplikasi Autentikator" : "Authenticator app"}</p>
              <p className="m-0 text-xs text-muted-foreground">
                {user?.twoFactorEnabled
                  ? (isIndonesian ? "Faktor terverifikasi melindungi akses brankas kamu." : "A verified factor protects vault access.")
                  : (isIndonesian ? "Siapkan aplikasi autentikator di pengaturan Keamanan." : "Set up an authenticator app in Security settings.")}
              </p>
            </div>
          </div>
          <Badge tone={user?.twoFactorEnabled ? "primary" : "neutral"}>
            {user?.twoFactorEnabled ? (isIndonesian ? "Aktif" : "Enabled") : (isIndonesian ? "Belum diatur" : "Not configured")}
          </Badge>
        </div>
      </Panel>

      <Panel
        tone="danger"
        title={isIndonesian ? "Aksi Sensitif" : "Sensitive actions"}
        description={isIndonesian ? "Aksi ini memengaruhi semua perangkat yang masuk ke akun ini." : "These affect every device signed in to this account."}
      >
        <div className="flex flex-col gap-4">
          <div className="flex flex-col items-start justify-between gap-3 border-b border-border pb-4 sm:flex-row sm:items-center">
            <div className="flex flex-col gap-0.5">
              <p className="m-0 text-sm font-medium">{isIndonesian ? "Cabut izin sesi perangkat lain" : "Deauthorize other sessions"}</p>
              <p className="m-0 text-xs leading-5 text-muted-foreground">
                {isIndonesian ? "Keluar dari semua browser dan perangkat lain. Browser ini tetap masuk." : "Signs out every other browser and device. This browser stays signed in."}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              loading={isRevokingSessions}
              onClick={() => setConfirmRevoke(true)}
            >
              {isIndonesian ? "Cabut sesi" : "Revoke sessions"}
            </Button>
          </div>

          <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex flex-col gap-0.5">
              <p className="m-0 text-sm font-medium text-destructive">{isIndonesian ? "Hapus akun" : "Delete account"}</p>
              <p className="m-0 text-xs leading-5 text-muted-foreground">
                {isIndonesian ? "Penghapusan akun memerlukan alur backend khusus dan belum tersedia saat ini." : "Account deletion needs a dedicated, audited backend flow and is not available yet."}
              </p>
            </div>
            <Button
              variant="danger-outline"
              size="sm"
              onClick={() =>
                toast.error(isIndonesian ? "Penghapusan akun belum tersedia saat ini. Kamu dapat keluar akun sebagai gantinya." : "Account deletion is not available yet. You can sign out instead.")
              }
            >
              {isIndonesian ? "Hapus akun" : "Delete account"}
            </Button>
          </div>
        </div>
      </Panel>

      <ConfirmationDialog
        isOpen={confirmRevoke}
        onClose={() => setConfirmRevoke(false)}
        onConfirm={() => void handleRevoke()}
        loading={isRevokingSessions}
        tone="danger"
        title={isIndonesian ? "Keluar dari sesi perangkat lain?" : "Sign out other sessions?"}
        body={isIndonesian ? "Semua browser, aplikasi desktop, dan perangkat seluler lainnya akan dikeluarkan. Browser ini tetap masuk dan data brankas kamu tidak terpengaruh." : "Every other browser, desktop app, and mobile device is signed out. This browser remains signed in and your vault data is untouched."}
        confirmLabel={isIndonesian ? "Cabut sesi" : "Revoke sessions"}
        cancelLabel={t.common.cancel}
      />
    </PageBody>
  );
};

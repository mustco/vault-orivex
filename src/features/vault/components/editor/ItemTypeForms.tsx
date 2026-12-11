"use client";

import React from "react";
import { Check, Copy, Plus, Trash2, Wand2 } from "lucide-react";

import { generateUuid } from "@/shared/identity/identifiers";
import { Button } from "@/shared/ui/button/Button";
import { IconButton } from "@/shared/ui/button/IconButton";
import { Field, FieldGrid } from "@/shared/ui/input/Field";
import { TextInput } from "@/shared/ui/input/TextInput";
import { PasswordInput } from "@/shared/ui/input/PasswordInput";
import { Select } from "@/shared/ui/select/Select";
import { Textarea } from "@/shared/ui/input/Textarea";
import { TotpCode, useTotp } from "@/features/vault/components/items/TotpCode";
import { normalizeTotpSecret } from "@/features/vault/crypto/totp";
import type { ItemUri } from "@/features/vault/model/item";
import { useCopy } from "@/shared/hooks/use-copy";

const brandOptions = [
  { value: "Visa", label: "Visa" },
  { value: "Mastercard", label: "Mastercard" },
  { value: "Amex", label: "American Express" },
  { value: "Discover", label: "Discover" },
  { value: "JCB", label: "JCB" },
  { value: "Other", label: "Other" },
];

const monthOptions = [
  { value: "", label: "—" },
  ...Array.from({ length: 12 }, (_, index) => {
    const value = String(index + 1).padStart(2, "0");
    return { value, label: value };
  }),
];

const keyTypeOptions = [
  { value: "ed25519", label: "Ed25519" },
  { value: "rsa", label: "RSA (4096-bit)" },
  { value: "ecdsa", label: "ECDSA" },
];

const salutationOptions = [
  { value: "", label: "—" },
  { value: "Mr", label: "Mr" },
  { value: "Ms", label: "Ms" },
  { value: "Mx", label: "Mx" },
  { value: "Dr", label: "Dr" },
];

/* -------------------------------------------------------------------------- */
/*  Login                                                                     */
/* -------------------------------------------------------------------------- */

import { useTranslation } from "@/shared/i18n";

export interface LoginFormProps {
  username: string;
  onUsernameChange: (value: string) => void;
  password: string;
  onPasswordChange: (value: string) => void;
  totp: string;
  onTotpChange: (value: string) => void;
  uris: ItemUri[];
  onUrisChange: (uris: ItemUri[]) => void;
  onOpenGenerator: (target: "password" | "username") => void;
}

export const LoginForm: React.FC<LoginFormProps> = ({
  username,
  onUsernameChange,
  password,
  onPasswordChange,
  totp,
  onTotpChange,
  uris,
  onUrisChange,
  onOpenGenerator,
}) => {
  const currentTotp = useTotp(totp.trim() ? totp : null);
  const { t, isIndonesian } = useTranslation();
  const { copy, isCopied } = useCopy();
  const totpCopyLabel = isIndonesian ? "Kode verifikasi" : "One-time code";

  return (
    <>
      <TextInput
        label={t.item.username}
        value={username}
        onChange={(event) => onUsernameChange(event.target.value)}
        placeholder={t.item.usernamePlaceholder}
        autoComplete="off"
        labelAction={
          <Button
            variant="link"
            size="none"
            className="text-[0.75rem]"
            onClick={() => onOpenGenerator("username")}
          >
            {isIndonesian ? "Buat acak" : "Generate"}
          </Button>
        }
      />

      <PasswordInput
        label={t.item.password}
        value={password}
        onChange={(event) => onPasswordChange(event.target.value)}
        showStrengthMeter
        extraActions={
          <IconButton
            size="sm"
            label={isIndonesian ? "Buat kata sandi acak" : "Generate password"}
            onClick={() => onOpenGenerator("password")}
          >
            <Wand2 />
          </IconButton>
        }
      />

      <PasswordInput
        label={t.item.totpSecret}
        copyLabel="Secret"
        value={totp}
        onChange={(event) => onTotpChange(normalizeTotpSecret(event.target.value))}
        placeholder="JBSWY3DPEHPK3PXP"
        helperText={t.item.totpHint}
      />

      {totp.trim() ? (
        <div className="flex items-center justify-between gap-3 rounded-md border border-border bg-elevated px-3 py-2">
          <span className="type-label text-muted-foreground">{isIndonesian ? "Kode Verifikasi Saat Ini" : "Current code"}</span>
          <div className="flex items-center gap-1">
            <TotpCode
              code={currentTotp.code}
              progressPercent={currentTotp.progressPercent}
              secondsRemaining={currentTotp.secondsRemaining}
            />
            <IconButton
              size="sm"
              label={
                currentTotp.code === "------"
                  ? (isIndonesian ? "Menyiapkan kode verifikasi" : "Preparing one-time code")
                  : isCopied(totpCopyLabel)
                    ? (isIndonesian ? "Tersalin" : "Copied")
                    : `${isIndonesian ? "Salin" : "Copy"} ${totpCopyLabel.toLocaleLowerCase()}`
              }
              disabled={currentTotp.code === "------"}
              onClick={() => void copy(currentTotp.code, { label: totpCopyLabel })}
            >
              {isCopied(totpCopyLabel) ? <Check className="text-primary" /> : <Copy />}
            </IconButton>
          </div>
        </div>
      ) : null}

      <Field label={t.item.websites} hint={t.item.websiteHint} optional>
        <div className="flex flex-col gap-2">
          {uris.map((uri, index) => (
            <div key={uri.id ?? index} className="flex items-center gap-2">
              <TextInput
                value={uri.uri}
                onChange={(event) =>
                  onUrisChange(
                    uris.map((entry, position) =>
                      position === index ? { ...entry, uri: event.target.value } : entry,
                    ),
                  )
                }
                placeholder={t.item.websitePlaceholder}
                aria-label={`Website ${index + 1}`}
              />
              <IconButton
                variant="outline"
                label={isIndonesian ? `Hapus situs web ${index + 1}` : `Remove website ${index + 1}`}
                onClick={() => onUrisChange(uris.filter((_, position) => position !== index))}
                className="h-10 w-10 shrink-0 text-muted-foreground hover:text-destructive"
              >
                <Trash2 />
              </IconButton>
            </div>
          ))}
          <Button
            variant="outline"
            size="sm"
            startIcon={<Plus aria-hidden="true" />}
            onClick={() =>
              onUrisChange([...uris, { id: generateUuid(), uri: "" }])
            }
          >
            {t.item.addWebsite}
          </Button>
        </div>
      </Field>
    </>
  );
};

/* -------------------------------------------------------------------------- */
/*  Card                                                                      */
/* -------------------------------------------------------------------------- */

export interface CardFormProps {
  cardholderName: string;
  onCardholderNameChange: (value: string) => void;
  cardNumber: string;
  onCardNumberChange: (value: string) => void;
  cardBrand: string;
  onCardBrandChange: (value: string) => void;
  cardCode: string;
  onCardCodeChange: (value: string) => void;
  expMonth: string;
  onExpMonthChange: (value: string) => void;
  expYear: string;
  onExpYearChange: (value: string) => void;
}

export const CardForm: React.FC<CardFormProps> = ({
  cardholderName,
  onCardholderNameChange,
  cardNumber,
  onCardNumberChange,
  cardBrand,
  onCardBrandChange,
  cardCode,
  onCardCodeChange,
  expMonth,
  onExpMonthChange,
  expYear,
  onExpYearChange,
}) => {
  const { t, isIndonesian } = useTranslation();

  return (
    <>
      <TextInput
        label={t.item.cardholderName}
        value={cardholderName}
        onChange={(event) => onCardholderNameChange(event.target.value)}
        placeholder={isIndonesian ? "Nama lengkap pada kartu" : "Full name on card"}
        autoComplete="off"
      />

      <PasswordInput
        label={t.item.cardNumber}
        copyLabel={t.item.cardNumber}
        value={cardNumber}
        onChange={(event) => onCardNumberChange(event.target.value.replace(/[^\d ]/g, ""))}
        inputMode="numeric"
        placeholder={isIndonesian ? "16 digit nomor kartu" : "16-digit card number"}
      />

      <FieldGrid>
        <Select
          label={t.item.brand}
          options={brandOptions}
          value={cardBrand}
          onChange={(event) => onCardBrandChange(event.target.value)}
        />
        <PasswordInput
          label={t.item.securityCode}
          copyLabel={t.item.securityCode}
          value={cardCode}
          onChange={(event) => onCardCodeChange(event.target.value.replace(/\D/g, ""))}
          inputMode="numeric"
          maxLength={4}
        />
      </FieldGrid>

      <FieldGrid>
        <Select
          label={isIndonesian ? "Bulan Kedaluwarsa" : "Expiry month"}
          options={monthOptions}
          value={expMonth}
          onChange={(event) => onExpMonthChange(event.target.value)}
        />
        <TextInput
          label={isIndonesian ? "Tahun Kedaluwarsa" : "Expiry year"}
          value={expYear}
          onChange={(event) => onExpYearChange(event.target.value.replace(/\D/g, ""))}
          inputMode="numeric"
          maxLength={4}
          placeholder="2029"
        />
      </FieldGrid>
    </>
  );
};

/* -------------------------------------------------------------------------- */
/*  Identity                                                                  */
/* -------------------------------------------------------------------------- */

export interface IdentityFormValues {
  title: string;
  firstName: string;
  middleName: string;
  lastName: string;
  company: string;
  email: string;
  phone: string;
  address1: string;
  address2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  ssn: string;
  passportNumber: string;
  licenseNumber: string;
}

export interface IdentityFormProps {
  values: IdentityFormValues;
  onChange: (patch: Partial<IdentityFormValues>) => void;
}

export const IdentityForm: React.FC<IdentityFormProps> = ({ values, onChange }) => {
  const { t, isIndonesian } = useTranslation();

  return (
    <>
      <FieldGrid>
        <Select
          label={isIndonesian ? "Gelar / Sapaan" : "Title"}
          options={salutationOptions}
          value={values.title}
          onChange={(event) => onChange({ title: event.target.value })}
        />
        <TextInput
          label={isIndonesian ? "Nama depan" : "First name"}
          value={values.firstName}
          onChange={(event) => onChange({ firstName: event.target.value })}
          autoComplete="given-name"
        />
      </FieldGrid>

      <FieldGrid>
        <TextInput
          label={isIndonesian ? "Nama tengah" : "Middle name"}
          value={values.middleName}
          onChange={(event) => onChange({ middleName: event.target.value })}
          autoComplete="additional-name"
        />
        <TextInput
          label={isIndonesian ? "Nama belakang" : "Last name"}
          value={values.lastName}
          onChange={(event) => onChange({ lastName: event.target.value })}
          autoComplete="family-name"
        />
      </FieldGrid>

      <TextInput
        label={t.item.company}
        value={values.company}
        onChange={(event) => onChange({ company: event.target.value })}
        autoComplete="organization"
      />

      <FieldGrid>
        <TextInput
          label={t.item.email}
          type="email"
          value={values.email}
          onChange={(event) => onChange({ email: event.target.value })}
          autoComplete="email"
        />
        <TextInput
          label={t.item.phone}
          type="tel"
          value={values.phone}
          onChange={(event) => onChange({ phone: event.target.value })}
          autoComplete="tel"
        />
      </FieldGrid>

      <TextInput
        label={isIndonesian ? "Baris alamat 1" : "Address line 1"}
        value={values.address1}
        onChange={(event) => onChange({ address1: event.target.value })}
        autoComplete="address-line1"
      />
      <TextInput
        label={isIndonesian ? "Baris alamat 2" : "Address line 2"}
        value={values.address2}
        onChange={(event) => onChange({ address2: event.target.value })}
        autoComplete="address-line2"
      />

      <FieldGrid>
        <TextInput
          label={isIndonesian ? "Kota" : "City"}
          value={values.city}
          onChange={(event) => onChange({ city: event.target.value })}
          autoComplete="address-level2"
        />
        <TextInput
          label={isIndonesian ? "Provinsi / Wilayah" : "State / Province"}
          value={values.state}
          onChange={(event) => onChange({ state: event.target.value })}
          autoComplete="address-level1"
        />
      </FieldGrid>

      <FieldGrid>
        <TextInput
          label={isIndonesian ? "Kode pos" : "Postal code"}
          value={values.postalCode}
          onChange={(event) => onChange({ postalCode: event.target.value })}
          autoComplete="postal-code"
        />
        <TextInput
          label={isIndonesian ? "Negara" : "Country"}
          value={values.country}
          onChange={(event) => onChange({ country: event.target.value })}
          autoComplete="country-name"
        />
      </FieldGrid>

      <PasswordInput
        label={t.item.ssn}
        copyLabel={t.item.ssn}
        value={values.ssn}
        onChange={(event) => onChange({ ssn: event.target.value })}
      />
      <FieldGrid>
        <PasswordInput
          label={t.item.passportNumber}
          copyLabel={t.item.passportNumber}
          value={values.passportNumber}
          onChange={(event) => onChange({ passportNumber: event.target.value })}
        />
        <PasswordInput
          label={t.item.licenseNumber}
          copyLabel={t.item.licenseNumber}
          value={values.licenseNumber}
          onChange={(event) => onChange({ licenseNumber: event.target.value })}
        />
      </FieldGrid>
    </>
  );
};

/* -------------------------------------------------------------------------- */
/*  Secure Note                                                               */
/* -------------------------------------------------------------------------- */

export interface SecureNoteFormProps {
  notes: string;
  onNotesChange: (value: string) => void;
}

export const SecureNoteForm: React.FC<SecureNoteFormProps> = ({ notes, onNotesChange }) => {
  const { isIndonesian } = useTranslation();

  return (
    <Textarea
      label={isIndonesian ? "Isi catatan" : "Note body"}
      value={notes}
      onChange={(event) => onNotesChange(event.target.value)}
      rows={8}
      placeholder={isIndonesian ? "Tulis catatan terenkripsi kamu di sini..." : "Write your encrypted notes here..."}
      hint={isIndonesian ? "Semua catatan yang dimasukkan dilindungi enkripsi autentikasi sisi-klien." : "Everything entered is protected with client-side authenticated encryption."}
    />
  );
};

/* -------------------------------------------------------------------------- */
/*  Server & SSH Key                                                          */
/* -------------------------------------------------------------------------- */

export interface ServerFormProps {
  hostname?: string;
  onHostnameChange?: (value: string) => void;
  port?: string;
  onPortChange?: (value: string) => void;
  keyType: string;
  onKeyTypeChange: (value: string) => void;
  publicKey: string;
  onPublicKeyChange: (value: string) => void;
  privateKey: string;
  onPrivateKeyChange: (value: string) => void;
  fingerprint: string;
  onFingerprintChange: (value: string) => void;
}

export const ServerForm: React.FC<ServerFormProps> = ({
  hostname = "",
  onHostnameChange,
  port = "22",
  onPortChange,
  keyType,
  onKeyTypeChange,
  publicKey,
  onPublicKeyChange,
  privateKey,
  onPrivateKeyChange,
  fingerprint,
  onFingerprintChange,
}) => {
  const { t } = useTranslation();

  return (
    <>
      <FieldGrid>
        <TextInput
          label={t.item.hostname}
          value={hostname}
          onChange={(event) => onHostnameChange?.(event.target.value)}
          placeholder="192.168.1.100 or server.internal"
        />
        <TextInput
          label={t.item.port}
          value={port}
          onChange={(event) => onPortChange?.(event.target.value)}
          placeholder="22"
        />
      </FieldGrid>

      <Select
        label={t.item.keyType}
        options={keyTypeOptions}
        value={keyType}
        onChange={(event) => onKeyTypeChange(event.target.value)}
      />

      <PasswordInput
        label={t.item.privateKey}
        copyLabel={t.item.privateKey}
        value={privateKey}
        onChange={(event) => onPrivateKeyChange(event.target.value)}
        placeholder="-----BEGIN OPENSSH PRIVATE KEY-----..."
      />

      <Textarea
        label={t.item.publicKey}
        value={publicKey}
        onChange={(event) => onPublicKeyChange(event.target.value)}
        placeholder="ssh-ed25519 AAAAC3NzaC1lZDI1NTE5..."
        rows={3}
      />

      <TextInput
        label={t.item.fingerprint}
        value={fingerprint}
        onChange={(event) => onFingerprintChange(event.target.value)}
        placeholder="SHA256:..."
      />
    </>
  );
};

// Alias for backwards compatibility
export const SshKeyForm = ServerForm;

"use client";

import React from "react";
import { Check, Copy, ExternalLink, Eye, EyeOff } from "lucide-react";

import { cn } from "@/shared/styles/cn";
import {
  formatDateTime,
  groupCardNumber,
  isInsecureUrl,
  maskValue,
  safeHref,
} from "@/shared/format/format";
import { useCopy } from "@/shared/hooks/use-copy";
import { useSensitiveMemoryClearer } from "@/shared/security/use-sensitive-memory-clearer";
import { Badge } from "@/shared/ui/badge/Badge";
import { IconButton } from "@/shared/ui/button/IconButton";
import { StrengthMeter } from "@/shared/ui/input/StrengthMeter";
import { ItemType, FieldType, type VaultItem } from "@/features/vault/model/item";
import { TotpCode, useTotp } from "@/features/vault/components/items/TotpCode";
import { normalizeTotpSecret } from "@/features/vault/crypto/totp";
import { AttachmentList } from "./AttachmentList";

/* -------------------------------------------------------------------------- */
/*  Row primitives                                                            */
/* -------------------------------------------------------------------------- */

function Row({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-1 py-3", className)}>
      <span className="type-label text-muted-foreground">{label}</span>
      <div className="flex min-w-0 items-center gap-2">{children}</div>
    </div>
  );
}

function TextRow({
  label,
  value,
  copyLabel,
  mono,
}: {
  label: string;
  value?: string | null;
  copyLabel?: string;
  mono?: boolean;
}) {
  const { copy, isCopied } = useCopy();
  if (!value?.trim()) return null;

  return (
    <Row label={label}>
      <span
        className={cn(
          "min-w-0 flex-1 whitespace-pre-wrap break-words text-sm",
          mono && "type-secret text-[0.8125rem]",
        )}
      >
        {value}
      </span>
      {copyLabel ? (
        <IconButton
          size="sm"
          label={isCopied(copyLabel) ? "Copied" : `Copy ${copyLabel.toLocaleLowerCase()}`}
          onClick={() => void copy(value, { label: copyLabel })}
        >
          {isCopied(copyLabel) ? <Check className="text-primary" /> : <Copy />}
        </IconButton>
      ) : null}
    </Row>
  );
}

function SecretRow({
  label,
  value,
  copyLabel,
  format,
}: {
  label: string;
  value?: string | null;
  copyLabel: string;
  /** Optional display transform applied only when revealed. */
  format?: (value: string) => string;
}) {
  const [visible, setVisible] = React.useState(false);
  const { copy, isCopied } = useCopy();
  useSensitiveMemoryClearer(React.useCallback(() => setVisible(false), []));
  if (!value?.trim()) return null;

  return (
    <Row label={label}>
      <span className="type-secret min-w-0 flex-1 break-all text-[0.8125rem]">
        {visible ? (format ? format(value) : value) : maskValue(value)}
      </span>
      <IconButton
        size="sm"
        label={visible ? `Hide ${copyLabel.toLocaleLowerCase()}` : `Show ${copyLabel.toLocaleLowerCase()}`}
        onClick={() => setVisible((prev) => !prev)}
      >
        {visible ? <EyeOff /> : <Eye />}
      </IconButton>
      <IconButton
        size="sm"
        label={isCopied(copyLabel) ? "Copied" : `Copy ${copyLabel.toLocaleLowerCase()}`}
        onClick={() => void copy(value, { label: copyLabel })}
      >
        {isCopied(copyLabel) ? <Check className="text-primary" /> : <Copy />}
      </IconButton>
    </Row>
  );
}

function Section({
  title,
  children,
}: {
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col border-b border-border py-1 last:border-b-0">
      {title ? (
        <h3 className="m-0 pb-1 pt-3 text-[0.6875rem] font-semibold uppercase tracking-wider text-muted-foreground">
          {title}
        </h3>
      ) : null}
      <div className="flex flex-col divide-y divide-border/60">{children}</div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Main reader                                                               */
/* -------------------------------------------------------------------------- */

import { useTranslation } from "@/shared/i18n";

export interface ItemDetailsProps {
  item?: VaultItem;
  cipher?: VaultItem; // Compatibility alias
  folderName?: string;
  isManagingAttachments?: boolean;
  onUploadAttachments?: (files: File[]) => void;
  onDownloadAttachment: (attachmentId: string) => void;
  onDeleteAttachment?: (attachmentId: string) => void;
}

export const ItemDetails: React.FC<ItemDetailsProps> = ({
  item: propItem,
  cipher: propCipher,
  folderName,
  isManagingAttachments,
  onUploadAttachments,
  onDownloadAttachment,
  onDeleteAttachment,
}) => {
  const item = propItem || propCipher;
  const { t, isIndonesian } = useTranslation();
  const { copy, isCopied } = useCopy();
  const totpSecret = item?.login?.totp?.trim() ? normalizeTotpSecret(item.login.totp) : null;
  const currentTotp = useTotp(totpSecret);

  if (!item) return null;

  const fields = item.fields ?? [];

  return (
    <div className="flex flex-col gap-4">
      {folderName ? (
        <div className="flex items-center gap-2 pt-1">
          <Badge tone="neutral" size="sm">
            {folderName}
          </Badge>
        </div>
      ) : null}

      {item.type === ItemType.Login ? (
        <>
          <Section>
            <TextRow label={t.item.username} value={item.login?.username} copyLabel={t.item.username} />
            {item.login?.password ? (
              <Row label={t.item.password}>
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <SecretRow
                    label=""
                    value={item.login.password}
                    copyLabel={t.item.password}
                  />
                  <StrengthMeter value={item.login.password} />
                </div>
              </Row>
            ) : null}
            {item.login?.totp?.trim() ? (
              <Row label={isIndonesian ? "Kode Verifikasi TOTP" : "One-time code"}>
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <TotpCode
                    code={currentTotp.code}
                    progressPercent={currentTotp.progressPercent}
                    secondsRemaining={currentTotp.secondsRemaining}
                  />
                </div>
                <IconButton
                  size="sm"
                  label={
                    isCopied(isIndonesian ? "Kode verifikasi" : "One-time code")
                      ? (isIndonesian ? "Tersalin" : "Copied")
                      : `${isIndonesian ? "Salin" : "Copy"} ${(isIndonesian ? "Kode verifikasi" : "one-time code").toLocaleLowerCase()}`
                  }
                  onClick={() =>
                    void copy(currentTotp.code, {
                      label: isIndonesian ? "Kode verifikasi" : "One-time code",
                    })
                  }
                >
                  {isCopied(isIndonesian ? "Kode verifikasi" : "One-time code") ? (
                    <Check className="text-primary" />
                  ) : (
                    <Copy />
                  )}
                </IconButton>
              </Row>
            ) : null}
            <SecretRow
              label="Authenticator key"
              value={totpSecret}
              copyLabel="Authenticator key"
            />
          </Section>

          {item.login?.uris?.length ? (
            <Section title={t.item.websites}>
              {item.login.uris.map((uri, index) => {
                const target = safeHref(uri.uri);
                const insecure = isInsecureUrl(uri.uri);
                return (
                  <Row key={uri.id ?? index} label={isIndonesian ? `Situs web ${index + 1}` : `Website ${index + 1}`}>
                    <span className="min-w-0 flex-1 truncate text-sm">
                      {target ? (
                        <a
                          href={target}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="text-primary underline-offset-4 hover:underline"
                        >
                          {uri.uri}
                        </a>
                      ) : (
                        uri.uri
                      )}
                    </span>
                    {insecure ? (
                      <Badge tone="warning" size="sm" title={isIndonesian ? "Situs ini menggunakan HTTP tanpa enkripsi" : "This website uses unencrypted HTTP"}>
                        HTTP
                      </Badge>
                    ) : null}
                    {target ? (
                      <IconButton
                        size="sm"
                        label={isIndonesian ? `Buka ${uri.uri}` : `Open ${uri.uri}`}
                        onClick={() => window.open(target, "_blank", "noreferrer,noopener")}
                      >
                        <ExternalLink />
                      </IconButton>
                    ) : null}
                  </Row>
                );
              })}
            </Section>
          ) : null}
        </>
      ) : null}

      {item.type === ItemType.Card ? (
        <Section>
          <TextRow label={t.item.cardholderName} value={item.card?.cardholderName} copyLabel={t.item.cardholderName} />
          <SecretRow
            label={t.item.cardNumber}
            value={item.card?.number}
            copyLabel={t.item.cardNumber}
            format={groupCardNumber}
          />
          <TextRow label={t.item.brand} value={item.card?.brand} />
          <TextRow
            label={isIndonesian ? "Kedaluwarsa" : "Expires"}
            value={
              item.card?.expMonth && item.card?.expYear
                ? `${item.card.expMonth} / ${item.card.expYear}`
                : undefined
            }
          />
          <SecretRow label={t.item.securityCode} value={item.card?.code} copyLabel={t.item.securityCode} />
        </Section>
      ) : null}

      {item.type === ItemType.Identity ? (
        <>
          <Section title={isIndonesian ? "Data Pribadi" : "Personal"}>
            <TextRow
              label={t.item.name}
              value={[item.identity?.title, item.identity?.firstName, item.identity?.middleName, item.identity?.lastName]
                .filter(Boolean)
                .join(" ")}
              copyLabel={isIndonesian ? "Nama lengkap" : "Full name"}
            />
            <TextRow label={t.item.username} value={item.identity?.username} copyLabel={t.item.username} />
            <TextRow label={t.item.company} value={item.identity?.company} />
            <TextRow label={t.item.email} value={item.identity?.email} copyLabel={t.item.email} />
            <TextRow label={t.item.phone} value={item.identity?.phone} copyLabel={t.item.phone} />
          </Section>

          <Section title={isIndonesian ? "Alamat" : "Address"}>
            <TextRow
              label={isIndonesian ? "Alamat Lengkap" : "Address"}
              value={[
                item.identity?.address1,
                item.identity?.address2,
                [item.identity?.city, item.identity?.state, item.identity?.postalCode]
                  .filter(Boolean)
                  .join(", "),
                item.identity?.country,
              ]
                .filter(Boolean)
                .join("\n")}
              copyLabel={isIndonesian ? "Alamat" : "Address"}
            />
          </Section>

          <Section title={isIndonesian ? "Dokumen Identitas" : "Documents"}>
            <SecretRow
              label={t.item.passportNumber}
              value={item.identity?.passportNumber}
              copyLabel={t.item.passportNumber}
            />
            <SecretRow
              label={t.item.licenseNumber}
              value={item.identity?.licenseNumber}
              copyLabel={t.item.licenseNumber}
            />
            <SecretRow
              label={t.item.ssn}
              value={item.identity?.ssn}
              copyLabel={t.item.ssn}
            />
          </Section>
        </>
      ) : null}

      {item.type === ItemType.Server ? (
        <Section>
          {item.server?.hostname ? (
            <TextRow label={t.item.hostname} value={item.server.hostname} copyLabel={t.item.hostname} mono />
          ) : null}
          {item.server?.port ? (
            <TextRow label={t.item.port} value={item.server.port} copyLabel={t.item.port} />
          ) : null}
          <TextRow label={t.item.keyType} value={(item.server?.keyType || item.sshKey?.keyType)?.toUpperCase()} />
          <SecretRow
            label={t.item.privateKey}
            value={item.server?.privateKey || item.sshKey?.privateKey}
            copyLabel={t.item.privateKey}
          />
          <TextRow
            label={t.item.publicKey}
            value={item.server?.publicKey || item.sshKey?.publicKey}
            copyLabel={t.item.publicKey}
            mono
          />
          <TextRow
            label={t.item.fingerprint}
            value={item.server?.fingerprint || item.sshKey?.fingerprint}
            copyLabel={t.item.fingerprint}
            mono
          />
        </Section>
      ) : null}

      {fields.length > 0 ? (
        <Section title={t.item.customFields}>
          {fields.map((field, index) =>
            field.type === FieldType.Boolean ? (
              <Row key={field.id ?? index} label={field.name || (isIndonesian ? "Bidang" : "Field")}>
                <Badge tone={field.value === "true" ? "primary" : "neutral"}>
                  {field.value === "true" ? (isIndonesian ? "Ya" : "Yes") : (isIndonesian ? "Tidak" : "No")}
                </Badge>
              </Row>
            ) : field.type === FieldType.Hidden ? (
              <SecretRow
                key={field.id ?? index}
                label={field.name || (isIndonesian ? "Bidang" : "Field")}
                value={field.value}
                copyLabel={field.name || (isIndonesian ? "Nilai" : "Value")}
              />
            ) : (
              <TextRow
                key={field.id ?? index}
                label={field.name || (isIndonesian ? "Bidang" : "Field")}
                value={field.value}
                copyLabel={field.name || (isIndonesian ? "Nilai" : "Value")}
              />
            ),
          )}
        </Section>
      ) : null}

      {item.notes?.trim() ? (
        <Section title={t.item.notes}>
          <div className="flex flex-col gap-2 py-3">
            <p className="m-0 whitespace-pre-wrap text-pretty text-sm leading-6">{item.notes}</p>
          </div>
        </Section>
      ) : null}

      <Section title={t.item.attachments}>
        <div className="py-3">
          <AttachmentList
            attachments={item.attachments ?? []}
            busy={isManagingAttachments}
            onUpload={onUploadAttachments}
            onDownload={onDownloadAttachment}
            onDelete={onDeleteAttachment}
          />
        </div>
      </Section>

      <p className="m-0 border-t border-border pt-4 text-[0.75rem] leading-5 text-muted-foreground">
        {item.creationDate ? <>{isIndonesian ? "Dibuat pada " : "Created "}{formatDateTime(item.creationDate)}</> : null}
        {item.creationDate && item.revisionDate ? <br /> : null}
        {item.revisionDate ? <>{isIndonesian ? "Terakhir diperbarui " : "Last updated "}{formatDateTime(item.revisionDate)}</> : null}
      </p>
    </div>
  );
};

// Aliases for compatibility
export const CipherDetails = ItemDetails;

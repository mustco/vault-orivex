"use client";

import React, { useState } from "react";
import { Check, Copy, History, RefreshCw, Trash2 } from "lucide-react";

import { cn } from "@/shared/styles/cn";
import { formatDateTime } from "@/shared/format/format";
import { useCopy } from "@/shared/hooks/use-copy";
import { PageBody, PageHeader, Panel } from "@/shared/ui/page/PageFrame";
import { Button } from "@/shared/ui/button/Button";
import { IconButton } from "@/shared/ui/button/IconButton";
import { Checkbox } from "@/shared/ui/toggle/Checkbox";
import { EmptyState } from "@/shared/ui/empty-state/EmptyState";
import { Field } from "@/shared/ui/input/Field";
import { TextInput } from "@/shared/ui/input/TextInput";
import { StrengthMeter } from "@/shared/ui/input/StrengthMeter";
import { Select } from "@/shared/ui/select/Select";
import { ConfirmationDialog } from "@/shared/ui/modal/ConfirmationDialog";
import { toast } from "@/shared/ui/toast/Toast";
import { useGeneratorStore } from "@/features/generator/api/generator";
import type { UsernameGeneratorOptions, UsernameGeneratorType } from "@/features/generator/services/password-generator";

const forwarderOptions = [
  { value: "simplelogin", label: "SimpleLogin (@simplelogin.com)" },
  { value: "anonaddy", label: "Addy.io / AnonAddy (@anonaddy.com)" },
  { value: "duckduckgo", label: "DuckDuckGo (@duck.com)" },
  { value: "firefox", label: "Firefox Relay (@mozmail.com)" },
];

const isGeneratorType = (value: string): value is "password" | "passphrase" | "username" =>
  value === "password" || value === "passphrase" || value === "username";

const isUsernameType = (value: string): value is UsernameGeneratorType =>
  value === "word" || value === "subaddress" || value === "catchall" || value === "forwarded";

const isForwarderService = (
  value: string,
): value is NonNullable<UsernameGeneratorOptions["forwarderService"]> =>
  value === "simplelogin" || value === "anonaddy" || value === "duckduckgo" || value === "firefox";

import { useTranslation } from "@/shared/i18n";

export const CredentialGenerator: React.FC = () => {
  const {
    generatorType,
    setGeneratorType,
    passwordOptions,
    updatePasswordOptions,
    passphraseOptions,
    updatePassphraseOptions,
    usernameOptions,
    updateUsernameOptions,
    generatedValue,
    regenerate,
    history,
    clearHistory,
  } = useGeneratorStore();

  const { copy, isCopied } = useCopy();
  const [confirmClear, setConfirmClear] = useState(false);
  const { t, isIndonesian } = useTranslation();

  const modeOptions = [
    { value: "password", label: t.generator.password },
    { value: "passphrase", label: t.generator.passphrase },
    { value: "username", label: t.generator.username },
  ];

  const separatorOptions = [
    { value: "-", label: isIndonesian ? "Tanda hubung ( - )" : "Hyphen ( - )" },
    { value: " ", label: isIndonesian ? "Spasi (   )" : "Space (   )" },
    { value: ".", label: isIndonesian ? "Titik ( . )" : "Period ( . )" },
    { value: "_", label: isIndonesian ? "Garis bawah ( _ )" : "Underscore ( _ )" },
    { value: ",", label: isIndonesian ? "Koma ( , )" : "Comma ( , )" },
  ];

  const usernameTypeOptions = [
    { value: "word", label: isIndonesian ? "Kata acak" : "Random words" },
    { value: "subaddress", label: isIndonesian ? "Email plus-addressed" : "Plus-addressed email" },
    { value: "catchall", label: isIndonesian ? "Domain email catch-all" : "Catch-all email domain" },
    { value: "forwarded", label: isIndonesian ? "Alias email forwarder" : "Forwarded email alias" },
  ];

  const modeLabels: Record<string, string> = {
    password: t.generator.password,
    passphrase: t.generator.passphrase,
    username: t.generator.username,
  };

  return (
    <PageBody>
      <PageHeader
        eyebrow={t.nav.tools}
        title={t.generator.generatorTitle}
        description={t.generator.generatorSubtitle}
      />

      <Panel>
        <div className="flex flex-col gap-5">
          {/* Output */}
          <div className="flex flex-col gap-3">
            <div className="flex items-stretch gap-2">
              <output
                aria-live="polite"
                aria-label="Generated value"
                className="type-secret flex min-h-14 flex-1 items-center break-all rounded-lg border border-border bg-elevated px-3.5 py-3 text-[0.9375rem] leading-6 text-foreground"
              >
                {generatedValue}
              </output>
              <div className="flex flex-col gap-1.5">
                <IconButton variant="outline" label={t.generator.regenerate} onClick={regenerate}>
                  <RefreshCw />
                </IconButton>
                <IconButton
                  variant="outline"
                  label={isCopied("generated") ? (isIndonesian ? "Disalin" : "Copied") : (isIndonesian ? "Salin nilai" : "Copy value")}
                  onClick={() =>
                    void copy(generatedValue, { key: "generated", label: "Generated value" })
                  }
                >
                  {isCopied("generated") ? <Check className="text-primary" /> : <Copy />}
                </IconButton>
              </div>
            </div>

            {generatorType === "username" ? null : <StrengthMeter value={generatedValue} showHints />}
          </div>

          {/* Recipe */}
          <div className="flex flex-col gap-5 border-t border-border pt-5">
            <Select
              label={t.item.type}
              options={modeOptions}
              value={generatorType}
              onChange={(event) => {
                if (isGeneratorType(event.target.value)) setGeneratorType(event.target.value);
              }}
            />

            {generatorType === "password" ? (
              <>
                <Field
                  label={t.generator.length}
                  htmlFor="gen-length"
                  action={
                    <span className="type-secret text-[0.8125rem] tabular-nums text-foreground">
                      {passwordOptions.length}
                    </span>
                  }
                >
                  <input
                    id="gen-length"
                    type="range"
                    min={5}
                    max={128}
                    value={passwordOptions.length}
                    onChange={(event) =>
                      updatePasswordOptions({ length: Number.parseInt(event.target.value, 10) })
                    }
                    className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-muted accent-primary outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
                  />
                </Field>

                <fieldset className="m-0 flex flex-col gap-2.5 border-0 p-0">
                  <legend className="type-label mb-1 text-muted-foreground">
                    {isIndonesian ? "Karakter yang digunakan" : "Character sets"}
                  </legend>
                  <CharacterSetRow
                    label={t.generator.uppercase}
                    sample="A–Z"
                    checked={passwordOptions.uppercase}
                    onChange={(uppercase) => updatePasswordOptions({ uppercase })}
                  />
                  <CharacterSetRow
                    label={t.generator.lowercase}
                    sample="a–z"
                    checked={passwordOptions.lowercase}
                    onChange={(lowercase) => updatePasswordOptions({ lowercase })}
                  />
                  <CharacterSetRow
                    label={t.generator.numbers}
                    sample="0–9"
                    checked={passwordOptions.numbers}
                    onChange={(numbers) => updatePasswordOptions({ numbers })}
                  />
                  <CharacterSetRow
                    label={t.generator.special}
                    sample="!@#$"
                    checked={passwordOptions.special}
                    onChange={(special) => updatePasswordOptions({ special })}
                  />
                  <CharacterSetRow
                    label={t.generator.avoidAmbiguous}
                    sample="il1Lo0O"
                    checked={passwordOptions.avoidAmbiguous}
                    onChange={(avoidAmbiguous) => updatePasswordOptions({ avoidAmbiguous })}
                  />
                </fieldset>

                <div className="grid gap-4 sm:grid-cols-2">
                  <TextInput
                    label={t.generator.minNumbers}
                    type="number"
                    min={0}
                    max={10}
                    disabled={!passwordOptions.numbers}
                    value={passwordOptions.minNumbers}
                    onChange={(event) =>
                      updatePasswordOptions({
                        minNumbers: Number.parseInt(event.target.value, 10) || 0,
                      })
                    }
                  />
                  <TextInput
                    label={t.generator.minSpecial}
                    type="number"
                    min={0}
                    max={10}
                    disabled={!passwordOptions.special}
                    value={passwordOptions.minSpecial}
                    onChange={(event) =>
                      updatePasswordOptions({
                        minSpecial: Number.parseInt(event.target.value, 10) || 0,
                      })
                    }
                  />
                </div>
              </>
            ) : null}

            {generatorType === "passphrase" ? (
              <>
                <Field
                  label={t.generator.wordCount}
                  htmlFor="gen-words"
                  action={
                    <span className="type-secret text-[0.8125rem] tabular-nums text-foreground">
                      {passphraseOptions.wordCount}
                    </span>
                  }
                >
                  <input
                    id="gen-words"
                    type="range"
                    min={3}
                    max={20}
                    value={passphraseOptions.wordCount}
                    onChange={(event) =>
                      updatePassphraseOptions({
                        wordCount: Number.parseInt(event.target.value, 10),
                      })
                    }
                    className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-muted accent-primary outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
                  />
                </Field>

                <Select
                  label={t.generator.wordSeparator}
                  options={separatorOptions}
                  value={passphraseOptions.separator}
                  onChange={(event) => updatePassphraseOptions({ separator: event.target.value })}
                />

                <div className="flex flex-col gap-2.5">
                  <Checkbox
                    checked={passphraseOptions.capitalize}
                    onChange={(capitalize) => updatePassphraseOptions({ capitalize })}
                    label={t.generator.capitalize}
                  />
                  <Checkbox
                    checked={passphraseOptions.includeNumber}
                    onChange={(includeNumber) => updatePassphraseOptions({ includeNumber })}
                    label={t.generator.includeNumber}
                  />
                </div>
              </>
            ) : null}

            {generatorType === "username" ? (
              <>
                <Select
                  label={isIndonesian ? "Gaya" : "Style"}
                  options={usernameTypeOptions}
                  value={usernameOptions.type}
                  onChange={(event) => {
                    if (isUsernameType(event.target.value)) {
                      updateUsernameOptions({ type: event.target.value });
                    }
                  }}
                />

                {usernameOptions.type === "subaddress" ? (
                  <TextInput
                    label={isIndonesian ? "Alamat email dasar" : "Base email address"}
                    value={usernameOptions.baseEmail || ""}
                    onChange={(event) => updateUsernameOptions({ baseEmail: event.target.value })}
                    placeholder="you@example.com"
                    helperText={isIndonesian ? "Sufiks plus ditambahkan sebelum simbol @ sehingga email tetap masuk ke inbox." : "A plus-suffix is added before the @ so mail still reaches this inbox."}
                  />
                ) : null}

                {usernameOptions.type === "catchall" ? (
                  <TextInput
                    label={isIndonesian ? "Domain kustom" : "Custom domain"}
                    value={usernameOptions.domain || ""}
                    onChange={(event) => updateUsernameOptions({ domain: event.target.value })}
                    placeholder="mycompany.com"
                  />
                ) : null}

                {usernameOptions.type === "forwarded" ? (
                  <Select
                    label={isIndonesian ? "Layanan forwarder" : "Forwarding service"}
                    options={forwarderOptions}
                    value={usernameOptions.forwarderService || "simplelogin"}
                    onChange={(event) => {
                      if (isForwarderService(event.target.value)) {
                        updateUsernameOptions({ forwarderService: event.target.value });
                      }
                    }}
                  />
                ) : null}

                <Checkbox
                  checked={usernameOptions.includeDigits ?? true}
                  onChange={(includeDigits) => updateUsernameOptions({ includeDigits })}
                  label={isIndonesian ? "Sertakan digit acak" : "Include random digits"}
                />
              </>
            ) : null}
          </div>
        </div>
      </Panel>

      <Panel
        title={t.generator.historyTitle}
        description={t.generator.historySubtitle}
        flush
        actions={
          history.length ? (
            <Button
              variant="ghost"
              size="sm"
              startIcon={<Trash2 aria-hidden="true" />}
              onClick={() => setConfirmClear(true)}
            >
              {t.generator.clearHistory}
            </Button>
          ) : null
        }
      >
        {history.length === 0 ? (
          <EmptyState
            icon={History}
            title={t.generator.emptyHistoryTitle}
            description={t.generator.emptyHistoryBody}
          />
        ) : (
          <ul className="m-0 flex list-none flex-col divide-y divide-border p-0">
            {history.map((entry) => (
              <li
                key={entry.id}
                className="flex items-center gap-3 px-5 py-3 transition-colors duration-150 hover:bg-surface"
              >
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <code className="type-secret truncate text-[0.8125rem]">{entry.value}</code>
                  <span className="text-[0.6875rem] text-muted-foreground">
                    {modeLabels[entry.type] ?? entry.type} · {formatDateTime(entry.date)}
                  </span>
                </div>
                <IconButton
                  label={isCopied(entry.id) ? (isIndonesian ? "Disalin" : "Copied") : (isIndonesian ? "Salin nilai" : "Copy value")}
                  onClick={() => void copy(entry.value, { key: entry.id, label: "Value" })}
                >
                  {isCopied(entry.id) ? <Check className="text-primary" /> : <Copy />}
                </IconButton>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <ConfirmationDialog
        isOpen={confirmClear}
        onClose={() => setConfirmClear(false)}
        onConfirm={() => {
          clearHistory();
          setConfirmClear(false);
          toast.success(isIndonesian ? "Riwayat generator berhasil dibersihkan" : "Generator history cleared");
        }}
        tone="danger"
        title={isIndonesian ? "Hapus riwayat generator?" : "Clear generated history?"}
        body={isIndonesian ? "Daftar nilai acak yang baru saja dibuat akan dibuang. Item yang sudah tersimpan di brankas tidak akan terpengaruh." : "The list of recently generated values is discarded. Items already saved to the vault are unaffected."}
        confirmLabel={t.generator.clearHistory}
        cancelLabel={t.common.cancel}
      />
    </PageBody>
  );
};

function CharacterSetRow({
  label,
  sample,
  checked,
  onChange,
}: {
  label: string;
  sample: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className={cn("flex cursor-pointer items-center gap-2.5 text-[0.8125rem]")}>
      <Checkbox checked={checked} onChange={onChange} aria-label={label} />
      <span className="flex-1">{label}</span>
      <span className="type-secret text-[0.75rem] text-muted-foreground">{sample}</span>
    </label>
  );
}

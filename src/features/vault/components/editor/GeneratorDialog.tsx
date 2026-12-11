"use client";

import React from "react";
import { Check, Copy, RefreshCw } from "lucide-react";

import { useCopy } from "@/shared/hooks/use-copy";
import { useRetainedValue } from "@/shared/ui/overlay";
import { Button } from "@/shared/ui/button/Button";
import { IconButton } from "@/shared/ui/button/IconButton";
import { Checkbox } from "@/shared/ui/toggle/Checkbox";
import { Dialog } from "@/shared/ui/modal/Dialog";
import { Field } from "@/shared/ui/input/Field";
import { Select } from "@/shared/ui/select/Select";
import { StrengthMeter } from "@/shared/ui/input/StrengthMeter";
import { useGeneratorStore } from "@/features/generator/api/generator";

import { useTranslation } from "@/shared/i18n";

export interface GeneratorDialogProps {
  isOpen: boolean;
  target: "password" | "username" | null;
  onClose: () => void;
  onUse: (value: string) => void;
}

export const GeneratorDialog: React.FC<GeneratorDialogProps> = ({
  isOpen,
  target,
  onClose,
  onUse,
}) => {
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
  } = useGeneratorStore();
  const { copy, isCopied } = useCopy();
  const { t, isIndonesian } = useTranslation();

  const modeOptions = [
    { value: "password", label: t.generator.password },
    { value: "passphrase", label: t.generator.passphrase },
  ];

  const usernameStyleOptions = [
    { value: "word", label: isIndonesian ? "Kata acak" : "Random words" },
    { value: "subaddress", label: isIndonesian ? "Email plus-addressed" : "Plus-addressed email" },
    { value: "catchall", label: isIndonesian ? "Domain email catch-all" : "Catch-all email domain" },
    { value: "forwarded", label: isIndonesian ? "Alias email forwarder" : "Forwarded email alias" },
  ];

  const shownTarget = useRetainedValue(target, isOpen, false);
  const forUsername = shownTarget === "username";

  React.useEffect(() => {
    if (!isOpen || !target) return;
    if (forUsername && generatorType !== "username") setGeneratorType("username");
    if (!forUsername && generatorType === "username") setGeneratorType("password");
  }, [forUsername, generatorType, isOpen, setGeneratorType, target]);

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={forUsername ? t.generator.generateUsername : t.generator.generatePassword}
      subtitle={isIndonesian ? "Sesuaikan parameter, lalu terapkan hasilnya pada item ini." : "Adjust the recipe, then apply the result to this item."}
      size="md"
      footer={
        <div className="flex w-full flex-wrap items-center justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button variant="primary" onClick={() => onUse(generatedValue)}>
            {isIndonesian
              ? `Gunakan ${forUsername ? "username" : "kata sandi"} ini`
              : `Use this ${forUsername ? "username" : "password"}`}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-5">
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
                label={isCopied("generator-dialog") ? (isIndonesian ? "Disalin" : "Copied") : (isIndonesian ? "Salin nilai" : "Copy value")}
                onClick={() =>
                  void copy(generatedValue, { key: "generator-dialog", label: "Generated value" })
                }
              >
                {isCopied("generator-dialog") ? <Check className="text-primary" /> : <Copy />}
              </IconButton>
            </div>
          </div>
          {forUsername ? null : <StrengthMeter value={generatedValue} showHints />}
        </div>

        <div className="flex flex-col gap-4 border-t border-border pt-5">
          {forUsername ? (
            <Select
              label={isIndonesian ? "Gaya" : "Style"}
              options={usernameStyleOptions}
              value={usernameOptions.type}
              onChange={(event) => {
                const next = event.target.value;
                if (
                  next === "word" ||
                  next === "subaddress" ||
                  next === "catchall" ||
                  next === "forwarded"
                ) {
                  updateUsernameOptions({ type: next });
                }
              }}
            />
          ) : (
            <>
              <Select
                label={t.item.type}
                options={modeOptions}
                value={generatorType === "passphrase" ? "passphrase" : "password"}
                onChange={(event) => {
                  if (event.target.value === "passphrase") setGeneratorType("passphrase");
                  else setGeneratorType("password");
                }}
              />

              {generatorType === "passphrase" ? (
                <>
                  <Field
                    label={t.generator.wordCount}
                    htmlFor="dialog-words"
                    action={
                      <span className="type-secret text-[0.8125rem] tabular-nums text-foreground">
                        {passphraseOptions.wordCount}
                      </span>
                    }
                  >
                    <input
                      id="dialog-words"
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
                </>
              ) : (
                <>
                  <Field
                    label={t.generator.length}
                    htmlFor="dialog-length"
                    action={
                      <span className="type-secret text-[0.8125rem] tabular-nums text-foreground">
                        {passwordOptions.length}
                      </span>
                    }
                  >
                    <input
                      id="dialog-length"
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
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <Checkbox
                      checked={passwordOptions.uppercase}
                      onChange={(uppercase) => updatePasswordOptions({ uppercase })}
                      label={t.generator.uppercase}
                    />
                    <Checkbox
                      checked={passwordOptions.lowercase}
                      onChange={(lowercase) => updatePasswordOptions({ lowercase })}
                      label={t.generator.lowercase}
                    />
                    <Checkbox
                      checked={passwordOptions.numbers}
                      onChange={(numbers) => updatePasswordOptions({ numbers })}
                      label={t.generator.numbers}
                    />
                    <Checkbox
                      checked={passwordOptions.special}
                      onChange={(special) => updatePasswordOptions({ special })}
                      label={t.generator.special}
                    />
                  </div>
                  <Checkbox
                    checked={passwordOptions.avoidAmbiguous}
                    onChange={(avoidAmbiguous) => updatePasswordOptions({ avoidAmbiguous })}
                    label={t.generator.avoidAmbiguous}
                    description={isIndonesian ? "Melewatkan karakter serupa seperti l, 1, I, o, 0 dan O." : "Skips lookalikes such as l, 1, I, o, 0 and O."}
                  />
                </>
              )}
            </>
          )}
        </div>
      </div>
    </Dialog>
  );
};

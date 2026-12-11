"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Star, Trash2, X } from "lucide-react";

import { generateUuid } from "@/shared/identity/identifiers";
import { getUserFacingErrorMessage } from "@/shared/errors/user-facing-error";
import { itemTypeMeta, itemTypeOrder, staticFilters } from "@/features/vault/model/item-helpers";
import { normalizeTotpSecret } from "@/features/vault/crypto/totp";
import { useVaultStore } from "@/features/vault/state/vault-store";
import { useTranslation } from "@/shared/i18n";
import { useSensitiveMemoryClearer } from "@/shared/security/use-sensitive-memory-clearer";
import {
  ItemType,
  type ItemCustomField,
  type ItemUri,
  type VaultItem,
} from "@/features/vault/model/item";
import { Button } from "@/shared/ui/button/Button";
import { IconButton } from "@/shared/ui/button/IconButton";
import { Drawer } from "@/shared/ui/modal/Drawer";
import { ConfirmationDialog } from "@/shared/ui/modal/ConfirmationDialog";
import { Field } from "@/shared/ui/input/Field";
import { TextInput } from "@/shared/ui/input/TextInput";
import { Textarea } from "@/shared/ui/input/Textarea";
import { Select } from "@/shared/ui/select/Select";
import { toast } from "@/shared/ui/toast/Toast";
import { ItemTypeIcon } from "@/features/vault/components/items/ItemTypeIcon";
import { AttachmentList } from "./AttachmentList";
import { CustomFieldsEditor } from "./CustomFieldsEditor";
import { GeneratorDialog } from "./GeneratorDialog";
import {
  CardForm,
  IdentityForm,
  LoginForm,
  SecureNoteForm,
  ServerForm,
  type IdentityFormValues,
} from "./ItemTypeForms";


const emptyIdentity: IdentityFormValues = {
  title: "",
  firstName: "",
  middleName: "",
  lastName: "",
  company: "",
  email: "",
  phone: "",
  address1: "",
  address2: "",
  city: "",
  state: "",
  postalCode: "",
  country: "",
  ssn: "",
  passportNumber: "",
  licenseNumber: "",
};

function identityFrom(item?: VaultItem): IdentityFormValues {
  if (!item?.identity) return emptyIdentity;
  const identity = item.identity;
  return {
    title: identity.title || "",
    firstName: identity.firstName || "",
    middleName: identity.middleName || "",
    lastName: identity.lastName || "",
    company: identity.company || "",
    email: identity.email || "",
    phone: identity.phone || "",
    address1: identity.address1 || "",
    address2: identity.address2 || "",
    city: identity.city || "",
    state: identity.state || "",
    postalCode: identity.postalCode || "",
    country: identity.country || "",
    ssn: identity.ssn || "",
    passportNumber: identity.passportNumber || "",
    licenseNumber: identity.licenseNumber || "",
  };
}

export interface ItemEditorProps {
  open: boolean;
  existing?: VaultItem;
  itemType?: ItemType;
  cipherType?: ItemType; // Compatibility alias
  itemId?: string | null;
  cipherId?: string | null; // Compatibility alias
  onClose: () => void;
  onSaveComplete?: () => void;
  onTrashComplete?: () => void;
  /** Lets browser Back use the same unsaved-changes check as visible controls. */
  registerCloseInterceptor?: (interceptor: () => void) => () => void;
  /** Restores the modal's generic history entry after keeping unsaved edits. */
  onCloseCancelled?: () => void;
}

export const ItemEditor: React.FC<ItemEditorProps> = ({
  open,
  existing,
  itemType,
  cipherType,
  itemId: propItemId,
  cipherId: propCipherId,
  onClose,
  onSaveComplete,
  onTrashComplete,
  registerCloseInterceptor,
  onCloseCancelled,
}) => {
  const itemId = propItemId || propCipherId || null;
  const initialType = existing?.type ?? itemType ?? cipherType ?? ItemType.Login;
  const { t, isIndonesian } = useTranslation();

  const folders = useVaultStore((state) => state.folders);
  const selectedFilter = useVaultStore((state) => state.selectedFilter);
  const saveItem = useVaultStore((state) => state.saveItem);
  const trashItem = useVaultStore((state) => state.trashItem);
  const uploadAttachments = useVaultStore((state) => state.uploadAttachments);
  const downloadAttachment = useVaultStore((state) => state.downloadAttachment);
  const deleteAttachment = useVaultStore((state) => state.deleteAttachment);

  const initialFolderId = React.useMemo(() => {
    if (existing) return existing.folderId || null;
    if (
      selectedFilter &&
      selectedFilter.startsWith("folder-") &&
      selectedFilter !== staticFilters.noFolder
    ) {
      const activeFolderId = selectedFilter.replace("folder-", "");
      if (folders.some((f) => f.id === activeFolderId)) {
        return activeFolderId;
      }
    }
    return null;
  }, [existing, selectedFilter, folders]);

  const [type, setType] = useState<ItemType>(initialType);
  const [name, setName] = useState(existing?.name || "");
  const [folderId, setFolderId] = useState<string | null>(initialFolderId);
  const [favorite, setFavorite] = useState(Boolean(existing?.favorite));
  const [notes, setNotes] = useState(existing?.notes || "");

  const [username, setUsername] = useState(existing?.login?.username || "");
  const [password, setPassword] = useState(existing?.login?.password || "");
  const [totp, setTotp] = useState(() => normalizeTotpSecret(existing?.login?.totp || ""));
  const [uris, setUris] = useState<ItemUri[]>(() =>
    existing
      ? (existing.login?.uris ?? [])
      : [{ id: generateUuid(), uri: "" }],
  );

  const [cardholderName, setCardholderName] = useState(existing?.card?.cardholderName || "");
  const [cardBrand, setCardBrand] = useState(existing?.card?.brand || "Visa");
  const [cardNumber, setCardNumber] = useState(existing?.card?.number || "");
  const [expMonth, setExpMonth] = useState(existing?.card?.expMonth || "");
  const [expYear, setExpYear] = useState(existing?.card?.expYear || "");
  const [cardCode, setCardCode] = useState(existing?.card?.code || "");

  const [identity, setIdentity] = useState<IdentityFormValues>(() => identityFrom(existing));

  const [hostname, setHostname] = useState(existing?.server?.hostname || "");
  const [port, setPort] = useState(existing?.server?.port || "22");
  const [keyType, setKeyType] = useState(existing?.server?.keyType || existing?.sshKey?.keyType || "ed25519");
  const [publicKey, setPublicKey] = useState(existing?.server?.publicKey || existing?.sshKey?.publicKey || "");
  const [privateKey, setPrivateKey] = useState(existing?.server?.privateKey || existing?.sshKey?.privateKey || "");
  const [fingerprint, setFingerprint] = useState(existing?.server?.fingerprint || existing?.sshKey?.fingerprint || "");

  const [fields, setFields] = useState<ItemCustomField[]>(existing?.fields || []);

  const [isDirty, setIsDirty] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [isManagingAttachments, setIsManagingAttachments] = useState(false);
  const [generatorFor, setGeneratorFor] = useState<"password" | "username" | null>(null);

  useSensitiveMemoryClearer(
    useCallback(() => {
      setType(ItemType.Login);
      setName("");
      setFolderId(null);
      setFavorite(false);
      setNotes("");
      setUsername("");
      setPassword("");
      setTotp("");
      setUris([]);
      setCardholderName("");
      setCardBrand("Visa");
      setCardNumber("");
      setExpMonth("");
      setExpYear("");
      setCardCode("");
      setIdentity({ ...emptyIdentity });
      setHostname("");
      setPort("");
      setKeyType("ed25519");
      setPublicKey("");
      setPrivateKey("");
      setFingerprint("");
      setFields([]);
      setIsDirty(false);
      setNameError(null);
      setIsSaving(false);
      setDiscardOpen(false);
      setIsManagingAttachments(false);
      setGeneratorFor(null);
    }, []),
  );

  const getTypeMeta = (itemT: ItemType) => {
    const meta = itemTypeMeta[itemT];
    if (!isIndonesian) return meta;
    switch (itemT) {
      case ItemType.Login:
        return { ...meta, label: "Login", hint: "Username, kata sandi, kode TOTP, dan situs web" };
      case ItemType.Card:
        return { ...meta, label: "Kartu", hint: "Detail kartu pembayaran untuk transaksi lebih cepat" };
      case ItemType.Identity:
        return { ...meta, label: "Identitas", hint: "Nama lengkap, alamat, dan nomor dokumen identitas" };
      case ItemType.SecureNote:
        return { ...meta, label: "Catatan aman", hint: "Catatan teks rahasia yang tersimpan aman di brankas" };
      case ItemType.Server:
        return { ...meta, label: "Server & SSH", hint: "Login server, kunci publik/privat SSH, dan port" };
      default:
        return meta;
    }
  };

  const meta = getTypeMeta(type);

  const track = <T,>(setter: React.Dispatch<React.SetStateAction<T>>) => (val: T | ((prev: T) => T)) => {
    setIsDirty(true);
    setter(val);
  };

  const attemptClose = useCallback(() => {
    if (isDirty) setDiscardOpen(true);
    else onClose();
  }, [isDirty, onClose]);

  useEffect(() => {
    if (!registerCloseInterceptor) return;
    return registerCloseInterceptor(attemptClose);
  }, [attemptClose, registerCloseInterceptor]);

  const handleSave = async () => {
    if (!name.trim()) {
      setNameError(isIndonesian ? "Nama item wajib diisi." : "Item name is required.");
      return;
    }

    setIsSaving(true);
    try {
      const payload: Partial<VaultItem> = {
        id: itemId ?? undefined,
        name: name.trim(),
        type,
        folderId: folderId || null,
        favorite,
        notes: notes.trim() ? notes : null,
        fields,
      };

      if (type === ItemType.Login) {
        payload.login = {
          username: username.trim() || undefined,
          password: password || undefined,
          totp: normalizeTotpSecret(totp) || undefined,
          uris: uris.filter((u) => u.uri.trim().length > 0),
        };
      } else if (type === ItemType.Card) {
        payload.card = {
          cardholderName: cardholderName.trim() || undefined,
          brand: cardBrand || undefined,
          number: cardNumber.replace(/\s+/g, "") || undefined,
          expMonth: expMonth || undefined,
          expYear: expYear || undefined,
          code: cardCode || undefined,
        };
      } else if (type === ItemType.Identity) {
        payload.identity = {
          title: identity.title.trim() || undefined,
          firstName: identity.firstName.trim() || undefined,
          middleName: identity.middleName.trim() || undefined,
          lastName: identity.lastName.trim() || undefined,
          company: identity.company.trim() || undefined,
          email: identity.email.trim() || undefined,
          phone: identity.phone.trim() || undefined,
          address1: identity.address1.trim() || undefined,
          address2: identity.address2.trim() || undefined,
          city: identity.city.trim() || undefined,
          state: identity.state.trim() || undefined,
          postalCode: identity.postalCode.trim() || undefined,
          country: identity.country.trim() || undefined,
          ssn: identity.ssn.trim() || undefined,
          passportNumber: identity.passportNumber.trim() || undefined,
          licenseNumber: identity.licenseNumber.trim() || undefined,
        };
      } else if (type === ItemType.Server) {
        payload.server = {
          hostname: hostname.trim() || undefined,
          port: port.trim() || undefined,
          keyType: keyType || undefined,
          publicKey: publicKey.trim() || undefined,
          privateKey: privateKey.trim() || undefined,
          fingerprint: fingerprint.trim() || undefined,
        };
      }

      await saveItem(payload);
      toast.success(
        itemId
          ? (isIndonesian ? "Perubahan berhasil disimpan" : "Saved changes")
          : (isIndonesian ? "Item baru berhasil dibuat" : "Item created"),
      );
      (onSaveComplete ?? onClose)();
    } catch (error) {
      toast.error(
        getUserFacingErrorMessage(
          error,
          isIndonesian ? "Gagal menyimpan item ini. Coba lagi." : "We could not save this item. Try again.",
        ),
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleTrash = async () => {
    if (!itemId) return;
    setIsSaving(true);
    try {
      await trashItem(itemId);
      toast.success(isIndonesian ? "Item dipindahkan ke sampah" : "Moved item to trash");
      (onTrashComplete ?? onClose)();
    } catch (error) {
      toast.error(
        getUserFacingErrorMessage(
          error,
          isIndonesian ? "Gagal memindahkan item ke sampah. Coba lagi." : "We could not move this item to trash. Try again.",
        ),
      );
    } finally {
      setIsSaving(false);
    }
  };

  const withAttachmentBusy = async (
    action: () => Promise<void>,
    message: string,
    fallback: string,
  ) => {
    setIsManagingAttachments(true);
    try {
      await action();
      toast.success(message);
    } catch (error) {
      toast.error(getUserFacingErrorMessage(error, fallback));
    } finally {
      setIsManagingAttachments(false);
    }
  };

  return (
    <>
      <Drawer
        open={open}
        onClose={attemptClose}
        side="center"
        bare
        ariaLabel={itemId ? t.item.editItem : `${t.common.create} ${meta.label.toLocaleLowerCase()}`}
      >
        <div className="flex min-h-0 flex-1 flex-col">
          <header className="relative flex shrink-0 items-start gap-3 border-b border-border px-4 py-2.5 pr-14 sm:px-5 sm:py-4 sm:pr-5">
            <ItemTypeIcon type={type} size="lg" />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <h2 className="type-title m-0 truncate text-base">
                {itemId ? t.item.editItem : `${isIndonesian ? "Item baru: " : "New "}${meta.label}`}
              </h2>
              <p className="m-0 truncate text-[0.8125rem] text-muted-foreground">{meta.hint}</p>
            </div>
            <div className="flex items-center gap-1">
              <IconButton
                variant="outline"
                size="lg"
                label={favorite ? (isIndonesian ? "Hapus dari favorit" : "Remove from favorites") : (isIndonesian ? "Tandai favorit" : "Mark as favorite")}
                onClick={() => track(setFavorite)(!favorite)}
                className={`sm:h-9 sm:w-9${favorite ? " text-amber-500" : " text-muted-foreground"}`}
              >
                <Star className={favorite ? "fill-current" : undefined} />
              </IconButton>
              <IconButton
                size="lg"
                label={t.common.close}
                tooltip={false}
                className="absolute right-2 top-2.5 z-10 sm:static sm:h-9 sm:w-9"
                onClick={attemptClose}
              >
                <X className="h-8 w-8 sm:h-4 sm:w-4" />
              </IconButton>
            </div>
          </header>

          <form
            id="item-editor-form"
            onSubmit={(event) => {
              event.preventDefault();
              void handleSave();
            }}
            className="flex min-h-0 flex-1 flex-col"
          >
            <div className="scrollbar-quiet min-h-0 flex-1 overflow-y-auto px-5 py-5">
              <div className="flex flex-col gap-4">
                <Select
                  label={t.item.type}
                  options={itemTypeOrder.map((it) => ({ value: String(it), label: getTypeMeta(it).label }))}
                  value={String(type)}
                  onChange={(event) => track(setType)(Number.parseInt(event.target.value, 10) as ItemType)}
                />

                <TextInput
                  label={t.item.name}
                  value={name}
                  error={nameError || undefined}
                  onChange={(event) => {
                    setNameError(null);
                    track(setName)(event.target.value);
                  }}
                  placeholder={meta.placeholder}
                  autoFocus={!itemId}
                />

                <Select
                  label={t.item.folder}
                  options={[
                    { value: "", label: t.item.noFolder },
                    ...folders.map((folder) => ({ value: folder.id, label: folder.name })),
                  ]}
                  value={folderId || ""}
                  onChange={(event) => track(setFolderId)(event.target.value || null)}
                />

                {type === ItemType.Login ? (
                  <LoginForm
                    username={username}
                    onUsernameChange={track(setUsername)}
                    password={password}
                    onPasswordChange={track(setPassword)}
                    totp={totp}
                    onTotpChange={track(setTotp)}
                    uris={uris}
                    onUrisChange={track(setUris)}
                    onOpenGenerator={(target) => setGeneratorFor(target)}
                  />
                ) : null}

                {type === ItemType.Card ? (
                  <CardForm
                    cardholderName={cardholderName}
                    onCardholderNameChange={track(setCardholderName)}
                    cardNumber={cardNumber}
                    onCardNumberChange={track(setCardNumber)}
                    cardBrand={cardBrand}
                    onCardBrandChange={track(setCardBrand)}
                    cardCode={cardCode}
                    onCardCodeChange={track(setCardCode)}
                    expMonth={expMonth}
                    onExpMonthChange={track(setExpMonth)}
                    expYear={expYear}
                    onExpYearChange={track(setExpYear)}
                  />
                ) : null}

                {type === ItemType.Identity ? (
                  <IdentityForm
                    values={identity}
                    onChange={(patch) =>
                      track(setIdentity)({
                        ...identity,
                        ...patch,
                      })
                    }
                  />
                ) : null}

                {type === ItemType.SecureNote ? (
                  <SecureNoteForm notes={notes} onNotesChange={track(setNotes)} />
                ) : null}

                {type === ItemType.Server ? (
                  <ServerForm
                    hostname={hostname}
                    onHostnameChange={track(setHostname)}
                    port={port}
                    onPortChange={track(setPort)}
                    keyType={keyType}
                    onKeyTypeChange={track(setKeyType)}
                    publicKey={publicKey}
                    onPublicKeyChange={track(setPublicKey)}
                    privateKey={privateKey}
                    onPrivateKeyChange={track(setPrivateKey)}
                    fingerprint={fingerprint}
                    onFingerprintChange={track(setFingerprint)}
                  />
                ) : null}

                {type !== ItemType.SecureNote ? (
                  <Textarea
                    label={t.item.notes}
                    value={notes}
                    onChange={(event) => track(setNotes)(event.target.value)}
                    rows={3}
                    placeholder={t.item.notesPlaceholder}
                    optional
                  />
                ) : null}

                <Field label={t.item.customFields} optional>
                  <CustomFieldsEditor fields={fields} onChange={track(setFields)} />
                </Field>

                {itemId ? (
                  <Field label={t.item.attachments} optional>
                    <AttachmentList
                      attachments={existing?.attachments ?? []}
                      busy={isManagingAttachments}
                      onUpload={(files) =>
                        void withAttachmentBusy(
                          () => uploadAttachments(itemId, files),
                          isIndonesian ? "Lampiran berhasil diunggah" : "Attachments uploaded",
                          isIndonesian ? "Gagal mengunggah lampiran. Coba lagi." : "We could not upload the attachments. Try again.",
                        )
                      }
                      onDownload={(attachmentId) =>
                        void withAttachmentBusy(
                          () => downloadAttachment(attachmentId),
                          isIndonesian ? "Lampiran berhasil diunduh" : "Attachment downloaded",
                          isIndonesian ? "Gagal mengunduh lampiran. Coba lagi." : "We could not download this attachment. Try again.",
                        )
                      }
                      onDelete={(attachmentId) =>
                        void withAttachmentBusy(
                          () => deleteAttachment(attachmentId),
                          isIndonesian ? "Lampiran berhasil dihapus" : "Attachment deleted",
                          isIndonesian ? "Gagal menghapus lampiran. Coba lagi." : "We could not delete this attachment. Try again.",
                        )
                      }
                    />
                  </Field>
                ) : null}
              </div>
            </div>

            <footer className="flex shrink-0 items-center justify-between border-t border-border bg-surface px-5 py-3.5">
              {itemId ? (
                <Button
                  type="button"
                  variant="danger-outline"
                  size="md"
                  startIcon={<Trash2 aria-hidden="true" />}
                  loading={isSaving}
                  onClick={handleTrash}
                >
                  {t.common.trash}
                </Button>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2">
                <Button type="button" variant="outline" size="md" onClick={attemptClose}>
                  {t.common.cancel}
                </Button>
                <Button type="submit" variant="primary" size="md" loading={isSaving}>
                  {itemId ? t.common.save : t.item.newItem}
                </Button>
              </div>
            </footer>
          </form>
        </div>
      </Drawer>

      <ConfirmationDialog
        isOpen={discardOpen}
        title={t.common.discardChanges}
        body={t.common.discardBody}
        confirmLabel={t.common.discard}
        cancelLabel={t.common.keepEditing}
        tone="danger"
        onConfirm={() => {
          setDiscardOpen(false);
          onClose();
        }}
        onClose={() => {
          setDiscardOpen(false);
          onCloseCancelled?.();
        }}
      />

      {generatorFor ? (
        <GeneratorDialog
          isOpen={Boolean(generatorFor)}
          target={generatorFor}
          onClose={() => setGeneratorFor(null)}
          onUse={(value: string) => {
            if (generatorFor === "password") track(setPassword)(value);
            if (generatorFor === "username") track(setUsername)(value);
            setGeneratorFor(null);
          }}
        />
      ) : null}
    </>
  );
};

// Aliases for compatibility
export const CipherEditor = ItemEditor;
export type CipherEditorProps = ItemEditorProps;

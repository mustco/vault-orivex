import {
  ItemType,
  FieldType,
  type ItemUri,
  type ItemCustomField,
  type ItemPasswordHistory,
  type ItemLogin,
  type ItemCard,
  type ItemIdentity,
  type ItemSecureNote,
  type ItemServer,
  type ItemAttachment,
  type VaultItem,
} from "./item";

export { ItemType as CipherType, FieldType };

export enum UriMatchType {
  Domain = 0,
  Host = 1,
  StartsWith = 2,
  Exact = 3,
  RegularExpression = 4,
  Never = 5,
}

export type {
  ItemUri as CipherUri,
  ItemCustomField as CipherField,
  ItemPasswordHistory as PasswordHistoryItem,
  ItemLogin as CipherLogin,
  ItemCard as CipherCard,
  ItemIdentity as CipherIdentity,
  ItemSecureNote as CipherSecureNote,
  ItemServer as CipherSshKey,
  ItemAttachment as CipherAttachment,
  VaultItem as CipherView,
};

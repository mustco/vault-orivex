export enum ItemType {
  Login = 1,
  SecureNote = 2,
  Card = 3,
  Identity = 4,
  Server = 5,
}

export enum FieldType {
  Text = 0,
  Hidden = 1,
  Boolean = 2,
}

export interface ItemUri {
  id?: string;
  uri: string;
}

export interface ItemCustomField {
  id?: string;
  name: string;
  value: string;
  type: FieldType;
}

export interface ItemPasswordHistory {
  password: string;
  lastUsedDate: string;
}

export interface ItemLogin {
  username?: string;
  password?: string;
  totp?: string;
  uris?: ItemUri[];
  passwordRevisionDate?: string;
  autofillOnPageLoad?: boolean;
}

export interface ItemCard {
  cardholderName?: string;
  brand?: string;
  number?: string;
  expMonth?: string;
  expYear?: string;
  code?: string;
}

export interface ItemIdentity {
  title?: string;
  firstName?: string;
  middleName?: string;
  lastName?: string;
  address1?: string;
  address2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
  company?: string;
  email?: string;
  phone?: string;
  ssn?: string;
  username?: string;
  passportNumber?: string;
  licenseNumber?: string;
}

export interface ItemSecureNote {
  type?: number;
}

export interface ItemServer {
  privateKey?: string;
  publicKey?: string;
  fingerprint?: string;
  keyType?: string;
  hostname?: string;
  port?: string;
}

export interface ItemAttachment {
  id: string;
  fileName: string;
  size: string;
  sizeName: string;
  url?: string;
}

export interface VaultItem {
  id: string;
  folderId?: string | null;
  type: ItemType;
  name: string;
  notes?: string | null;
  favorite: boolean;
  requireMasterPassword?: boolean;
  login?: ItemLogin;
  card?: ItemCard;
  identity?: ItemIdentity;
  secureNote?: ItemSecureNote;
  server?: ItemServer;
  sshKey?: ItemServer;
  fields?: ItemCustomField[];
  attachments?: ItemAttachment[];
  passwordHistory?: ItemPasswordHistory[];
  deletedDate?: string | null;
  revisionDate?: string;
  creationDate?: string;
}

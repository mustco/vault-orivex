export interface UserProfile {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  premium: boolean;
  avatarColor?: string;
  stamp?: string;
  culture?: string;
  twoFactorEnabled?: boolean;
}

export type ThemeOption = "system" | "light" | "dark";

export interface UserPreferences {
  theme: ThemeOption;
  language: string;
  vaultTimeout: number; // in minutes, -1 = browser restart, 0 = immediately
  vaultTimeoutAction: "lock" | "logOut";
  enableGravatar: boolean;
  showPasswordStrength: boolean;
  autoCopyTotp: boolean;
}

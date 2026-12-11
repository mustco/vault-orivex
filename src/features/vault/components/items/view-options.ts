export type VaultItemView = "rows" | "cards";
export type VaultItemSort = "updated" | "created" | "name" | "type";

export const sortOptions: { value: VaultItemSort; label: string }[] = [
  { value: "updated", label: "Recently updated" },
  { value: "created", label: "Recently created" },
  { value: "name", label: "Name (A–Z)" },
  { value: "type", label: "Item type" },
];

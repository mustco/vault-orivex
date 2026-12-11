import type { FolderView } from "@/features/vault/model/folder";

const FOLDER_ORDER_STORAGE_KEY_PREFIX = "nexora_folder_order_v1_";

export function getStoredFolderOrder(userId?: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const key = userId ? `${FOLDER_ORDER_STORAGE_KEY_PREFIX}${userId}` : "nexora_folder_order_v1";
    const data = localStorage.getItem(key);
    return data ? (JSON.parse(data) as string[]) : [];
  } catch {
    return [];
  }
}

export function saveStoredFolderOrder(userId: string | undefined, order: string[]): void {
  if (typeof window === "undefined") return;
  try {
    const key = userId ? `${FOLDER_ORDER_STORAGE_KEY_PREFIX}${userId}` : "nexora_folder_order_v1";
    localStorage.setItem(key, JSON.stringify(order));
  } catch {
    // A disabled or full local storage must not block encrypted vault operations.
  }
}

export function applyFolderOrder(folders: FolderView[], order: string[]): FolderView[] {
  if (order.length === 0) return folders;
  const orderMap = new Map(order.map((id, index) => [id, index]));
  return [...folders].sort((a, b) => {
    const indexA = orderMap.get(a.id) ?? Number.MAX_SAFE_INTEGER;
    const indexB = orderMap.get(b.id) ?? Number.MAX_SAFE_INTEGER;
    return indexA - indexB;
  });
}

import type { DriveFolderInfo, DriveFolderMatch } from "@/types/drive";

/** Prefixo exigido pelo padrão Make: `NUMERO -- ` */
export function orderFolderPrefix(orderNumber: string): string {
  return `${orderNumber.trim()} -- `;
}

export function isExactOrderFolderName(
  folderName: string,
  orderNumber: string,
): boolean {
  return folderName.startsWith(orderFolderPrefix(orderNumber));
}

export function orderNumberFromFolderName(folderName: string): string | null {
  const match = folderName.trim().match(/^(\d+)\s+--\s+/);
  return match?.[1] ?? null;
}

export function classifyFolderMatches(
  folders: DriveFolderInfo[],
  orderNumber: string,
): DriveFolderMatch {
  const matched = folders.filter((f) =>
    isExactOrderFolderName(f.name, orderNumber),
  );
  if (matched.length === 0) return { type: "none" };
  if (matched.length === 1) return { type: "single", folders: [matched[0]] };
  return { type: "duplicate", folders: matched };
}
import type { DriveFileItem } from "@/types/drive";

export function isMaqueteFolderName(name: string): boolean {
  return name.trim().toLowerCase() === "maquete";
}

export interface MaquetePreview {
  found: boolean;
  folders: DriveFileItem[];
  images: DriveFileItem[];
}

export function getMaquetePreview(
  files: DriveFileItem[],
  orderFolderId: string,
): MaquetePreview {
  const folders = files.filter(
    (file) =>
      file.kind === "folder" &&
      file.parentId === orderFolderId &&
      isMaqueteFolderName(file.name),
  );

  if (folders.length === 0) {
    return { found: false, folders: [], images: [] };
  }

  const maqueteIds = new Set(folders.map((folder) => folder.id));
  let expanded = true;
  while (expanded) {
    expanded = false;
    for (const file of files) {
      if (
        file.kind === "folder" &&
        maqueteIds.has(file.parentId) &&
        !maqueteIds.has(file.id)
      ) {
        maqueteIds.add(file.id);
        expanded = true;
      }
    }
  }

  const images = files.filter(
    (file) => file.kind === "image" && maqueteIds.has(file.parentId),
  );

  return { found: true, folders, images };
}

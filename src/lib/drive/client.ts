import { google } from "googleapis";
import { getServerEnv, isDriveConfigured, isDemoMode } from "@/lib/config/env";
import type {
  DriveFileItem,
  DriveFileKind,
  DriveFolderInfo,
  DriveFolderMatch,
  DriveFolderSearchResult,
} from "@/types/drive";
import {
  classifyFolderMatches,
  isExactOrderFolderName,
  orderNumberFromFolderName,
} from "@/lib/drive/folder-match";
import { isMaqueteFolderName } from "@/lib/drive/maquete";
import {
  getDemoFilesForFolder,
  getDemoFolderForOrder,
} from "@/lib/demo/drive-files";

const IMAGE_MIME = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

const TEXT_MIME = new Set(["text/plain", "text/markdown"]);

const MAX_FILE_BYTES = 15 * 1024 * 1024;
const MAX_FOLDER_DEPTH = 3;
const MAX_ORDER_SEARCH_DEPTH = 6;
const MAX_FILES_PER_LIST = 200;

function classifyMime(mimeType: string, name: string): DriveFileKind {
  if (mimeType === "application/vnd.google-apps.folder") return "folder";
  if (IMAGE_MIME.has(mimeType)) return "image";
  if (TEXT_MIME.has(mimeType) || name.endsWith(".md") || name.endsWith(".txt"))
    return "text";
  if (mimeType === "application/pdf") return "pdf";
  if (
    mimeType.includes("document") ||
    mimeType === "application/vnd.google-apps.document"
  )
    return "document";
  return "other";
}

function getDriveClient() {
  if (!isDriveConfigured()) {
    throw new Error("Google Drive não configurado.");
  }
  const credsJson = getServerEnv().GOOGLE_SERVICE_ACCOUNT_CREDENTIALS!;
  const credentials = JSON.parse(credsJson) as {
    client_email: string;
    private_key: string;
  };

  const auth = new google.auth.JWT({
    email: credentials.client_email,
    key: credentials.private_key,
    scopes: ["https://www.googleapis.com/auth/drive.readonly"],
  });

  return google.drive({ version: "v3", auth });
}

export async function findOrderFolders(
  orderNumber: string,
): Promise<DriveFolderSearchResult> {
  if (isDemoMode()) {
    const match = getDemoFolderForOrder(orderNumber);
    if (!match || match.type !== "single") {
      return { match: match ?? { type: "none" } };
    }
    const files = getDemoFilesForFolder(match.folders[0].id);
    return {
      match,
      fileCounts: countFiles(files),
    };
  }

  const rootId = getServerEnv().GOOGLE_DRIVE_ROOT_FOLDER_ID!;
  const drive = getDriveClient();
  const folders = await findOrderFoldersInTree(drive, rootId, orderNumber);
  const match = classifyFolderMatches(folders, orderNumber);

  if (match.type === "single") {
    const files = await listFolderFiles(match.folders[0].id, 0);
    return { match, fileCounts: countFiles(files) };
  }

  return { match };
}

export interface DriveOrderListEnrichment {
  maqueteImageId: string | null;
  hasDriveFolder: boolean;
  hasDriveFiles: boolean;
}

function emptyDriveEnrichment(): DriveOrderListEnrichment {
  return {
    maqueteImageId: null,
    hasDriveFolder: false,
    hasDriveFiles: false,
  };
}

export async function enrichOrdersWithDriveData(
  orderNumbers: string[],
): Promise<Record<string, DriveOrderListEnrichment>> {
  const result: Record<string, DriveOrderListEnrichment> = {};
  for (const orderNumber of orderNumbers) {
    result[orderNumber] = emptyDriveEnrichment();
  }
  if (orderNumbers.length === 0) return result;

  if (isDemoMode()) {
    for (const orderNumber of orderNumbers) {
      const match = getDemoFolderForOrder(orderNumber);
      if (!match || match.type === "none") continue;
      result[orderNumber].hasDriveFolder = true;
      const files = getDemoFilesForFolder(match.folders[0].id);
      result[orderNumber].hasDriveFiles = files.some(
        (file) => file.kind !== "folder",
      );
      const maquete = files.find(
        (file) => file.kind === "folder" && isMaqueteFolderName(file.name),
      );
      const image = maquete
        ? files.find(
            (file) => file.kind === "image" && file.parentId === maquete.id,
          )
        : undefined;
      result[orderNumber].maqueteImageId = image?.id ?? null;
    }
    return result;
  }

  if (!isDriveConfigured()) return result;

  const wanted = new Set(orderNumbers);
  const drive = getDriveClient();
  const rootId = getServerEnv().GOOGLE_DRIVE_ROOT_FOLDER_ID!;
  const orderFolders = await findAllOrderFoldersInTree(drive, rootId);

  const foldersByOrder: Record<string, DriveFolderInfo[]> = {};
  for (const folder of orderFolders) {
    const orderNumber = orderNumberFromFolderName(folder.name);
    if (!orderNumber || !wanted.has(orderNumber)) continue;
    (foldersByOrder[orderNumber] ??= []).push(folder);
  }

  for (const orderNumber of orderNumbers) {
    const match = classifyFolderMatches(
      foldersByOrder[orderNumber] ?? [],
      orderNumber,
    );
    if (match.type === "none") continue;

    result[orderNumber].hasDriveFolder = true;
    const folderId = match.folders[0]!.id;
    const maqueteImageId = await findFirstMaqueteImageId(drive, folderId);
    result[orderNumber].maqueteImageId = maqueteImageId;
    result[orderNumber].hasDriveFiles =
      maqueteImageId != null ||
      (await orderFolderHasAssociatedFiles(drive, folderId));
  }

  return result;
}

export async function findMaqueteImageIdsForOrders(
  orderNumbers: string[],
): Promise<Record<string, string | null>> {
  const enriched = await enrichOrdersWithDriveData(orderNumbers);
  const result: Record<string, string | null> = {};
  for (const orderNumber of orderNumbers) {
    result[orderNumber] = enriched[orderNumber]?.maqueteImageId ?? null;
  }
  return result;
}

async function orderFolderHasAssociatedFiles(
  drive: ReturnType<typeof getDriveClient>,
  folderId: string,
): Promise<boolean> {
  const res = await drive.files.list({
    q: `'${folderId}' in parents and trashed = false and mimeType != 'application/vnd.google-apps.folder'`,
    pageSize: 1,
    fields: "files(id)",
  });
  return (res.data.files?.length ?? 0) > 0;
}

async function findAllOrderFoldersInTree(
  drive: ReturnType<typeof getDriveClient>,
  rootId: string,
): Promise<DriveFolderInfo[]> {
  const matches: DriveFolderInfo[] = [];

  async function walk(folderId: string, depth: number): Promise<void> {
    if (depth > MAX_ORDER_SEARCH_DEPTH) return;
    const children = await listChildFolders(drive, folderId);
    for (const child of children) {
      if (orderNumberFromFolderName(child.name)) {
        matches.push(child);
        continue;
      }
      await walk(child.id, depth + 1);
    }
  }

  await walk(rootId, 0);
  return matches;
}

async function findFirstMaqueteImageId(
  drive: ReturnType<typeof getDriveClient>,
  orderFolderId: string,
): Promise<string | null> {
  const children = await listChildFolders(drive, orderFolderId);
  const maquete = children.find((folder) => isMaqueteFolderName(folder.name));
  if (!maquete) return null;

  const res = await drive.files.list({
    q: `'${maquete.id}' in parents and trashed = false`,
    fields: "files(id,name,mimeType)",
    pageSize: 50,
    supportsAllDrives: true,
    includeItemsFromAllDrives: true,
  });

  const image = (res.data.files ?? []).find((file) =>
    classifyMime(file.mimeType ?? "", file.name ?? "") === "image",
  );
  return image?.id ?? null;
}

async function listChildFolders(
  drive: ReturnType<typeof getDriveClient>,
  folderId: string,
): Promise<DriveFolderInfo[]> {
  const folders: DriveFolderInfo[] = [];
  let pageToken: string | undefined;

  do {
    const res = await drive.files.list({
      q: `'${folderId}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
      fields: "nextPageToken, files(id,name,createdTime,modifiedTime)",
      pageSize: 100,
      pageToken,
      supportsAllDrives: true,
      includeItemsFromAllDrives: true,
    });

    for (const f of res.data.files ?? []) {
      folders.push({
        id: f.id!,
        name: f.name!,
        createdTime: f.createdTime ?? undefined,
        modifiedTime: f.modifiedTime ?? undefined,
      });
    }

    pageToken = res.data.nextPageToken ?? undefined;
  } while (pageToken);

  return folders;
}

async function findOrderFoldersInTree(
  drive: ReturnType<typeof getDriveClient>,
  rootId: string,
  orderNumber: string,
): Promise<DriveFolderInfo[]> {
  const matches: DriveFolderInfo[] = [];

  async function walk(folderId: string, depth: number): Promise<void> {
    if (depth > MAX_ORDER_SEARCH_DEPTH) return;

    const children = await listChildFolders(drive, folderId);
    for (const child of children) {
      if (isExactOrderFolderName(child.name, orderNumber)) {
        matches.push(child);
        continue;
      }
      await walk(child.id, depth + 1);
    }
  }

  await walk(rootId, 0);
  return matches;
}

function countFiles(files: DriveFileItem[]) {
  return {
    total: files.filter((f) => f.kind !== "folder").length,
    images: files.filter((f) => f.kind === "image").length,
    texts: files.filter((f) => f.kind === "text" || f.kind === "document").length,
  };
}

export async function listFolderFiles(
  folderId: string,
  depth: number,
): Promise<DriveFileItem[]> {
  if (depth > MAX_FOLDER_DEPTH) return [];

  if (isDemoMode() && folderId.startsWith("demo-")) {
    return getDemoFilesForFolder(folderId);
  }

  const drive = getDriveClient();
  const res = await drive.files.list({
    q: `'${folderId}' in parents and trashed = false`,
    fields: "files(id,name,mimeType,modifiedTime,size,parents)",
    pageSize: MAX_FILES_PER_LIST,
    supportsAllDrives: true,
    includeItemsFromAllDrives: true,
  });

  const items: DriveFileItem[] = [];
  for (const f of res.data.files ?? []) {
    const kind = classifyMime(f.mimeType ?? "", f.name ?? "");
    items.push({
      id: f.id!,
      name: f.name!,
      mimeType: f.mimeType ?? "application/octet-stream",
      modifiedTime: f.modifiedTime ?? new Date().toISOString(),
      size: f.size ? Number(f.size) : undefined,
      kind,
      parentId: folderId,
    });

    if (kind === "folder" && f.id) {
      const children = await listFolderFiles(f.id, depth + 1);
      items.push(...children);
    }
  }

  return items;
}

export async function loadTextContent(file: DriveFileItem): Promise<string> {
  if (file.textContent) return file.textContent;
  if (isDemoMode()) return file.textContent ?? "";

  const drive = getDriveClient();
  if (file.mimeType === "application/vnd.google-apps.document") {
    const res = await drive.files.export({
      fileId: file.id,
      mimeType: "text/plain",
    });
    return String(res.data ?? "");
  }

  const res = await drive.files.get(
    { fileId: file.id, alt: "media" },
    { responseType: "text" },
  );
  return String(res.data ?? "");
}

async function assertFileInOrderTree(fileId: string): Promise<DriveFileItem> {
  const rootId = getServerEnv().GOOGLE_DRIVE_ROOT_FOLDER_ID!;
  const drive = getDriveClient();

  const meta = await drive.files.get({
    fileId,
    fields: "id,name,mimeType,modifiedTime,size,parents",
    supportsAllDrives: true,
  });

  let currentParents = meta.data.parents ?? [];
  const maxHops = 20;
  let hops = 0;
  let inTree = currentParents.includes(rootId);

  while (!inTree && hops < maxHops && currentParents.length > 0) {
    const parentId = currentParents[0];
    if (parentId === rootId) {
      inTree = true;
      break;
    }
    const parent = await drive.files.get({
      fileId: parentId,
      fields: "parents",
      supportsAllDrives: true,
    });
    currentParents = parent.data.parents ?? [];
    hops++;
  }

  if (!inTree) {
    throw new Error("Ficheiro fora da pasta autorizada.");
  }

  const kind = classifyMime(meta.data.mimeType ?? "", meta.data.name ?? "");
  return {
    id: meta.data.id!,
    name: meta.data.name!,
    mimeType: meta.data.mimeType ?? "application/octet-stream",
    modifiedTime: meta.data.modifiedTime ?? new Date().toISOString(),
    size: meta.data.size ? Number(meta.data.size) : undefined,
    kind,
    parentId: meta.data.parents?.[0] ?? rootId,
  };
}

export async function getDriveFileStream(fileId: string): Promise<{
  file: DriveFileItem;
  stream: NodeJS.ReadableStream;
  contentType: string;
}> {
  if (isDemoMode() && fileId.startsWith("demo-")) {
    const all = ["demo-folder-15347", "demo-folder-15340"].flatMap((fid) =>
      getDemoFilesForFolder(fid),
    );
    const file = all.find((f) => f.id === fileId);
    if (!file || file.kind !== "image") {
      throw new Error("Ficheiro de demonstração não encontrado.");
    }
    const { readFile } = await import("node:fs/promises");
    const { join } = await import("node:path");
    const svgPath =
      fileId === "demo-img-1" || fileId === "demo-img-maquete-1"
        ? join(process.cwd(), "public", "demo", "personalizacao-1.svg")
        : join(process.cwd(), "public", "demo", "personalizacao-2.svg");
    const buf = await readFile(svgPath);
    const { Readable } = await import("node:stream");
    return {
      file,
      stream: Readable.from(buf),
      contentType: "image/svg+xml",
    };
  }

  const file = await assertFileInOrderTree(fileId);
  if (file.kind !== "image" && file.kind !== "pdf") {
    throw new Error("Tipo de ficheiro não suportado para transferência.");
  }
  if (file.size && file.size > MAX_FILE_BYTES) {
    throw new Error("Ficheiro demasiado grande para pré-visualização.");
  }

  const drive = getDriveClient();
  const res = await drive.files.get(
    { fileId, alt: "media" },
    { responseType: "stream" },
  );

  return {
    file,
    stream: res.data as NodeJS.ReadableStream,
    contentType: file.mimeType,
  };
}

export async function testDriveRootAccess(): Promise<{
  ok: boolean;
  message: string;
  folderName?: string;
}> {
  if (isDemoMode()) {
    return {
      ok: true,
      message: "Modo demonstração — pasta Google Drive simulada.",
      folderName: "Pasta raiz (demo)",
    };
  }

  try {
    const rootId = getServerEnv().GOOGLE_DRIVE_ROOT_FOLDER_ID!;
    const drive = getDriveClient();
    const meta = await drive.files.get({
      fileId: rootId,
      fields: "id,name,capabilities",
      supportsAllDrives: true,
    });
    const canRead = meta.data.capabilities?.canReadRevisions !== false;
    return {
      ok: canRead,
      message: canRead
        ? "Acesso de leitura à pasta raiz confirmado."
        : "Sem permissões de leitura na pasta raiz.",
      folderName: meta.data.name ?? undefined,
    };
  } catch {
    return {
      ok: false,
      message: "Não foi possível aceder à pasta raiz do Google Drive.",
    };
  }
}

export type { DriveFolderMatch };
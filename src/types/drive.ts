export interface DriveFolderInfo {
  id: string;
  name: string;
  createdTime?: string;
  modifiedTime?: string;
}

export type DriveFolderMatch =
  | { type: "none" }
  | { type: "single"; folders: [DriveFolderInfo] }
  | { type: "duplicate"; folders: DriveFolderInfo[] };

export type DriveFileKind =
  | "image"
  | "text"
  | "pdf"
  | "document"
  | "folder"
  | "other";

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime: string;
  size?: number;
  kind: DriveFileKind;
  parentId: string;
  textContent?: string;
}

export interface DriveFolderSearchResult {
  match: DriveFolderMatch;
  fileCounts?: {
    total: number;
    images: number;
    texts: number;
  };
}
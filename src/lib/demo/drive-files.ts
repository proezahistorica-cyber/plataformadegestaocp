import type { DriveFileItem, DriveFolderMatch } from "@/types/drive";

export function getDemoFolderForOrder(
  orderNumber: string,
): DriveFolderMatch | null {
  if (orderNumber !== "15347" && orderNumber !== "15340") return null;

  if (orderNumber === "15347") {
    return {
      type: "single",
      folders: [
        {
          id: "demo-folder-15347",
          name: "15347 -- MAUROTESTE -- 2026-12-22T12 21 16.000Z",
          createdTime: "2026-12-22T12:21:16.000Z",
          modifiedTime: new Date().toISOString(),
        },
      ],
    };
  }

  return {
    type: "single",
    folders: [
      {
        id: "demo-folder-15340",
        name: "15340 -- JOAO COSTA -- 2026-12-20T09 15 00.000Z",
        createdTime: "2026-12-20T09:15:00.000Z",
        modifiedTime: new Date().toISOString(),
      },
    ],
  };
}

export function getDemoFilesForFolder(folderId: string): DriveFileItem[] {
  if (folderId === "demo-folder-15347") {
    return [
      {
        id: "demo-folder-maquete-15347",
        name: "maquete",
        mimeType: "application/vnd.google-apps.folder",
        modifiedTime: new Date().toISOString(),
        kind: "folder",
        parentId: folderId,
      },
      {
        id: "demo-img-maquete-1",
        name: "maquete-frente.jpg",
        mimeType: "image/jpeg",
        modifiedTime: new Date().toISOString(),
        size: 210000,
        kind: "image",
        parentId: "demo-folder-maquete-15347",
      },
      {
        id: "demo-img-maquete-2",
        name: "maquete-costas.png",
        mimeType: "image/png",
        modifiedTime: new Date().toISOString(),
        size: 188000,
        kind: "image",
        parentId: "demo-folder-maquete-15347",
      },
      {
        id: "demo-img-1",
        name: "frente-personalizacao.jpg",
        mimeType: "image/jpeg",
        modifiedTime: new Date().toISOString(),
        size: 245000,
        kind: "image",
        parentId: folderId,
      },
      {
        id: "demo-img-2",
        name: "costas-numero.png",
        mimeType: "image/png",
        modifiedTime: new Date().toISOString(),
        size: 198000,
        kind: "image",
        parentId: folderId,
      },
      {
        id: "demo-txt-1",
        name: "instrucoes.txt",
        mimeType: "text/plain",
        modifiedTime: new Date().toISOString(),
        size: 420,
        kind: "text",
        parentId: folderId,
        textContent:
          "Personalização:\n- Nome: MAURO\n- Número: 7\n- Cor do texto: azul escuro\n\nVerificar alinhamento antes de produção.",
      },
      {
        id: "demo-pdf-1",
        name: "guia-tamanhos.pdf",
        mimeType: "application/pdf",
        modifiedTime: new Date().toISOString(),
        size: 120000,
        kind: "pdf",
        parentId: folderId,
      },
    ];
  }

  if (folderId === "demo-folder-15340") {
    return [
      {
        id: "demo-img-3",
        name: "bordado.png",
        mimeType: "image/png",
        modifiedTime: new Date().toISOString(),
        size: 150000,
        kind: "image",
        parentId: folderId,
      },
    ];
  }

  return [];
}

export function getDemoImageBlob(fileId: string): { contentType: string } | null {
  if (fileId.startsWith("demo-img")) {
    return { contentType: "image/svg+xml" };
  }
  return null;
}
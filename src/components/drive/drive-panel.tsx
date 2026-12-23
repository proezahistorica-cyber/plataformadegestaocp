"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Copy, AlertTriangle } from "lucide-react";
import type { DriveFileItem, DriveFolderMatch } from "@/types/drive";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatOrderDate } from "@/lib/orders/filter-sort";
import { ImageGallery } from "@/components/drive/image-gallery";
import { getMaquetePreview } from "@/lib/drive/maquete";

export function DrivePanel({ orderNumber }: { orderNumber: string }) {
  const [match, setMatch] = useState<DriveFolderMatch | null>(null);
  const [files, setFiles] = useState<DriveFileItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fetchedAt, setFetchedAt] = useState<string | null>(null);
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);

  const load = useCallback(async (folderId?: string) => {
    setLoading(true);
    setError(null);
    try {
      if (!folderId) {
        const folderRes = await fetch(
          `/api/drive/folder?orderNumber=${encodeURIComponent(orderNumber)}`,
        );
        if (!folderRes.ok) throw new Error("Falha ao localizar pasta.");
        const folderData = await folderRes.json();
        setMatch(folderData.match);
        if (folderData.match?.type === "single") {
          folderId = folderData.match.folders[0].id;
        } else if (folderData.match?.type === "duplicate") {
          setLoading(false);
          return;
        } else {
          setFiles([]);
          setLoading(false);
          return;
        }
      }

      setActiveFolderId(folderId!);
      const filesRes = await fetch(
        `/api/drive/files?folderId=${encodeURIComponent(folderId!)}`,
      );
      if (!filesRes.ok) throw new Error("Falha ao listar ficheiros.");
      const filesData = await filesRes.json();
      setFiles(filesData.files ?? []);
      setFetchedAt(filesData.fetchedAt ?? new Date().toISOString());
    } catch {
      setError("Não foi possível carregar os ficheiros associados.");
    } finally {
      setLoading(false);
    }
  }, [orderNumber]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return <p className="text-sm text-slate-500">A consultar Google Drive…</p>;
  }

  if (error) {
    return <p className="text-sm text-red-600">{error}</p>;
  }

  if (!match || match.type === "none") {
    return (
      <p className="text-sm text-slate-600 dark:text-slate-300">
        Esta encomenda não possui ficheiros associados no Google Drive.
      </p>
    );
  }

  if (match.type === "duplicate") {
    return (
      <Card className="space-y-3 border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/30">
        <div className="flex items-start gap-2 text-amber-800 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <p className="text-sm">
            Foram encontradas pastas duplicadas para esta encomenda. Consulte cada pasta separadamente abaixo.
          </p>
        </div>
        <DuplicateFoldersList
          folders={match.folders}
          onSelect={(id) => void load(id)}
        />
      </Card>
    );
  }

  const maquete = getMaquetePreview(files, match.folders[0].id);
  const maqueteImageIds = new Set(maquete.images.map((image) => image.id));
  const images = files.filter(
    (f) => f.kind === "image" && !maqueteImageIds.has(f.id),
  );
  const texts = files.filter((f) => f.kind === "text" || f.kind === "document");
  const others = files.filter(
    (f) => !["image", "text", "document", "folder"].includes(f.kind),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          Pasta: <span className="font-medium text-slate-800 dark:text-slate-100">{match.folders[0].name}</span>
        </p>
        <Button variant="secondary" onClick={() => void load(activeFolderId ?? undefined)}>
          <RefreshCw className="h-4 w-4" />
          Atualizar ficheiros
        </Button>
      </div>
      {fetchedAt ? (
        <p className="text-xs text-slate-400">
          Última consulta: {formatOrderDate(fetchedAt)}
        </p>
      ) : null}

      <section>
        <h3 className="mb-3 text-base font-semibold">Maquete</h3>
        {!maquete.found ? (
          <p className="text-sm text-slate-500">
            Não foi encontrada uma pasta Maquete nesta encomenda.
          </p>
        ) : maquete.images.length === 0 ? (
          <p className="text-sm text-slate-500">
            A pasta Maquete existe, mas não contém imagens para pré-visualizar.
          </p>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-slate-500">
              Pasta detetada:{" "}
              <span className="font-medium text-slate-800 dark:text-slate-100">
                {maquete.folders.map((folder) => folder.name).join(", ")}
              </span>
            </p>
            <ImageGallery images={maquete.images} />
          </div>
        )}
      </section>

      <section>
        <h3 className="mb-3 text-base font-semibold">Imagens da personalização</h3>
        <ImageGallery images={images} />
      </section>

      <section>
        <h3 className="mb-3 text-base font-semibold">Textos e instruções</h3>
        {texts.length === 0 ? (
          <p className="text-sm text-slate-500">Sem ficheiros de texto nesta pasta.</p>
        ) : (
          <div className="space-y-4">
            {texts.map((file) => (
              <TextBlock key={file.id} file={file} />
            ))}
          </div>
        )}
      </section>

      {others.length > 0 ? (
        <section>
          <h3 className="mb-3 text-base font-semibold">Outros documentos</h3>
          <ul className="space-y-2 text-sm">
            {others.map((f) => (
              <li
                key={f.id}
                className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-800"
              >
                <span>{f.name}</span>
                <span className="text-slate-500">{f.mimeType}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function DuplicateFoldersList({
  folders,
  onSelect,
}: {
  folders: { id: string; name: string; modifiedTime?: string }[];
  onSelect: (id: string) => void;
}) {
  return (
    <>
      <p className="text-sm">
        Existem várias pastas com o mesmo número de encomenda. Escolha uma para consultar (os ficheiros não serão misturados).
      </p>
      <ul className="space-y-2">
        {folders.map((f) => (
          <li key={f.id}>
            <Button
              variant="secondary"
              className="h-auto w-full justify-start whitespace-normal py-3 text-left"
              onClick={() => onSelect(f.id)}
            >
              {f.name}
            </Button>
          </li>
        ))}
      </ul>
    </>
  );
}

function TextBlock({ file }: { file: DriveFileItem }) {
  const content = file.textContent ?? "";
  return (
    <Card>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h4 className="font-medium">{file.name}</h4>
        <Button
          variant="ghost"
          className="min-h-9 px-2"
          onClick={() => navigator.clipboard.writeText(content)}
        >
          <Copy className="h-4 w-4" />
          Copiar texto
        </Button>
      </div>
      <pre className="whitespace-pre-wrap break-words text-sm text-slate-700 dark:text-slate-200">
        {content}
      </pre>
      <p className="mt-2 text-xs text-slate-400">
        Modificado: {formatOrderDate(file.modifiedTime)}
      </p>
    </Card>
  );
}
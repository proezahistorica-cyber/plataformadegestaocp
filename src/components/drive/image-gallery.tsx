"use client";

import { useState } from "react";
import Image from "next/image";
import type { DriveFileItem } from "@/types/drive";
import { formatOrderDate } from "@/lib/orders/filter-sort";

export function ImageGallery({ images }: { images: DriveFileItem[] }) {
  const [active, setActive] = useState(0);
  const [failed, setFailed] = useState<Record<string, boolean>>({});

  if (images.length === 0) {
    return (
      <p className="text-sm text-slate-500">Sem imagens nesta pasta.</p>
    );
  }

  const current = images[active] ?? images[0];

  return (
    <div className="space-y-3">
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900">
        {failed[current.id] ? (
          <div className="flex h-full items-center justify-center text-sm text-slate-500">
            Não foi possível apresentar esta imagem.
          </div>
        ) : (
          <Image
            src={`/api/drive/file/${current.id}`}
            alt={current.name}
            fill
            className="object-contain"
            sizes="(max-width: 768px) 100vw, 60vw"
            onError={() =>
              setFailed((f) => ({ ...f, [current.id]: true }))
            }
            unoptimized
          />
        )}
      </div>
      <GalleryFileMeta current={current} />
      <GalleryThumbs images={images} active={active} onPick={setActive} />
    </div>
  );
}

function GalleryFileMeta({ current }: { current: DriveFileItem }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
      <span className="font-medium">{current.name}</span>
      <span className="text-slate-500">
        {formatOrderDate(current.modifiedTime)}
      </span>
    </div>
  );
}

function GalleryThumbs({
  images,
  active,
  onPick,
}: {
  images: DriveFileItem[];
  active: number;
  onPick: (i: number) => void;
}) {
  if (images.length <= 1) return null;
  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
      {images.map((img, index) => (
        <button
          key={img.id}
          type="button"
          onClick={() => onPick(index)}
          className={`relative aspect-square overflow-hidden rounded-lg border ${
            index === active
              ? "border-blue-600 ring-2 ring-blue-200"
              : "border-slate-200 dark:border-slate-700"
          }`}
        >
          <Image
            src={`/api/drive/file/${img.id}`}
            alt={img.name}
            fill
            className="object-cover"
            sizes="120px"
            unoptimized
          />
        </button>
      ))}
    </div>
  );
}
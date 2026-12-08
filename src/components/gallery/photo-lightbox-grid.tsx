"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export type LightboxPhoto = {
  id: string;
  url: string;
  kindLabel: string;
  caption: string | null;
  competition?: { name: string; href: string } | null;
};

type Props = {
  photos: LightboxPhoto[];
  /** Nome do atleta (texto alternativo). */
  athleteName: string;
  className?: string;
};

/** Grade de fotos que abre em tela cheia, com navegação por setas e teclado. */
export function PhotoLightboxGrid({ photos, athleteName, className }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState<number | null>(null);
  const current = index === null ? null : photos[index];

  const open = (i: number) => {
    setIndex(i);
    dialogRef.current?.showModal();
  };
  const close = () => dialogRef.current?.close();
  const step = useCallback(
    (delta: number) => setIndex((i) => (i === null ? i : (i + delta + photos.length) % photos.length)),
    [photos.length],
  );

  useEffect(() => {
    if (index === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") step(1);
      if (event.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, step]);

  const alt = (p: LightboxPhoto) => p.caption || `${p.kindLabel} de ${athleteName}`;

  return (
    <>
      <ul className={cn("grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4", className)}>
        {photos.map((photo, i) => (
          <li key={photo.id}>
            <button
              type="button"
              onClick={() => open(i)}
              className="group relative block aspect-square w-full overflow-hidden rounded-xl bg-navy-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
              aria-label={`Abrir: ${alt(photo)}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.url}
                alt=""
                loading="lazy"
                className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <span className="absolute top-2 left-2 rounded-full bg-navy-950/75 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
                {photo.kindLabel}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogRef}
        onClose={() => setIndex(null)}
        onClick={(event) => {
          if (event.target === dialogRef.current) close();
        }}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-navy-950 p-0 text-white backdrop:bg-navy-950/90"
        aria-label="Foto ampliada"
      >
        {current ? (
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <span className="text-sm font-semibold text-navy-200">
                {index! + 1} / {photos.length}
              </span>
              <button
                type="button"
                onClick={close}
                className="inline-flex size-10 items-center justify-center rounded-full hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-accent-500"
                aria-label="Fechar"
                autoFocus
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>
            <div className="relative flex min-h-0 flex-1 items-center justify-center px-2 sm:px-16">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={current.url} alt={alt(current)} className="max-h-full max-w-full object-contain" />
              {photos.length > 1 ? (
                <>
                  <button
                    type="button"
                    onClick={() => step(-1)}
                    className="absolute left-2 inline-flex size-11 items-center justify-center rounded-full bg-navy-950/60 hover:bg-navy-900 focus-visible:outline-2 focus-visible:outline-accent-500"
                    aria-label="Foto anterior"
                  >
                    <ChevronLeft className="size-6" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => step(1)}
                    className="absolute right-2 inline-flex size-11 items-center justify-center rounded-full bg-navy-950/60 hover:bg-navy-900 focus-visible:outline-2 focus-visible:outline-accent-500"
                    aria-label="Próxima foto"
                  >
                    <ChevronRight className="size-6" aria-hidden="true" />
                  </button>
                </>
              ) : null}
            </div>
            <div className="px-4 py-4 text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-accent-400">{current.kindLabel}</p>
              {current.caption ? <p className="mt-1 text-base">{current.caption}</p> : null}
              {current.competition ? (
                <Link href={current.competition.href} className="mt-1 inline-block text-sm text-navy-200 underline">
                  {current.competition.name}
                </Link>
              ) : null}
            </div>
          </div>
        ) : null}
      </dialog>
    </>
  );
}

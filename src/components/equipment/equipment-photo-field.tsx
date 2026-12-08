"use client";

import { ImagePlus, LoaderCircle, Package, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { prepareEquipmentPhotoAction } from "@/lib/actions/equipment";
import { EQUIPMENT_PHOTO_SIZE } from "@/lib/constants/equipment";
import { resizeImage } from "@/lib/image-resize";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";

type Props = {
  /** Link da foto atual (edição). */
  initialUrl: string | null;
  error?: string[] | string;
  onBusyChange?: (busy: boolean) => void;
};

const ACCEPT = "image/jpeg,image/png,image/webp";
const MAX_ORIGINAL_BYTES = 25 * 1024 * 1024;

/**
 * Foto do equipamento: comprime no navegador, envia direto ao Storage
 * (caminho escolhido pelo servidor) e guarda o caminho em um campo oculto.
 * O servidor confere o arquivo ao salvar o formulário.
 */
export function EquipmentPhotoField({ initialUrl, error, onBusyChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(initialUrl);
  const [path, setPath] = useState("");
  const [removed, setRemoved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const message = localError ?? (Array.isArray(error) ? error[0] : error);

  // Libera a memória das prévias locais.
  useEffect(() => {
    return () => {
      if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  function setBusyState(value: boolean) {
    setBusy(value);
    onBusyChange?.(value);
  }

  async function handleFile(file: File) {
    setLocalError(null);
    if (!ACCEPT.split(",").includes(file.type)) {
      setLocalError("Formato não suportado. Use uma imagem JPG, PNG ou WEBP.");
      return;
    }
    if (file.size > MAX_ORIGINAL_BYTES) {
      setLocalError("Arquivo muito grande. Escolha uma imagem de até 25 MB.");
      return;
    }
    setBusyState(true);
    try {
      const blob = await resizeImage(file, EQUIPMENT_PHOTO_SIZE);
      const prepared = await prepareEquipmentPhotoAction({ contentType: blob.type, size: blob.size });
      if (!prepared.ok) throw new Error(prepared.error);

      const { error: uploadError } = await createClient()
        .storage.from("media")
        .uploadToSignedUrl(prepared.path, prepared.token, blob, { contentType: blob.type, cacheControl: "3600" });
      if (uploadError) throw new Error("Falha no envio da foto. Verifique sua conexão e tente novamente.");

      setPath(prepared.path);
      setRemoved(false);
      setPreview(URL.createObjectURL(blob));
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : "Não foi possível enviar a foto.");
    } finally {
      setBusyState(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function handleRemove() {
    setPath("");
    setRemoved(true);
    setPreview(null);
    setLocalError(null);
  }

  return (
    <div className="space-y-3">
      <input type="hidden" name="photoPath" value={path} />
      <input type="hidden" name="removePhoto" value={removed ? "1" : ""} />

      <p className="text-sm font-semibold text-navy-900">Foto</p>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={busy}
        className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-2xl border border-dashed border-navy-200 bg-navy-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
        aria-label={preview ? "Trocar foto do equipamento" : "Enviar foto do equipamento"}
      >
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="" className="size-full object-contain" />
        ) : (
          <span className="flex flex-col items-center gap-2 text-navy-400">
            <Package className="size-8" aria-hidden="true" />
            <span className="text-sm font-semibold">Adicionar foto</span>
          </span>
        )}
        {busy ? (
          <span className="absolute inset-0 flex items-center justify-center bg-navy-950/55 text-white">
            <LoaderCircle className="size-6 animate-spin" aria-hidden="true" />
            <span className="sr-only">Enviando…</span>
          </span>
        ) : null}
      </button>

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void handleFile(file);
        }}
      />

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={() => inputRef.current?.click()} disabled={busy}>
          {busy ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <ImagePlus className="size-4" aria-hidden="true" />
          )}
          {busy ? "Enviando…" : preview ? "Trocar foto" : "Escolher foto"}
        </Button>
        {preview && !busy ? (
          <Button variant="ghost" size="sm" onClick={handleRemove}>
            <Trash2 className="size-4" aria-hidden="true" />
            Remover
          </Button>
        ) : null}
      </div>
      <p className="text-xs text-navy-400">JPG, PNG ou WEBP. A foto é salva junto com o equipamento.</p>
      {message ? (
        <p role="alert" className="text-sm font-medium text-red-600">
          {message}
        </p>
      ) : null}
    </div>
  );
}

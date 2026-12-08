"use client";

import { useState } from "react";
import { addGalleryPhotoAction, finishGalleryUploadAction } from "@/lib/actions/gallery";
import { PHOTO_KINDS } from "@/lib/constants/gallery";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { PhotoBatchUploader } from "./photo-batch-uploader";

type Props = {
  competitions: Array<{ id: string; label: string }>;
  /** Prova já selecionada (vindo da página da prova). */
  defaultCompetitionId?: string;
};

/** Envio para a galeria: tipo, prova e visibilidade valem para todo o lote. */
export function GalleryUploader({ competitions, defaultCompetitionId = "" }: Props) {
  const [kind, setKind] = useState("foto");
  const [competitionId, setCompetitionId] = useState(defaultCompetitionId);
  const [isPublic, setIsPublic] = useState(true);

  return (
    <PhotoBatchUploader
      folder="gallery"
      register={(path) => addGalleryPhotoAction({ path, kind, competitionId, isPublic })}
      onFinish={finishGalleryUploadAction}
      label="Escolher fotos"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Tipo"
          name="upload-kind"
          options={PHOTO_KINDS}
          value={kind}
          onChange={(event) => setKind(event.target.value)}
        />
        <Select
          label="Prova (opcional)"
          name="upload-competition"
          placeholder="Sem prova vinculada"
          options={competitions.map((c) => ({ value: c.id, label: c.label }))}
          value={competitionId}
          onChange={(event) => setCompetitionId(event.target.value)}
        />
      </div>
      <Switch
        name="upload-public"
        checked={isPublic}
        onChange={(event) => setIsPublic(event.target.checked)}
        label="Fotos públicas"
        description="Aparecem no seu perfil (se a prova vinculada também for pública). Você pode mudar cada foto depois."
      />
    </PhotoBatchUploader>
  );
}

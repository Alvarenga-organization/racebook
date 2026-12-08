"use client";

import { Trash2 } from "lucide-react";
import { addTrainingPhotoAction, deleteTrainingPhotoAction, finishTrainingPhotosAction } from "@/lib/actions/training";
import { TRAINING_PHOTOS_MAX } from "@/lib/constants/training";
import type { TrainingPhotoView } from "@/lib/trainings";
import { PhotoBatchUploader } from "@/components/gallery/photo-batch-uploader";
import { SubmitButton } from "@/components/ui/submit-button";

/** Fotos de um treino: envio (até 6 no total) e exclusão. */
export function TrainingPhotos({ trainingId, photos }: { trainingId: string; photos: TrainingPhotoView[] }) {
  const remaining = TRAINING_PHOTOS_MAX - photos.length;
  return (
    <section className="space-y-4 rounded-2xl border border-navy-100 bg-white p-5 sm:p-6">
      <div>
        <h2 className="font-display text-2xl font-extrabold uppercase italic leading-none text-navy-950">Fotos</h2>
        <p className="mt-1.5 text-sm text-navy-500">
          Até {TRAINING_PHOTOS_MAX} por treino. Seguem a visibilidade do treino.
        </p>
      </div>
      {photos.length > 0 ? (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {photos.map((p) => (
            <li key={p.id} className="relative aspect-square overflow-hidden rounded-xl bg-navy-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt="" loading="lazy" className="size-full object-cover" />
              <form action={deleteTrainingPhotoAction} className="absolute top-1 right-1">
                <input type="hidden" name="trainingId" value={trainingId} />
                <input type="hidden" name="photoId" value={p.id} />
                <SubmitButton
                  size="sm"
                  variant="light"
                  className="size-8 rounded-full p-0 shadow"
                  pendingLabel="…"
                  aria-label="Excluir foto"
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </SubmitButton>
              </form>
            </li>
          ))}
        </ul>
      ) : null}
      {remaining > 0 ? (
        <PhotoBatchUploader
          folder="training"
          register={(path) => addTrainingPhotoAction(trainingId, path)}
          onFinish={finishTrainingPhotosAction}
          label="Adicionar fotos"
          maxFiles={remaining}
        />
      ) : (
        <p className="text-sm text-navy-500">Limite de fotos atingido. Exclua uma para enviar outra.</p>
      )}
    </section>
  );
}

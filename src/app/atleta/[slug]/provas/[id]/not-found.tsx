import { FlagOff } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { ButtonLink } from "@/components/ui/button";

/** Mesma resposta para prova inexistente, privada ou de perfil privado. */
export default function CompetitionNotFound() {
  return (
    <div className="min-h-dvh bg-navy-50/40">
      <header className="border-b border-navy-100 bg-white">
        <div className="mx-auto flex h-14 max-w-5xl items-center px-4 sm:px-6">
          <Logo />
        </div>
      </header>
      <div className="mx-auto flex max-w-md flex-col items-center px-5 py-20 text-center">
        <span className="flex size-16 items-center justify-center rounded-2xl bg-navy-50 text-navy-400">
          <FlagOff className="size-8" aria-hidden="true" />
        </span>
        <h1 className="mt-6 font-display text-4xl font-extrabold uppercase italic leading-none text-navy-950">
          Prova indisponível
        </h1>
        <p className="mt-3 text-navy-500">Esta prova não existe, foi removida ou é privada.</p>
        <ButtonLink href="/" variant="outline" className="mt-8">
          Ir para o Racebook
        </ButtonLink>
      </div>
    </div>
  );
}

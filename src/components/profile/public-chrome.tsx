import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { ButtonLink } from "@/components/ui/button";

/** Cabeçalho das páginas públicas do atleta. */
export function PublicHeader({ loggedIn }: { loggedIn: boolean }) {
  return (
    <header className="border-b border-navy-100 bg-white">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
        <Logo />
        {loggedIn ? (
          <ButtonLink href="/painel" variant="ghost" size="sm">
            Meu painel
          </ButtonLink>
        ) : (
          <ButtonLink href="/cadastro" size="sm">
            Criar meu perfil
          </ButtonLink>
        )}
      </div>
    </header>
  );
}

/** Rodapé das páginas públicas do atleta. */
export function PublicFooter({ loggedIn }: { loggedIn: boolean }) {
  return (
    <footer className="border-t border-navy-100 bg-white py-6">
      <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-3 px-4 text-sm text-navy-400 sm:flex-row sm:px-6">
        <span>Portfólio esportivo criado no Racebook</span>
        {!loggedIn ? (
          <Link href="/cadastro" className="font-semibold text-accent-600 hover:text-accent-700 hover:underline">
            Crie o seu gratuitamente
          </Link>
        ) : null}
      </div>
    </footer>
  );
}

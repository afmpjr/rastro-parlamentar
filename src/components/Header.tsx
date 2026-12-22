import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { TamanhoFonte } from "./TamanhoFonte";

function Links({ aoNavegar }: { aoNavegar?: () => void }) {
  return (
    <>
      <Link to="/parlamentares" onClick={aoNavegar} activeProps={{ className: "bg-accent text-primary" }}>Parlamentares</Link>
      <Link to="/emendas" onClick={aoNavegar} search={{ ano: 0, uf: "", municipio: "", autor: "" }} activeProps={{ className: "bg-accent text-primary" }}>Emendas</Link>
      <Link to="/proposicoes" onClick={aoNavegar} search={{ casa: "camara", q: "", tipo: "", numero: "", ano: "", autor: "", tema: "", tramitando: "", grupo: "", parada: 0, pagina: 1 }} activeProps={{ className: "bg-accent text-primary" }}>Projetos</Link>
      <Link to="/governadores" onClick={aoNavegar} activeProps={{ className: "bg-accent text-primary" }}>Governadores</Link>
      <Link to="/fornecedores" onClick={aoNavegar} search={{ ano: 0, casa: "" }} activeProps={{ className: "bg-accent text-primary" }}>Fornecedores</Link>
      <span aria-hidden className="mx-1 hidden h-6 w-px bg-border lg:block" />
      <Link to="/comparar" onClick={aoNavegar} search={{ casa: "camara", ano: new Date().getFullYear(), ids: "" }} activeProps={{ className: "bg-accent text-primary" }}>Comparar</Link>
      <Link to="/compatibilidade" onClick={aoNavegar} activeProps={{ className: "bg-accent text-primary" }}>Afinidade</Link>
    </>
  );
}

export function Header() {
  const [aberto, setAberto] = useState(false);
  return (
    <header className="border-b border-border bg-card shadow-card">
      <div className="border-b border-border bg-secondary"><div className="mx-auto flex max-w-6xl justify-end px-4 py-1 sm:px-6"><TamanhoFonte /></div></div>
      <div className="mx-auto max-w-6xl px-4 py-3 sm:px-6">
        <div className="flex items-center justify-between gap-4">
          <Link to="/" onClick={() => setAberto(false)} className="flex items-center gap-2 font-display text-xl font-bold tracking-tight sm:text-2xl"><span aria-hidden className="h-6 w-1.5 rounded-full bg-primary" />Plenário Aberto</Link>
          <nav aria-label="Navegação principal" className="hidden items-center gap-1 text-sm font-medium text-muted-foreground lg:flex [&_a]:inline-flex [&_a]:min-h-10 [&_a]:items-center [&_a]:rounded-md [&_a]:px-2.5 [&_a]:transition-colors [&_a:hover]:bg-secondary [&_a:hover]:text-foreground">
            <Links />
          </nav>
          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-md border lg:hidden"
            aria-label={aberto ? "Fechar menu" : "Abrir menu"}
            aria-expanded={aberto}
            aria-controls="menu-principal"
            onClick={() => setAberto((v) => !v)}
          >
            {aberto ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
          </button>
        </div>
        {aberto && (
          <nav id="menu-principal" aria-label="Navegação principal" className="mt-4 grid grid-cols-2 gap-1 border-t pt-3 text-sm font-medium lg:hidden [&_a]:flex [&_a]:min-h-11 [&_a]:items-center [&_a]:rounded-md [&_a]:px-3">
            <Links aoNavegar={() => setAberto(false)} />
          </nav>
        )}
      </div>
    </header>
  );
}

import { Link } from "@tanstack/react-router";
import type { Parlamentar } from "@/lib/fontes.functions";
import { foto } from "@/lib/foto";
import { PartidoLink, UfLink } from "@/components/Rotulos";

export function ListaParlamentares({ lista, titulo }: { lista: Parlamentar[]; titulo: string }) {
  return (
    <section className="mt-8">
      <h2 className="flex items-baseline gap-2 text-xl font-bold">{titulo}<span className="rounded-full bg-secondary px-2 py-0.5 text-sm font-semibold text-muted-foreground">{lista.length}</span></h2>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {lista.map((p) => (
          <li key={p.casa + p.id} className="cartao-link flex items-center gap-3 rounded-lg border border-border bg-card p-3">
            {p.foto ? <img src={foto(p.foto)} alt="" width={56} height={56} className="h-14 w-14 shrink-0 rounded-full bg-muted object-cover object-top" loading="lazy" /> : <div className="h-14 w-14 shrink-0 rounded-full bg-muted" />}
            <div className="min-w-0">
              {p.casa === "camara" ? <Link to="/deputado/$id" params={{ id: p.id }} className="font-semibold hover:text-primary hover:underline">{p.nome}</Link> : <Link to="/senador/$id" params={{ id: p.id }} className="font-semibold hover:text-primary hover:underline">{p.nome}</Link>}
              <div className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground"><PartidoLink sigla={p.partido} /> · <UfLink uf={p.uf} /> · {p.casa === "camara" ? "Deputado(a)" : "Senador(a)"}</div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

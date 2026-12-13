import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Search } from "lucide-react";
import { parlamentaresQuery } from "@/lib/parlamentares-query";
import { Plenario } from "@/components/Plenario";
import { Fontes, Selo } from "@/components/Fontes";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "Plenário Aberto — Monitor de parlamentares federais" },
    { name: "description", content: "Acompanhe deputados e senadores com dados oficiais da Câmara e do Senado, sempre com a fonte." },
    { property: "og:title", content: "Plenário Aberto — Monitor de parlamentares federais" },
    { property: "og:description", content: "Deputados e senadores com dados oficiais e evidência rastreável." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(parlamentaresQuery),
  component: Index,
});

function Index() {
  const { data } = useSuspenseQuery({ ...parlamentaresQuery, initialData: Route.useLoaderData() });
  const [q, setQ] = useState("");
  const nav = useNavigate();
  const dep = data.lista.filter((p) => p.casa === "camara").length;
  const sen = data.lista.length - dep;
  const partidos = new Set(data.lista.map((p) => p.partido)).size;
  return (
    <div>
      <section className="rounded-xl border border-border bg-card p-6 shadow-card sm:p-10">
        <p className="inline-flex rounded-full bg-accent px-3 py-1 text-xs font-semibold text-primary">Dados oficiais · consulta de {new Date().toLocaleDateString("pt-BR", { dateStyle: "long", timeZone: "America/Sao_Paulo" })}</p>
        <h1 className="mt-4 max-w-3xl text-3xl font-bold leading-tight sm:text-4xl md:text-5xl">Quem representa você no Congresso — e o que diz o registro oficial.</h1>
        <form className="mt-6 flex max-w-2xl gap-2" onSubmit={(e) => { e.preventDefault(); nav({ to: "/parlamentares", search: { q } }); }}>
          <label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-input bg-background px-3 focus-within:border-primary focus-within:ring-3 focus-within:ring-ring/20">
            <Search className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nome, partido, UF ou cidade" className="min-w-0 flex-1 bg-transparent py-3 outline-hidden" aria-label="Buscar parlamentar" />
          </label>
          <button className="rounded-lg bg-primary px-5 font-semibold text-primary-foreground hover:bg-primary/90">Buscar</button>
        </form>
      </section>
      <section className="mt-4 grid gap-4 sm:grid-cols-3">
        {[["Deputados em exercício", dep], ["Senadores em exercício", sen], ["Partidos representados", partidos]].map(([l, v]) => (
          <div key={l as string} className="rounded-lg border border-border bg-card p-5 shadow-card">
            <div className="text-sm text-muted-foreground">{l}</div>
            <div className="mt-1 font-display text-4xl font-bold">{v}</div>
            <div className="mt-2"><Selo tipo={l === "Partidos representados" ? "calculo" : "oficial"} url={l === "Deputados em exercício" ? data.fontes[0]?.url : data.fontes[1]?.url} explica="Contamos quantos partidos diferentes aparecem entre todos os parlamentares em exercício. A fonte publica a lista com o partido de cada um; a contagem de partidos é feita por nós." /></div>
          </div>
        ))}
      </section>
      <Plenario lista={data.lista} fontes={data.fontes} />
      {data.erros.length > 0 && <p className="mt-4 text-destructive">Aviso: {data.erros.join(", ")}.</p>}
      <section className="mt-12 grid gap-4 md:grid-cols-2">
        <div className="rounded-lg border border-border bg-card p-5 shadow-card"><h2 className="text-lg font-bold">Evidência antes de inferência</h2><p className="mt-2 text-muted-foreground">Toda informação mostra de onde veio e quando foi coletada. Um gasto alto ou um fornecedor recorrente não significa irregularidade.</p></div>
        <div className="rounded-lg border border-border bg-card p-5 shadow-card"><h2 className="text-lg font-bold">Mesmos critérios para todos</h2><p className="mt-2 text-muted-foreground">Nenhum partido, governo ou financiador interfere na seleção. <Link to="/metodologia" className="link-evidence">Leia a metodologia</Link>.</p></div>
      </section>
      <Fontes fontes={data.fontes} />
    </div>
  );
}

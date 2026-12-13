import { createFileRoute } from "@tanstack/react-router";
import { ComNoticias } from "@/components/ColunaNoticias";
import { ErroDeRota } from "@/components/ErroCarregamento";
import { useSuspenseQuery } from "@tanstack/react-query";
import { MapPin, PieChart } from "lucide-react";
import { parlamentaresQuery } from "@/lib/parlamentares-query";
import { Fontes, Selo } from "@/components/Fontes";
import { ListaParlamentares } from "@/components/ListaParlamentares";
import { PartidoLink } from "@/components/Rotulos";
import { GovernadorEstado, governadorEstadoQuery } from "@/components/GovernadorEstado";
import { EmendasEstado } from "@/components/EmendasEstado";

/** Cores neutras do gráfico, por ordem de tamanho; do sexto partido em diante, cinza. */
const CORES = ["bg-chart-1", "bg-chart-2", "bg-chart-3", "bg-chart-4", "bg-chart-5"];

const NOMES: Record<string, string> = { AC: "Acre", AL: "Alagoas", AP: "Amapá", AM: "Amazonas", BA: "Bahia", CE: "Ceará", DF: "Distrito Federal", ES: "Espírito Santo", GO: "Goiás", MA: "Maranhão", MT: "Mato Grosso", MS: "Mato Grosso do Sul", MG: "Minas Gerais", PA: "Pará", PB: "Paraíba", PR: "Paraná", PE: "Pernambuco", PI: "Piauí", RJ: "Rio de Janeiro", RN: "Rio Grande do Norte", RS: "Rio Grande do Sul", RO: "Rondônia", RR: "Roraima", SC: "Santa Catarina", SP: "São Paulo", SE: "Sergipe", TO: "Tocantins" };

export const Route = createFileRoute("/estado/$uf")({
  loader: async ({ context, params }) => {
    const [bancada, governador] = await Promise.all([
      context.queryClient.ensureQueryData(parlamentaresQuery),
      context.queryClient.ensureQueryData(governadorEstadoQuery(params.uf.toUpperCase())).catch(() => null),
    ]);
    return { bancada, governador };
  },
  head: ({ params }) => { const n = NOMES[params.uf.toUpperCase()] ?? params.uf; return { meta: [
    { title: `Representantes de ${n} — Plenário Aberto` },
    { name: "description", content: `Governador eleito, deputados e senadores de ${n}, com dados oficiais do TSE e do Congresso.` },
    { property: "og:title", content: `Representantes de ${n} — Plenário Aberto` },
    { property: "og:description", content: `Conheça o governo estadual e quem representa ${n} na Câmara e no Senado.` },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }; },
  component: Estado,
  errorComponent: ({ error, reset }) => <ErroDeRota titulo="Não foi possível consultar os representantes do estado" erro={error} reset={reset} />,
  notFoundComponent: () => <p>Estado não encontrado.</p>,
});

function Estado() {
  const uf = Route.useParams().uf.toUpperCase();
  const carregado = Route.useLoaderData();
  const { data } = useSuspenseQuery({ ...parlamentaresQuery, initialData: carregado.bancada });
  const ps = data.lista.filter((p) => p.uf === uf);
  const cont = new Map<string, number>(); for (const p of ps) cont.set(p.partido, (cont.get(p.partido) ?? 0) + 1);
  const partidos = [...cont.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const dep = ps.filter((p) => p.casa === "camara"), sen = ps.filter((p) => p.casa === "senado");
  const pct = (n: number) => `${((n / ps.length) * 100).toLocaleString("pt-BR", { maximumFractionDigits: 0 })}%`;
  return (
    <ComNoticias contexto={{ nome: NOMES[uf] ?? uf, uf, tipo: "estado" }}><div>
      <h1 className="flex flex-wrap items-center gap-3 text-3xl font-bold sm:text-4xl"><MapPin className="h-8 w-8 shrink-0 text-primary" aria-hidden />{NOMES[uf] ?? uf}<span className="rounded-md bg-accent px-2 py-0.5 text-base font-semibold text-primary">{uf}</span></h1>
      <dl className="mt-5 grid grid-cols-3 gap-3">
        {[["Deputados federais", dep.length], ["Senadores", sen.length], ["Partidos na bancada", partidos.length]].map(([l, v]) => <div key={l} className="min-w-0 rounded-lg border border-border bg-card p-4 shadow-card"><dt className="text-xs text-muted-foreground sm:text-sm">{l}</dt><dd className="mt-1 font-display text-3xl font-bold">{v}</dd></div>)}
      </dl>
      <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">Parlamentares em exercício hoje. <Selo tipo="calculo" explica="Contamos os parlamentares em exercício hoje cuja UF, informada pela Câmara e pelo Senado, é este estado." /></p>
      {ps.length > 0 && <section aria-label="Partidos da bancada" className="mt-4 rounded-lg border border-border bg-card p-5 shadow-card">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold"><PieChart className="h-5 w-5 shrink-0 text-primary" aria-hidden />Partidos da bancada</h2>
        <div role="img" aria-label={`Divisão da bancada por partido: ${partidos.map(([s, n]) => `${s} ${n}`).join(", ")}`} className="mt-4 flex h-4 gap-0.5 overflow-hidden rounded-full">
          {partidos.map(([s, n], i) => <span key={s} title={`${s}: ${n} (${pct(n)})`} className={`h-full ${CORES[i] ?? "bg-muted-foreground"}`} style={{ flexGrow: n, flexBasis: 0 }} />)}
        </div>
        <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">{partidos.map(([s, n], i) => <li key={s} className="flex items-center gap-2"><span aria-hidden className={`h-3 w-3 shrink-0 rounded-sm ${CORES[i] ?? "bg-muted-foreground"}`} /><PartidoLink sigla={s} /><span className="text-muted-foreground">{n} · {pct(n)}</span></li>)}</ul>
        <p className="mt-3 text-xs text-muted-foreground">As cores só separam os partidos neste gráfico; não são as cores oficiais das legendas.</p>
      </section>}
      <GovernadorEstado uf={uf} dados={carregado.governador} />
      <EmendasEstado uf={uf} />
      <ListaParlamentares lista={dep} titulo="Deputados" />
      <ListaParlamentares lista={sen} titulo="Senadores" />
      <Fontes fontes={data.fontes} />
    </div></ComNoticias>
  );
}

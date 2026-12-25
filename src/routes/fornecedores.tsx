import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Building2, ExternalLink } from "lucide-react";
import { rankingFornecedores } from "@/lib/fornecedores.functions";
import { dinheiro, filtroRankingFornecedores, formatarDocumento, type FiltroRankingFornecedores } from "@/lib/dossie";
import { Escolha } from "@/components/Escolha";
import { FiltrosAtivos } from "@/components/FiltrosAtivos";
import { Fontes, Selo } from "@/components/Fontes";
import { ErroDeRota } from "@/components/ErroCarregamento";

const q = (f: FiltroRankingFornecedores) => queryOptions({
  queryKey: ["ranking-fornecedores", f],
  queryFn: () => rankingFornecedores({ data: f }),
  staleTime: 3600_000,
});

export const Route = createFileRoute("/fornecedores")({
  validateSearch: filtroRankingFornecedores,
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(q(deps)),
  head: () => ({ meta: [
    { title: "Maiores fornecedores da cota parlamentar — Plenário Aberto" },
    { name: "description", content: "Empresas (CNPJ) que mais receberam da cota parlamentar na Câmara e no Senado, com total líquido, estornos e acesso ao dossiê." },
    { property: "og:title", content: "Maiores fornecedores da cota parlamentar — Plenário Aberto" },
    { property: "og:description", content: "Ranking consolidado de empresas pagas com a cota parlamentar, com cobertura explícita e fontes oficiais." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  pendingComponent: () => <p role="status" className="py-10 text-muted-foreground">Calculando os maiores fornecedores…</p>,
  errorComponent: ({ error, reset }) => <ErroDeRota titulo="Não foi possível carregar o ranking de fornecedores" erro={error} reset={reset} />,
  component: PaginaFornecedores,
});

function PaginaFornecedores() {
  const f = Route.useSearch();
  const nav = useNavigate({ from: "/fornecedores" });
  const { data } = useSuspenseQuery(q(f));
  const ir = (p: Partial<FiltroRankingFornecedores>) => nav({ search: (s) => ({ ...s, ...p }) });
  const chips = [
    ...(f.ano ? [{ rotulo: `Ano: ${f.ano}`, aoRemover: () => ir({ ano: 0 }) }] : []),
    ...(f.casa ? [{ rotulo: f.casa === "camara" ? "Câmara" : "Senado", aoRemover: () => ir({ casa: "" }) }] : []),
  ];
  const max = Math.max(1, ...data.itens.map((i) => i.total));
  return (
    <div className="min-w-0">
      <p className="label-caps flex items-center gap-2"><Building2 className="h-4 w-4" aria-hidden />Cota parlamentar (CEAP e CEAPS)</p>
      <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">Maiores fornecedores do Congresso</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">As 50 empresas (CNPJ) que mais receberam pagamentos na cota parlamentar, somando valores líquidos com estornos. Pessoas físicas (CPF) não entram no ranking público por privacidade.</p>
      <p className="mt-3 rounded-lg border border-border bg-secondary p-3 text-sm">Resumo de coletas concluídas, com dados até {data.atualizado_em ? new Date(data.atualizado_em).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }) : "a última versão disponível"}. Coletas interrompidas não entram nos valores. A atualização do resumo pode ocorrer depois da publicação das notas; confira as fontes e datas.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Escolha className="w-44" rotulo="Ano" value={String(f.ano)} onChange={(v) => ir({ ano: Number(v) })} opcoes={[{ v: "0", l: "Todos os anos na base" }, ...data.anos.map((a) => ({ v: String(a), l: String(a) }))]} />
        <Escolha className="w-48" rotulo="Casa" value={f.casa} onChange={(v) => ir({ casa: v })} opcoes={[{ v: "", l: "Câmara e Senado" }, { v: "camara", l: "Só Câmara" }, { v: "senado", l: "Só Senado" }]} />
      </div>
      <FiltrosAtivos chips={chips} aoLimpar={() => nav({ search: { ano: 0, casa: "" } })} />
      <dl className="mt-6 grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-border bg-card p-4 shadow-card"><dt className="text-xs text-muted-foreground">Empresas (CNPJ) no recorte</dt><dd className="mt-1 font-display text-2xl font-bold">{data.empresas.toLocaleString("pt-BR")}</dd></div>
        <div className="rounded-lg border border-border bg-card p-4 shadow-card"><dt className="text-xs text-muted-foreground">Total líquido pago a CNPJs</dt><dd className="mt-1 break-words font-display text-2xl font-bold">{dinheiro(data.total_empresas)}</dd></div>
        <div className="rounded-lg border border-border bg-card p-4 shadow-card"><dt className="text-xs text-muted-foreground">Total geral das notas</dt><dd className="mt-1 break-words font-display text-2xl font-bold">{dinheiro(data.total_geral)}</dd></div>
      </dl>
      <p className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <Selo tipo="calculo" explica="Agrupamos todas as notas de coletas concluídas pelo CNPJ normalizado (14 dígitos), mantendo estornos negativos no saldo líquido. Mostramos as 50 empresas com maior valor líquido." />
        <span>Valor recebido não indica irregularidade. Cobertura na base: {data.cobertura.map((c) => `${c.casa === "camara" ? "Câmara" : "Senado"} ${c.ano}`).join(" · ") || "sem cobertura"}.</span>
      </p>
      <ol className="mt-6 divide-y divide-border rounded-lg border border-border bg-card shadow-card">
        {data.itens.map((item, idx) => (
          <li key={item.documento} className="p-4">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
              <div className="min-w-0">
                <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  <span className="font-mono text-xs text-muted-foreground">#{idx + 1}</span>
                  <Link to="/fornecedor/$cnpj" params={{ cnpj: item.documento }} search={{ ano: f.ano, casa: f.casa, pagina: 1, ordem: "recentes" }} className="break-words font-semibold text-primary underline">
                    {item.nome}
                  </Link>
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  <span className="font-mono">{formatarDocumento(item.documento)}</span> · {item.categoria || "Categoria variada"} · {item.parlamentares} {item.parlamentares === 1 ? "parlamentar" : "parlamentares"} · {item.notas.toLocaleString("pt-BR")} {item.notas === 1 ? "nota" : "notas"}
                  {item.estornos > 0 && ` · estornos ${dinheiro(item.estornos)}`}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="whitespace-nowrap font-display text-lg font-bold tabular-nums">{dinheiro(item.total)}</p>
                <Link to="/fornecedor/$cnpj" params={{ cnpj: item.documento }} search={{ ano: f.ano, casa: f.casa, pagina: 1, ordem: "recentes" }} className="link-evidence inline-flex min-h-8 items-center gap-1 text-xs">Ver dossiê<ExternalLink className="h-3 w-3" aria-hidden /></Link>
              </div>
            </div>
            <div className="mt-2 h-1.5 rounded-sm bg-secondary"><div className="h-full rounded-sm bg-primary" style={{ width: `${Math.max(1, (item.total / max) * 100)}%` }} /></div>
          </li>
        ))}
        {data.itens.length === 0 && <li className="p-6 text-sm text-muted-foreground">Nenhum fornecedor encontrado com esses filtros.</li>}
      </ol>
      <Fontes fontes={data.fontes} />
    </div>
  );
}
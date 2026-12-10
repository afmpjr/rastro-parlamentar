import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Building2, ExternalLink, ArrowLeft, ArrowRight } from "lucide-react";
import { dossieFornecedor } from "@/lib/fornecedores.functions";
import { filtroDossie, formatarDocumento, dinheiro, percentualLiquido, type FiltroDossie } from "@/lib/dossie";
import { Fontes, Selo } from "@/components/Fontes";
import { ErroDeRota } from "@/components/ErroCarregamento";
import { Escolha } from "@/components/Escolha";
import { FiltrosAtivos } from "@/components/FiltrosAtivos";
import { Button } from "@/components/ui/button";

const q = (documento: string, f: FiltroDossie) => queryOptions({ queryKey: ["dossie", documento, f], queryFn: () => dossieFornecedor({ data: { documento, ...f } }), staleTime: 15 * 60_000 });
export const Route = createFileRoute("/fornecedor/$cnpj")({
  validateSearch: filtroDossie,
  loaderDeps: ({ search }) => search,
  loader: ({ context, params, deps }) => context.queryClient.ensureQueryData(q(params.cnpj, deps)),
  head: ({ loaderData }) => {
    const t = `${loaderData?.nome || "Dossiê do fornecedor"} — Plenário Aberto`;
    const d = "Despesas oficiais da cota parlamentar por fornecedor: valores líquidos, estornos, parlamentares, categorias e notas, com cobertura explícita.";
    return { meta: [{ title: t }, { name: "description", content: d }, { property: "og:title", content: t }, { property: "og:description", content: d }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] };
  },
  pendingComponent: () => <p role="status" className="py-8 text-muted-foreground">Consultando despesas do fornecedor…</p>,
  errorComponent: ({ error, reset }) => <ErroDeRota titulo="Não foi possível consultar este fornecedor agora" erro={error} reset={reset} />,
  notFoundComponent: () => <p>Fornecedor não encontrado.</p>,
  component: Fornecedor,
});
function Fornecedor() {
  const { cnpj } = Route.useParams();
  const f = Route.useSearch();
  const [quantos, setQuantos] = useState(20);
  const nav = useNavigate({ from: "/fornecedor/$cnpj" });
  const { data } = useSuspenseQuery(q(cnpj, f));
  const mudar = (p: Partial<FiltroDossie>) => nav({ search: (s) => ({ ...s, ...p, pagina: p.pagina ?? 1 }) });
  const limpar = () => mudar({ ano: 0, casa: "", ordem: "recentes", pagina: 1 });
  const paginas = Math.max(1, Math.ceil(data.quantidade / 20));
  return <article className="min-w-0">
    <p className="label-caps flex items-center gap-2"><Building2 className="h-4 w-4" aria-hidden />Dossiê do fornecedor</p>
    <h1 className="mt-2 break-words font-display text-3xl font-bold sm:text-4xl">{data.nome || "Fornecedor sem registros na base"}</h1>
    <p className="mt-2 font-mono text-sm">{cnpj.length === 11 ? "CPF" : "CNPJ"}: {formatarDocumento(data.documento)}</p>
    <p className="mt-3 max-w-3xl text-sm text-muted-foreground">Valores de despesas reembolsadas pela cota parlamentar, não o faturamento completo do fornecedor nem todos os contratos públicos. Os nomes são os informados nas notas, não uma consulta cadastral à Receita.</p>
    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
      {cnpj.length === 14 && <a className="link-evidence inline-flex items-center gap-1" href="https://solucoes.receita.fazenda.gov.br/Servicos/cnpjreva/Cnpjreva_Solicitacao.asp" target="_blank" rel="noreferrer">Consultar CNPJ na Receita<ExternalLink className="h-3 w-3" aria-hidden /></a>}
      <a className="link-evidence inline-flex items-center gap-1" href="https://portaldatransparencia.gov.br/" target="_blank" rel="noreferrer">Portal da Transparência<ExternalLink className="h-3 w-3" aria-hidden /></a>
    </div>
    <p className="mt-4 border-l-4 border-primary pl-3 text-sm text-muted-foreground">Cobertura da base: {data.cobertura.map((c) => `${c.casa === "camara" ? "Câmara" : "Senado"} ${c.ano}`).join(" · ") || "sem registros"}. Os totais abaixo consideram somente os filtros selecionados. Partido e UF refletem o cadastro disponível, não necessariamente a data da nota.</p>
    <div className="mt-5 flex flex-wrap gap-3">
      <Escolha rotulo="Ano das despesas" value={String(f.ano)} onChange={(v) => mudar({ ano: Number(v) })} opcoes={[{ v: "0", l: "Todos os anos disponíveis" }, ...data.anos.map((a) => ({ v: String(a), l: String(a) }))]} />
      <Escolha rotulo="Casa legislativa" value={f.casa} onChange={(v) => mudar({ casa: v })} opcoes={[{ v: "", l: "Câmara e Senado" }, { v: "camara", l: "Câmara" }, { v: "senado", l: "Senado" }]} />
    </div>
    <FiltrosAtivos aoLimpar={limpar} chips={[
      ...(f.ano ? [{ rotulo: `Ano: ${f.ano}`, aoRemover: () => mudar({ ano: 0 }) }] : []),
      ...(f.casa ? [{ rotulo: f.casa === "camara" ? "Câmara" : "Senado", aoRemover: () => mudar({ casa: "" }) }] : []),
    ]} />
    <dl className="mt-6 grid gap-5 border-y-2 border-foreground py-5 sm:grid-cols-3">
      <div><dt className="text-sm text-muted-foreground">Valor líquido nas notas</dt><dd className="break-words text-2xl font-bold">{dinheiro(data.total)}</dd><Selo tipo="calculo" explica="Somamos todas as notas do documento exato, em ambas as Casas e nos filtros escolhidos, incluindo valores negativos. A paginação não altera os totais." /></div>
      <div><dt className="text-sm text-muted-foreground">Estornos publicados</dt><dd className="text-2xl font-bold">{dinheiro(data.estornos)}</dd><p className="text-xs text-muted-foreground">Já descontados do valor líquido.</p></div>
      <div><dt className="text-sm text-muted-foreground">Notas e parlamentares</dt><dd className="text-2xl font-bold">{data.quantidade} · {data.parlamentares.length}</dd><p className="text-xs text-muted-foreground">Recorrência não indica irregularidade.</p></div>
    </dl>
    {data.quantidade === 0 && <div role="status" className="mt-5"><p>Nenhuma nota com estes filtros na base disponível.</p>{(f.ano > 0 || f.casa) && <Button variant="link" className="px-0" onClick={limpar}>Ver todos os registros disponíveis</Button>}</div>}
    <section className="mt-8"><h2 className="border-b pb-2 font-display text-2xl font-bold">Parlamentares nas notas</h2>
      <ul className="divide-y divide-border">{data.parlamentares.slice(0, quantos).map((p) => {
        const pct = percentualLiquido(p.total, data.total);
        return <li key={`${p.casa}-${p.id}`} className="flex flex-wrap justify-between gap-3 py-3">
          <div><Link className="link-evidence font-semibold" to={p.casa === "camara" ? "/deputado/$id" : "/senador/$id"} params={{ id: p.id }}>{p.nome}</Link><p className="text-xs text-muted-foreground">{p.casa === "camara" ? "Câmara" : "Senado"} · {[p.partido, p.uf].filter(Boolean).join("–")} · {p.notas} notas</p></div>
          <div className="text-right"><p className="font-semibold">{dinheiro(p.total)}</p><p className="text-xs text-muted-foreground">{pct == null ? "Saldo total não positivo; sem percentual" : `${pct.toFixed(1).replace(".", ",")}% do total líquido`}</p></div>
        </li>;
      })}</ul>
      {data.parlamentares.length > quantos && <Button variant="outline" className="mt-3" onClick={() => setQuantos((n) => n + 20)}>Mostrar mais parlamentares ({data.parlamentares.length - quantos} restantes)</Button>}
    </section>
    <div className="mt-8 grid gap-8 md:grid-cols-2">
      <section><h2 className="border-b pb-2 font-display text-xl font-bold">Categorias das despesas</h2><ul className="divide-y divide-border">{data.categorias.map((c) => <li key={c.nome} className="flex flex-wrap justify-between gap-2 py-3 text-sm"><span className="min-w-0 break-words">{c.nome} · {c.notas} notas</span><b>{dinheiro(c.total)}</b></li>)}</ul></section>
      <section><h2 className="border-b pb-2 font-display text-xl font-bold">Evolução por ano</h2><ul className="divide-y divide-border">{data.evolucao.map((e) => <li key={e.ano} className="flex justify-between gap-3 py-3 text-sm"><span>{e.ano}</span><b>{dinheiro(e.total)}</b></li>)}</ul></section>
    </div>
    <section className="mt-8">
      <div className="flex flex-wrap justify-between gap-3 border-b pb-2"><h2 className="font-display text-2xl font-bold">Notas uma a uma</h2><Escolha rotulo="Ordenar notas do fornecedor" value={f.ordem} onChange={(v) => mudar({ ordem: v })} opcoes={[{ v: "recentes", l: "Mais recentes" }, { v: "maior", l: "Maior valor" }]} /></div>
      <ul className="divide-y divide-border">{data.notas.map((n) => {
        const p = data.parlamentares.find((p) => p.casa === n.casa && p.id === n.parlamentar_id);
        return <li key={n.linha_hash} className="flex flex-wrap justify-between gap-3 py-4 text-sm"><div className="min-w-0 flex-1"><p className="break-words font-semibold">{n.categoria}</p><p className="mt-1 text-xs text-muted-foreground">{n.data ? n.data.slice(0, 10).split("-").reverse().join("/") : `${n.mes}/${n.ano}`} · {p?.nome || n.parlamentar_id} · {n.casa === "camara" ? "Câmara" : "Senado"}</p></div><div className="text-right"><b>{dinheiro(n.valor)}</b><p className="text-xs">{n.documento_url && /^https?:\/\//.test(n.documento_url) ? <a className="link-evidence" href={n.documento_url} target="_blank" rel="noreferrer">Ver nota oficial</a> : <span className="text-muted-foreground">Comprovante não informado</span>}</p></div></li>;
      })}</ul>
      <nav aria-label="Páginas das notas" className="mt-4 flex flex-wrap items-center gap-3"><Button variant="outline" aria-label="Página anterior de notas" disabled={f.pagina <= 1} onClick={() => mudar({ pagina: f.pagina - 1 })}><ArrowLeft className="h-4 w-4" /></Button><span role="status" className="text-sm">Página {f.pagina} de {paginas} · {data.quantidade} notas</span><Button variant="outline" aria-label="Próxima página de notas" disabled={f.pagina >= paginas} onClick={() => mudar({ pagina: f.pagina + 1 })}><ArrowRight className="h-4 w-4" /></Button></nav>
    </section>
    <Fontes fontes={data.fontes} />
  </article>;
}
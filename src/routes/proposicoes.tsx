import { createFileRoute, Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { ErroDeRota } from "@/components/ErroCarregamento";
import { queryOptions, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Search, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, FileText, Hourglass, Loader2, AlertTriangle } from "lucide-react";
import { buscarProposicoes, temasCamara, type Busca } from "@/lib/proposicoes.functions";
import { Fontes, Selo } from "@/components/Fontes";
import { Escolha } from "@/components/Escolha";
import { GRUPOS, grupoSituacao, diasParada, paradaHa, TIPOS_INDICE, type Grupo } from "@/lib/situacao";
import { FiltrosAtivos, type Chip } from "@/components/FiltrosAtivos";

const COR: Record<Grupo, string> = { aprovada: "var(--official)", votacao: "var(--chart-1)", analise: "var(--chart-3)", "sem-analise": "var(--chart-2)", arquivada: "var(--muted-foreground)", encerrada: "var(--destructive)", desconhecida: "var(--border)" };
const FINAL: Grupo[] = ["aprovada", "arquivada", "encerrada"];
function SeloSituacao({ situacao, data }: { situacao: string; data: string }) {
  const g = grupoSituacao(situacao); const dias = diasParada(data);
  const parada = !FINAL.includes(g) && dias != null && dias > 180;
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <span className="inline-flex items-center gap-1.5 border px-2 py-0.5 text-xs font-semibold uppercase tracking-wide" style={{ borderColor: COR[g], color: g === "desconhecida" ? undefined : COR[g] }} title={situacao || undefined}>
        <span className="h-2 w-2 rounded-full" style={{ background: COR[g] }} aria-hidden />{GRUPOS[g].rotulo}
      </span>
      {parada && <span className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-destructive"><Hourglass className="h-3 w-3" aria-hidden />Parada há {dias! > 730 ? `${Math.floor(dias! / 365)} anos` : `${Math.floor(dias! / 30)} meses`}</span>}
    </span>
  );
}

const str = (v: unknown) => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "");
const busca = (b: Busca) => queryOptions({ queryKey: ["busca-prop", b], queryFn: () => buscarProposicoes({ data: b }), staleTime: 600_000 });

export const Route = createFileRoute("/proposicoes")({
  validateSearch: (s: Record<string, unknown>): Busca => ({
    casa: str(s["casa"]) === "senado" ? "senado" : "camara", q: str(s["q"]), tipo: str(s["tipo"]), numero: str(s["numero"]), ano: str(s["ano"]),
    autor: str(s["autor"]), tema: str(s["tema"]), tramitando: str(s["tramitando"]), grupo: str(s["grupo"]), parada: Number(s["parada"]) === 1 || Number(s["parada"]) === 2 ? Number(s["parada"]) : 0, pagina: Math.max(1, Number(s["pagina"]) || 1),
  }),
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(busca(deps)),
  head: () => ({ meta: [
    { title: "Projetos de lei e proposições — Plenário Aberto" },
    { name: "description", content: "Busque projetos de lei, PECs e outras proposições da Câmara e do Senado por palavra, número, autor, tema ou situação." },
    { property: "og:title", content: "Busca de projetos de lei — Plenário Aberto" },
    { property: "og:description", content: "Autores, relatores, tramitação, votações e textos oficiais de cada proposição." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  errorComponent: ({ error, reset }) => <ErroDeRota titulo="Não foi possível buscar agora" erro={error} reset={reset} />,
  component: Pagina,
});

const campo = "border border-input bg-card px-3 py-2";
const TIPOS = ["PL", "PEC", "PLP", "MPV", "PDL", "PDC", "PRC", "PLV", "REQ"];
// Atalhos de pautas procuradas: preenchem a palavra-chave, que funciona nas duas casas.
const TEMAS_POPULARES = [
  { l: "Saúde", q: "saúde" }, { l: "Segurança pública", q: "segurança pública" }, { l: "Educação", q: "educação" },
  { l: "Impostos", q: "tributária" }, { l: "Meio ambiente", q: "meio ambiente" }, { l: "Trabalho", q: "trabalho" },
];
const VAZIO = { q: "", tipo: "", numero: "", ano: "", autor: "", tema: "", tramitando: "", grupo: "", parada: 0 };

function Pagina() {
  const s = Route.useSearch();
  const nav = useNavigate({ from: "/proposicoes" });
  const [f, setF] = useState(s);
  const { data, refetch, isRefetching } = useSuspenseQuery({ ...busca(s), initialData: Route.useLoaderData() });
  const temas = useQuery({ queryKey: ["temas"], queryFn: () => temasCamara(), staleTime: 86400_000, enabled: f.casa === "camara" });
  const carregandoRota = useRouterState({ select: (r) => r.status === "pending" || r.isLoading });
  const buscando = carregandoRota || isRefetching;
  const set = (k: keyof Busca) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const ir = (p: Partial<Busca>) => nav({ search: { ...f, ...p } });
  const tirar = (p: Partial<Busca>) => { setF({ ...s, ...p }); nav({ search: { ...s, ...p, pagina: 1 } }); };
  const parada = s.parada;
  const anosTxt = parada === 1 ? "1 ano" : "2 anos";
  // Com o índice completo, o servidor já devolve só os parados de todas as páginas;
  // sem ele (ex.: requerimentos), o filtro vale só para a página aberta.
  const paradaTotal = parada > 0 ? data.parada : null;
  const paradaNaPagina = parada > 0 && !paradaTotal;
  const nomeTema = (cod: string) => temas.data?.find((t) => t.cod === cod)?.nome ?? cod;
  const chips: Chip[] = [
    ...(s.q ? [{ rotulo: `Palavra: ${s.q}`, aoRemover: () => tirar({ q: "" }) }] : []),
    ...(s.tipo ? [{ rotulo: `Tipo: ${s.tipo}`, aoRemover: () => tirar({ tipo: "" }) }] : []),
    ...(s.numero ? [{ rotulo: `Número: ${s.numero}`, aoRemover: () => tirar({ numero: "" }) }] : []),
    ...(s.ano ? [{ rotulo: `Ano: ${s.ano}`, aoRemover: () => tirar({ ano: "" }) }] : []),
    ...(s.autor ? [{ rotulo: `Autor: ${s.autor}`, aoRemover: () => tirar({ autor: "" }) }] : []),
    ...(s.tema ? [{ rotulo: `Tema: ${nomeTema(s.tema)}`, aoRemover: () => tirar({ tema: "" }) }] : []),
    ...(s.tramitando ? [{ rotulo: s.tramitando === "S" ? "Em tramitação" : "Encerradas", aoRemover: () => tirar({ tramitando: "" }) }] : []),
    ...(s.grupo ? [{ rotulo: `Situação: ${GRUPOS[s.grupo as Grupo]?.rotulo ?? s.grupo}`, aoRemover: () => tirar({ grupo: "" }) }] : []),
    ...(parada ? [{ rotulo: `Parada há mais de ${parada === 1 ? "1 ano" : "2 anos"}`, aoRemover: () => tirar({ parada: 0 }) }] : []),
  ];
  const limpar = () => tirar(VAZIO);
  const itens = paradaNaPagina ? data.itens.filter((p) => paradaHa(p, parada)) : data.itens;
  const ativo = (v: string) => (v ? "border-primary ring-1 ring-primary" : "");
  return (
    <div>
      <h1 className="text-4xl font-bold">Projetos de lei e proposições</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">Procure por palavra da ementa, por tipo, número e ano (ex.: PL 2338/2023), pelo nome de quem apresentou, por tema ou situação.</p>
      <form className="mt-6 grid gap-3 md:grid-cols-6" onSubmit={(e) => { e.preventDefault(); ir({ pagina: 1 }); }}>
        <Escolha rotulo="Casa" value={f.casa} onChange={(v) => setF({ ...f, casa: v, tema: "", tramitando: "" })} opcoes={[{ v: "camara", l: "Câmara" }, { v: "senado", l: "Senado" }]} />
        <input className={`${campo} md:col-span-5 ${ativo(s.q)}`} placeholder="Palavra-chave (ex.: inteligência artificial)" value={f.q} onChange={set("q")} aria-label="Palavra-chave" />
        <Escolha rotulo="Tipo" value={f.tipo} onChange={(v) => setF({ ...f, tipo: v })} opcoes={[{ v: "", l: "Todos os tipos" }, ...TIPOS.map((t) => ({ v: t, l: t }))]} />
        <input className={`${campo} ${ativo(s.numero)}`} placeholder="Número" inputMode="numeric" value={f.numero} onChange={set("numero")} aria-label="Número" />
        <input className={`${campo} ${ativo(s.ano)}`} placeholder="Ano" inputMode="numeric" value={f.ano} onChange={set("ano")} aria-label="Ano" />
        <input className={`${campo} md:col-span-2 ${ativo(s.autor)}`} placeholder="Autor (nome)" value={f.autor} onChange={set("autor")} aria-label="Autor" />
        {f.casa === "camara" ? (
          <Escolha rotulo="Tema" value={f.tema} onChange={(v) => setF({ ...f, tema: v })} opcoes={[{ v: "", l: "Todos os temas" }, ...(temas.data ?? []).map((t) => ({ v: t.cod, l: t.nome }))]} />
        ) : (
          <Escolha rotulo="Situação" value={f.tramitando} onChange={(v) => setF({ ...f, tramitando: v })} opcoes={[{ v: "", l: "Qualquer situação" }, { v: "S", l: "Em tramitação" }, { v: "N", l: "Encerradas" }]} />
        )}
        <Escolha rotulo="Situação do projeto" value={f.grupo} onChange={(v) => setF({ ...f, grupo: v })} opcoes={[{ v: "", l: "Toda situação" }, ...(Object.keys(GRUPOS) as Grupo[]).filter((g) => g !== "desconhecida").map((g) => ({ v: g, l: GRUPOS[g].rotulo }))]} />
        <div className="flex items-center gap-3 md:col-span-5" aria-live="polite">
          <button disabled={buscando} className="flex items-center justify-center gap-2 bg-primary px-4 py-2 font-medium text-primary-foreground disabled:opacity-70">{buscando ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Search className="h-4 w-4" aria-hidden />}{buscando ? "Buscando…" : "Buscar"}</button>
          {buscando && <span className="text-sm text-muted-foreground">{f.grupo ? "Consultando a Câmara e verificando a situação de cada proposição — pode levar alguns segundos." : "Consultando a fonte oficial…"}</span>}
        </div>
      </form>
      <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="Pautas procuradas">
        <span className="text-sm text-muted-foreground">Pautas procuradas:</span>
        {TEMAS_POPULARES.map((t) => { const on = s.q === t.q; return (
          <button key={t.q} type="button" aria-pressed={on} onClick={() => tirar({ q: on ? "" : t.q })}
            className={`min-h-8 border px-3 py-1 text-sm ${on ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary"}`}>{t.l}</button>); })}
      </div>
      <FiltrosAtivos chips={chips} aoLimpar={limpar} />
      {data.erro ? (
        <div role="alert" className="mt-6 flex flex-col gap-4 border border-destructive bg-destructive/5 p-4 sm:flex-row sm:items-start">
          <AlertTriangle className="h-5 w-5 shrink-0 text-destructive" aria-hidden />
          <div className="flex-1">
            <p className="font-semibold text-destructive">Não foi possível concluir a busca</p>
            <p className="mt-1 text-sm text-muted-foreground">{data.erro} Nenhum resultado foi carregado.</p>
          </div>
          <button type="button" disabled={buscando} onClick={() => void refetch()} className="flex shrink-0 items-center justify-center gap-2 border border-input bg-card px-4 py-2 text-sm font-medium disabled:opacity-60">
            {isRefetching ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Search className="h-4 w-4" aria-hidden />}
            {isRefetching ? "Consultando…" : "Tentar novamente"}
          </button>
        </div>
      ) : (
      <div className={buscando ? "pointer-events-none opacity-50 transition-opacity" : "transition-opacity"} aria-busy={buscando}>
      <p className="mt-6 text-sm text-muted-foreground">
        {data.erro ? "" : paradaTotal ? `${paradaTotal.total.toLocaleString("pt-BR")} projeto(s) parado(s) há mais de ${anosTxt} em todos os resultados · página ${s.pagina} de ${Math.max(1, data.paginas)}` : (data.filtradoNaPagina ? `${data.itens.length} de ${data.filtradoNaPagina} proposições desta página estão em "${GRUPOS[s.grupo as Grupo]?.rotulo}" · página ${s.pagina} de ${Math.max(1, data.paginas)} (${(data.total ?? 0).toLocaleString("pt-BR")} no total, sem o filtro de situação). A Câmara não permite filtrar por situação na origem, então o filtro é aplicado página a página.` : `${(data.total ?? 0).toLocaleString("pt-BR")} resultado(s) · página ${s.pagina} de ${Math.max(1, data.paginas)}`)}
        {!s.ano && !s.numero && s.casa === "senado" && !s.q && !s.autor && !s.tipo ? " Sem filtros, mostramos as do ano atual." : ""}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <span className="text-sm text-muted-foreground">Sem andamento:</span>
        {([[0, "Todas"], [1, "Paradas há +1 ano"], [2, "Paradas há +2 anos"]] as const).map(([n, l]) => (
          <button key={n} type="button" aria-pressed={parada === n} onClick={() => tirar({ parada: n })}
            className={`min-h-8 border px-3 py-1 text-sm ${parada === n ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary"}`}>{l}</button>
        ))}
        {paradaTotal && <span className="text-sm" aria-live="polite"><b>{paradaTotal.total.toLocaleString("pt-BR")}</b> encontrado(s) em todos os resultados</span>}
        {paradaNaPagina && <span className="text-sm" aria-live="polite"><b>{itens.length}</b> de {data.itens.length} desta página</span>}
        <Selo tipo="calculo" explica={`Mostra só as proposições ainda não concluídas (nem aprovadas, arquivadas ou encerradas) cuja última mudança de situação na fonte oficial foi há mais de 1 ou 2 anos. Na Câmara, a contagem cobre todos os resultados (${TIPOS_INDICE.join(", ")} apresentados desde 2003), a partir dos arquivos oficiais coletados todo dia; a situação de cada item exibido é conferida ao vivo. No Senado, cobre todos os resultados da busca. Para outros tipos (como requerimentos), vale só para a página aberta.`} />
      </div>
      {paradaTotal && s.casa === "camara" && (
        <p className="mt-2 text-xs text-muted-foreground">
          Contagem sobre {paradaTotal.tipos?.join(", ")} apresentados desde 2003, com a situação oficial coletada em {new Date(paradaTotal.atualizado).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}; os mais antigos sem andamento aparecem primeiro.
          {paradaTotal.autorLimitado && " Este autor tem muitos projetos: a contagem considera os 1.500 mais recentes."}
        </p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
        {(Object.keys(GRUPOS) as Grupo[]).filter((g) => g !== "desconhecida").map((g) => <span key={g} className="inline-flex items-center gap-1.5" title={GRUPOS[g].explica}><span className="h-2 w-2 rounded-full" style={{ background: COR[g] }} aria-hidden />{GRUPOS[g].rotulo}</span>)}
        <span className="inline-flex items-center gap-1 text-destructive"><Hourglass className="h-3 w-3" aria-hidden />Parada: sem movimentação há mais de 6 meses</span>
        <Selo tipo="calculo" explica="Agrupamos a situação oficial de cada proposição por palavras do texto publicado pela fonte (ex.: 'Arquivada', 'Aguardando Designação de Relator', 'Pronta para Pauta'). 'Parada' significa que a última mudança de situação foi há mais de 180 dias. A situação oficial completa aparece logo abaixo de cada selo." />
      </div>
      <ul className="mt-3 divide-y divide-border border-y border-border">
        {itens.map((p) => (
          <li key={p.id}>
            <Link to="/proposicao/$casa/$id" params={{ casa: p.casa, id: p.id }} className="block border-l-4 py-4 pl-4 hover:bg-muted/50" style={{ borderColor: COR[grupoSituacao(p.situacao)] }}>
              <div className="flex flex-wrap items-baseline gap-x-3">
                <FileText className="h-4 w-4 self-center text-primary" aria-hidden />
                <span className="font-bold">{p.identificacao}</span>
                <span className="text-sm text-muted-foreground">{p.data.split("-").reverse().join("/")}</span>
              </div>
              <div className="mt-1"><SeloSituacao situacao={p.situacao} data={p.dataSituacao} /></div>
              {p.situacao && <p className="mt-1 text-xs text-muted-foreground">Situação oficial: {p.situacao}{p.dataSituacao && ` · desde ${p.dataSituacao.split("-").reverse().join("/")}`}</p>}
              {p.orgao && <p className="mt-1 text-xs font-medium text-primary">Órgão informado pela fonte: {p.orgao} · Abra para ver como acompanhar</p>}
              <p className="mt-1 line-clamp-2">{p.ementa}</p>
              {p.autoria && <p className="mt-1 text-sm text-muted-foreground">{p.autoria}</p>}
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex items-center gap-3">
        <button disabled={s.pagina <= 1} onClick={() => nav({ search: { ...s, pagina: 1 } })} aria-label="Primeira página" className="border border-input px-2 py-1 disabled:opacity-40"><ChevronsLeft className="h-4 w-4" aria-hidden /></button>
        <button disabled={s.pagina <= 1} onClick={() => nav({ search: { ...s, pagina: s.pagina - 1 } })} className="flex items-center gap-1 border border-input px-3 py-1 disabled:opacity-40"><ChevronLeft className="h-4 w-4" aria-hidden />Anterior</button>
        <span className="text-sm">Página {s.pagina} de {Math.max(1, data.paginas)} · {(data.total ?? 0).toLocaleString("pt-BR")} resultados</span>
        <button disabled={!data.temMais} onClick={() => nav({ search: { ...s, pagina: s.pagina + 1 } })} className="flex items-center gap-1 border border-input px-3 py-1 disabled:opacity-40">Próxima<ChevronRight className="h-4 w-4" aria-hidden /></button>
        <button disabled={!data.temMais} onClick={() => nav({ search: { ...s, pagina: data.paginas } })} aria-label="Última página" className="border border-input px-2 py-1 disabled:opacity-40"><ChevronsRight className="h-4 w-4" aria-hidden /></button>
      </div>
      {itens.length === 0 && <p className="py-6 text-sm text-muted-foreground">Nenhuma proposição encontrada{paradaTotal ? ` parada há mais de ${anosTxt} com esses filtros.` : paradaNaPagina ? ` parada há mais de ${anosTxt} nesta página. Use "Próxima" para examinar as seguintes.` : s.grupo ? ` em "${GRUPOS[s.grupo as Grupo]?.rotulo}" nesta página. Use "Próxima" para examinar as seguintes.` : " com esses filtros."}{chips.length > 0 && <> <button type="button" className="font-semibold underline" onClick={limpar}>Limpar filtros</button></>}</p>}
      </div>
      )}
      <Fontes fontes={data.fontes} />
    </div>
  );
}

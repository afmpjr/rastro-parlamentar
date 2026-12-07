import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ErroCarregamento } from "@/components/ErroCarregamento";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState, type ReactNode } from "react";
import { PartidoLink, UfLink } from "@/components/Rotulos";
import { GitCompare, X, Plus, Search } from "lucide-react";
import { parlamentaresQuery } from "@/lib/parlamentares-query";
import { compararParlamentares } from "@/lib/alinhamento.functions";
import { Fontes, Selo } from "@/components/Fontes";
import { Button } from "@/components/ui/button";
import { Escolha } from "@/components/Escolha";
import { Marcar, Segmentos } from "@/components/Controles";
import { foto } from "@/lib/foto";
import { rotuloVoto } from "@/lib/votos-label";
import { FiltrosAtivos, type Chip } from "@/components/FiltrosAtivos";
import { comAusencia, contemTermos, duplaDivergiu, naturezaVotacao } from "@/lib/filtros-votacao";

type S = { casa: string; ano: number; ids: string };
const ANO = new Date().getFullYear();
export const Route = createFileRoute("/comparar")({
  validateSearch: (s: Record<string, unknown>): S => ({ casa: s["casa"] === "senado" ? "senado" : "camara", ano: Number(s["ano"]) || ANO, ids: typeof s["ids"] === "string" ? s["ids"] : typeof s["ids"] === "number" ? String(s["ids"]) : "" }),
  loader: ({ context }) => context.queryClient.ensureQueryData(parlamentaresQuery),
  head: () => ({ meta: [
    { title: "Comparar votos de parlamentares — Plenário Aberto" },
    { name: "description", content: "Compare até três deputados ou senadores: quantas vezes votaram igual, onde divergiram e quanto seguem o próprio partido." },
    { property: "og:title", content: "Comparar perfis de votação — Plenário Aberto" },
    { property: "og:description", content: "Concordância e divergências nas votações nominais do plenário, com fonte oficial." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: Comparar,
});

const campo = "border border-input bg-card px-3 py-2";
const corVoto = (v: string) => (v === "Sim" ? "text-primary font-bold" : v === "Não" ? "font-bold" : "text-muted-foreground");

function Slot({ opcoes, onPick, rotulo, lado }: { opcoes: { id: string; nome: string; partido: string; uf: string }[]; onPick: (id: string) => void; rotulo: string; lado: string }) {
  const [b, setB] = useState("");
  const sug = b.length >= 2 ? opcoes.filter((p) => `${p.nome} ${p.partido} ${p.uf}`.toLowerCase().includes(b.toLowerCase())).slice(0, 8) : [];
  return (
    <div className="relative">
      <div className="flex aspect-[3/4] w-full items-center justify-center border-2 border-dashed border-border text-muted-foreground"><Plus className="h-8 w-8" aria-hidden /></div>
      <input className={`${campo} mt-2 w-full`} placeholder={rotulo} value={b} onChange={(e) => setB(e.target.value)} aria-label={rotulo} />
      {sug.length > 0 && <ul className={`absolute z-10 mt-1 w-full min-w-56 border border-border bg-card shadow ${lado}`}>{sug.map((p) => <li key={p.id}><Button variant="ghost" className="h-auto w-full justify-start whitespace-normal rounded-none px-3 py-2 text-left text-sm hover:bg-muted" onClick={() => { onPick(p.id); setB(""); }}>{p.nome} <span className="text-muted-foreground">({p.partido}-{p.uf})</span></Button></li>)}</ul>}
    </div>
  );
}

function Comparar() {
  const s = Route.useSearch();
  const nav = useNavigate({ from: "/comparar" });
  const { data: lista } = useSuspenseQuery({ ...parlamentaresQuery, initialData: Route.useLoaderData() });
  const ids = s.ids.split(",").filter(Boolean).slice(0, 3);
  const daCasa = useMemo(() => lista.lista.filter((p) => p.casa === s.casa), [lista, s.casa]);
  const [modo, setModo] = useState<"todas" | "diverge" | "igual">("diverge");
  const [dif, setDif] = useState(false);
  const [filtro, setFiltro] = useState<{ id: string; tipo: "votou" | "Sim" | "Não" | "outros" } | null>(null);
  const [busca, setBusca] = useState("");
  const [natureza, setNatureza] = useState<"todas" | "merito" | "procedimento">("todas");
  const [ausencia, setAusencia] = useState(false);
  const [dupla, setDupla] = useState<readonly [string, string] | null>(null);
  const irParaTabela = () => requestAnimationFrame(() => document.getElementById("votacoes")?.scrollIntoView({ behavior: "smooth" }));
  const setIds = (n: string[]) => nav({ search: { ...s, ids: n.join(",") } });
  const r = useQuery({ queryKey: ["comparar", s.casa, s.ano, ids.join(",")], queryFn: () => compararParlamentares({ data: { casa: s.casa, ano: s.ano, ids } }), enabled: ids.length >= 1, staleTime: 3600_000 });
  const info = (id: string) => daCasa.find((p) => p.id === id);
  const perfil = (id: string) => r.data?.perfis.find((p) => p.id === id);
  const nome = (id: string) => info(id)?.nome ?? perfil(id)?.nome ?? id;
  const slots = [0, 1, 2].map((i) => ids[i] ?? "");
  const livres = daCasa.filter((p) => !ids.includes(p.id));
  const pct = (a: string, b: string) => { const p = r.data?.pares.find((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a)); return p && p.comum ? `${Math.round((p.iguais / p.comum) * 100)}%` : "—"; };
  const carregando = r.isLoading && ids.length > 0;
  const val = (id: string, f: (p: NonNullable<ReturnType<typeof perfil>>) => string) => { if (!id) return ""; const p = perfil(id); return p ? f(p) : carregando ? "…" : "—"; };
  type Linha = { rotulo: string; v: (id: string) => string; r?: (id: string) => ReactNode };
  const ROT = { votou: "votou", Sim: "votou Sim", "Não": "votou Não", outros: "registrou outro voto" } as const;
  const contador = (tipo: keyof typeof ROT, f: (p: NonNullable<ReturnType<typeof perfil>>) => string) => (id: string) => {
    const t = val(id, f); if (!perfil(id) || ids.length < 1 || t === "0") return t;
    return <Button variant="ghost" className="h-auto whitespace-normal rounded-none p-0 font-semibold text-primary underline decoration-dotted underline-offset-2" title="" onClick={() => { setFiltro({ id, tipo }); setModo("todas"); irParaTabela(); }} aria-label={`Ver as votações em que ${nome(id)} ${ROT[tipo]}`}>{t}</Button>;
  };
  const secoes: { titulo: string; linhas: Linha[]; explica?: string }[] = [
    { titulo: "Perfil", linhas: [
      { rotulo: "Partido", v: (id) => (id ? info(id)?.partido ?? perfil(id)?.partido ?? "" : ""), r: (id) => (id ? <PartidoLink sigla={info(id)?.partido ?? perfil(id)?.partido ?? ""} /> : "") },
      { rotulo: "Estado", v: (id) => (id ? info(id)?.uf ?? perfil(id)?.uf ?? "" : ""), r: (id) => (id ? <UfLink uf={info(id)?.uf ?? perfil(id)?.uf ?? ""} /> : "") },
      { rotulo: "Casa", v: (id) => (id ? (s.casa === "camara" ? "Câmara" : "Senado") : "") },
    ] },
    { titulo: `Votações ${s.ano}`, explica: "Contamos as votações nominais do plenário no ano. 'Participou de' são as votações em que a pessoa aparece na lista oficial de votos. Presença é essa parte sobre o total. 'Segue o partido' compara o voto Sim/Não com o que a maioria da bancada dela votou. 'Vota com o governo' e 'Vota com a oposição' (só na Câmara) comparam o voto Sim/Não com a orientação oficial que a liderança registrou em cada votação; ficam de fora as votações em que a liderança liberou a bancada, obstruiu ou não orientou. Clique num número para ver essas votações na tabela abaixo.", linhas: [
      { rotulo: "Participou de", v: (id) => val(id, (p) => `${p.total} de ${p.totalVotacoes}`), r: contador("votou", (p) => `${p.total} de ${p.totalVotacoes}`) },
      { rotulo: "Presença", v: (id) => val(id, (p) => (p.totalVotacoes ? `${Math.round((p.total / p.totalVotacoes) * 100)}%` : "—")) },
      { rotulo: "Votou Sim", v: (id) => val(id, (p) => String(p.sim)), r: contador("Sim", (p) => String(p.sim)) },
      { rotulo: "Votou Não", v: (id) => val(id, (p) => String(p.nao)), r: contador("Não", (p) => String(p.nao)) },
      { rotulo: "Outros votos", v: (id) => val(id, (p) => String(p.outros)), r: contador("outros", (p) => String(p.outros)) },
      { rotulo: "Segue o partido", v: (id) => val(id, (p) => (p.fidelidade == null ? "—" : `${p.fidelidade}%`)) },
      ...(s.casa === "camara" && r.data?.perfis.some((p) => p.governo != null || p.oposicao != null) ? [
        { rotulo: "Vota com o governo", v: (id: string) => val(id, (p) => (p.governo == null ? "—" : `${p.governo}% de ${p.comGoverno}`)) },
        { rotulo: "Vota com a oposição", v: (id: string) => val(id, (p) => (p.oposicao == null ? "—" : `${p.oposicao}% de ${p.comOposicao}`)) },
      ] : []),
    ] },
  ];
  const par = (a: string, b: string) => r.data?.pares.find((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a));
  const duplas = ids.flatMap((a, i) => ids.slice(i + 1).map((b) => [a, b] as const));
  const idx = (id: string) => r.data?.perfis.findIndex((p) => p.id === id) ?? -1;
  const passa = (v: { votos: string[] }) => { if (!filtro) return true; const x = v.votos[idx(filtro.id)] ?? ""; return filtro.tipo === "votou" ? x !== "" : filtro.tipo === "outros" ? x !== "" && x !== "Sim" && x !== "Não" : x === filtro.tipo; };
  const passaDupla = (v: { votos: string[] }) => !dupla || duplaDivergiu(v.votos, idx(dupla[0]), idx(dupla[1]));
  const todas = r.data?.votacoes ?? [];
  const vots = todas.filter((v) => (modo === "todas" || (modo === "diverge" ? v.diverge : v.igual)) && passa(v) && passaDupla(v)
    && (natureza === "todas" || naturezaVotacao(v.decidia) === natureza) && (!ausencia || comAusencia(v.votos))
    && contemTermos([v.identificacao, v.ementa, v.decidia, v.descricao], busca));
  const ROT_MODO = { todas: "", diverge: "Divergiram", igual: "Votaram igual" } as const;
  const chips: Chip[] = [
    ...(busca.trim() ? [{ rotulo: `Busca: ${busca.trim()}`, aoRemover: () => setBusca("") }] : []),
    ...(modo !== "todas" ? [{ rotulo: ROT_MODO[modo], aoRemover: () => setModo("todas") }] : []),
    ...(natureza !== "todas" ? [{ rotulo: natureza === "merito" ? "Só mérito" : "Urgências e procedimentos", aoRemover: () => setNatureza("todas") }] : []),
    ...(ausencia ? [{ rotulo: "Com ausência", aoRemover: () => setAusencia(false) }] : []),
    ...(dupla ? [{ rotulo: `Divergências: ${nome(dupla[0]).split(" ")[0]} × ${nome(dupla[1]).split(" ")[0]}`, aoRemover: () => setDupla(null) }] : []),
    ...(filtro ? [{ rotulo: `${nome(filtro.id).split(" ")[0]} ${ROT[filtro.tipo]}`, aoRemover: () => setFiltro(null) }] : []),
  ];
  const limparTabela = () => { setBusca(""); setModo("todas"); setNatureza("todas"); setAusencia(false); setDupla(null); setFiltro(null); };
  const cols = "grid grid-cols-[5.25rem_repeat(3,minmax(0,1fr))] gap-x-2 sm:grid-cols-[8rem_repeat(3,minmax(0,1fr))] sm:gap-x-3 md:grid-cols-[11rem_repeat(3,minmax(0,1fr))]";
  return (
    <div>
      <h1 className="flex items-start gap-3 text-3xl sm:text-4xl font-bold"><GitCompare className="h-8 w-8 text-primary" aria-hidden />Comparar parlamentares</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">Coloque até três parlamentares da mesma casa lado a lado. Os números de votação consideram as votações nominais do plenário no ano escolhido.</p>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Escolha className="w-40" rotulo="Casa" value={s.casa} onChange={(v) => nav({ search: { casa: v, ano: s.ano, ids: "" } })} opcoes={[{ v: "camara", l: "Câmara" }, { v: "senado", l: "Senado" }]} />
        <Escolha className="w-28" rotulo="Ano" value={String(s.ano)} onChange={(v) => nav({ search: { ...s, ano: Number(v) } })} opcoes={[ANO, ANO - 1, ANO - 2, ANO - 3].map((a) => ({ v: String(a), l: String(a) }))} />
        <Marcar checked={dif} onChange={setDif}>Destacar diferenças</Marcar>
      </div>

      <div className="mt-6 sm:overflow-x-auto">
        <div className="sm:min-w-[640px]">
          <div className={`${cols} border-b-2 border-foreground pb-4`}>
            <div />
            {slots.map((id, i) => id ? (
              <div key={id} className="relative">
                <Button variant="ghost" onClick={() => setIds(ids.filter((x) => x !== id))} aria-label={`Remover ${nome(id)}`} className="absolute right-1 top-1 h-auto rounded-none bg-background/90 p-1"><X className="h-4 w-4" aria-hidden /></Button>
                {info(id)?.foto ? <img src={foto(info(id)?.foto ?? "")} alt="" className="aspect-[3/4] w-full border border-border object-cover" /> : <div className="aspect-[3/4] w-full bg-muted" />}
                {s.casa === "camara" ? <Link to="/deputado/$id" params={{ id }} className="mt-2 block break-words text-sm font-bold underline sm:text-base">{nome(id)}</Link> : <Link to="/senador/$id" params={{ id }} className="mt-2 block break-words text-sm font-bold underline sm:text-base">{nome(id)}</Link>}
              </div>
            ) : <Slot key={`v${i}`} lado={i === 2 ? "right-0" : i === 1 ? "left-1/2 -translate-x-1/2 sm:left-0 sm:translate-x-0" : "left-0"} opcoes={livres} onPick={(n) => setIds([...ids, n])} rotulo={ids.length ? "Comparar com…" : "Buscar parlamentar"} />)}
          </div>
          {secoes.map((sec) => sec.linhas.length > 0 && (
            <div key={sec.titulo}>
              <h2 className="mt-6 flex items-center gap-2 pb-1 text-lg font-bold text-primary">{sec.titulo}{sec.explica && <Selo tipo="calculo" explica={sec.explica} />}</h2>
              {sec.linhas.map((l) => { const vs = slots.map((id) => l.v(id)); const cheios = vs.filter(Boolean); const difere = dif && cheios.length > 1 && new Set(cheios).size > 1; return (
                <div key={l.rotulo} className={`${cols} border-t border-border py-2 text-sm ${difere ? "bg-highlight/40" : ""}`}>
                  <div className="break-words text-xs font-semibold text-muted-foreground sm:text-sm">{l.rotulo}</div>
                  {vs.map((x, i) => <div key={i} className="min-w-0 break-words">{l.r ? l.r(slots[i] ?? "") : x}</div>)}
                </div>); })}
            </div>
          ))}
        </div>
      </div>
      {duplas.length > 0 && (
        <section className="mt-8">
          <h2 className="flex items-center gap-2 text-lg font-bold text-primary">Concordância: quantas vezes votaram igual <Selo tipo="calculo" explica="Para cada dupla, pegamos só as votações em que os dois votaram Sim ou Não (ausências, abstenções e 'presente sem voto' ficam de fora). A porcentagem é a parte dessas votações em que os dois deram o mesmo voto." /></h2>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">Considera só as votações em que os dois votaram Sim ou Não. 100% quer dizer que, sempre que ambos votaram, escolheram o mesmo lado.</p>
          <ul className="mt-3 space-y-3">
            {duplas.map(([a, b]) => { const p = par(a, b); const pc = p && p.comum ? Math.round((p.iguais / p.comum) * 100) : null; return (
              <li key={a + b} className={`border bg-card p-3 ${dupla && dupla[0] === a && dupla[1] === b ? "border-primary ring-1 ring-primary" : "border-border"}`}>
                <div className="flex flex-wrap items-baseline justify-between gap-2"><span className="font-semibold">{nome(a)} <span className="text-muted-foreground">e</span> {nome(b)}</span><span className="text-2xl font-bold">{carregando ? "…" : pc == null ? "—" : `${pc}%`}</span></div>
                <div className="mt-2 h-2 w-full bg-muted"><div className="h-2 bg-primary" style={{ width: `${pc ?? 0}%` }} /></div>
                <p className="mt-1 text-sm text-muted-foreground">{carregando ? "Calculando…" : !p || !p.comum ? "Nenhuma votação em que os dois tenham votado Sim ou Não." : `Votaram igual em ${p.iguais} de ${p.comum} votações em que ambos votaram Sim ou Não; divergiram em ${p.comum - p.iguais}.`}</p>
                {p && p.comum > p.iguais && r.data && <Button variant="ghost" type="button" className="mt-2 h-auto whitespace-normal rounded-none px-0 text-sm font-semibold text-primary underline underline-offset-2" onClick={() => { setDupla([a, b]); setModo("todas"); setFiltro(null); irParaTabela(); }}>Ver as {p.comum - p.iguais} votações em que divergiram ↓</Button>}
              </li>); })}
          </ul>
        </section>
      )}
      {r.error && <ErroCarregamento className="mt-6" titulo="Não foi possível comparar agora" erro={r.error} aoTentar={() => void r.refetch()} />}

      {r.data && ids.length >= 1 && (
        <section id="votacoes" className="mt-10 scroll-mt-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-foreground pb-1">
            <h2 className="text-2xl font-bold">Votação a votação</h2>
            <Segmentos rotulo="Mostrar votações" value={modo} onChange={setModo} opcoes={[{ v: "todas", l: "Todas" }, { v: "diverge", l: "Divergiram" }, { v: "igual", l: "Votaram igual" }]} />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <label className={`relative flex min-w-full flex-1 sm:min-w-[16rem] items-center ${busca.trim() ? "ring-1 ring-primary" : ""}`}>
              <Search className="pointer-events-none absolute left-3 h-4 w-4 text-muted-foreground" aria-hidden />
              <input type="search" className={`${campo} w-full pl-9 ${busca.trim() ? "border-primary" : ""}`} placeholder="Buscar por número (PL 4921), tema ou palavra da ementa" value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar votações" />
            </label>
            <Segmentos rotulo="Tipo de votação" value={natureza} onChange={setNatureza} opcoes={[{ v: "todas", l: "Todos os tipos" }, { v: "merito", l: "Só mérito" }, { v: "procedimento", l: "Urgências e procedimentos" }]} />
            <Marcar checked={ausencia} onChange={setAusencia}>Só com ausência</Marcar>
            <Selo tipo="calculo" explica="'Mérito' é quando se vota o conteúdo do texto (o projeto, um substitutivo, uma emenda ou o parecer). 'Urgências e procedimentos' decidem o rito: pedido de urgência, retirada de pauta, adiamento ou recurso. A classificação usa palavras da descrição oficial de cada votação. 'Com ausência' mostra votações em que algum dos parlamentares comparados não aparece na lista oficial de votos." />
          </div>
          <FiltrosAtivos chips={chips} aoLimpar={limparTabela} />
          <p className="mt-2 h-auto whitespace-normal rounded-none px-0 text-sm text-muted-foreground" aria-live="polite">Mostrando <b className="text-foreground">{vots.length}</b> de {todas.length} votações{chips.length === 1 && <> · <Button variant="ghost" type="button" className="h-auto rounded-none p-0 font-semibold underline" onClick={limparTabela}>Limpar</Button></>}</p>
          <ul className="mt-2 divide-y divide-border md:hidden">
            {vots.slice(0, 200).map((v) => (
              <li key={v.id} className={`py-3 text-sm ${v.diverge ? "bg-highlight/25 px-2" : ""}`}>
                <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">{v.data.split("-").reverse().join("/")}{v.diverge && <span className="border border-foreground px-1 text-[10px] font-semibold uppercase tracking-wide text-foreground">Divergência</span>}</p>
                {v.idProp ? <Link to="/proposicao/$casa/$id" params={{ casa: s.casa, id: v.idProp }} className="font-bold underline">{v.identificacao || "Ver proposição"}</Link> : <span className="font-bold">{v.identificacao}</span>}
                {v.ementa && <p className="line-clamp-2">{v.ementa}</p>}
                {v.decidia && <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-primary">Em votação: {v.decidia}</p>}
                <details className="mt-1 text-xs"><summary className="cursor-pointer text-primary">Detalhes da votação</summary><p className="text-muted-foreground">{v.descricao}</p></details>
                <dl className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1">
                  {v.votos.map((x, i) => { const rv = rotuloVoto(x); return (
                    <div key={i} className="contents"><dt className="min-w-0 truncate text-muted-foreground">{r.data.perfis[i]?.nome}</dt><dd className={corVoto(x)}>{rv || "—"}</dd></div>); })}
                </dl>
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto md:block">
            <table className="mt-2 w-full text-sm">
              <thead><tr className="text-left"><th className="py-2 pr-3">Data</th><th className="pr-3">Votação</th>{r.data.perfis.map((p) => <th key={p.id} className="pr-3">{p.nome.split(" ")[0]}</th>)}</tr></thead>
              <tbody>
                {vots.slice(0, 200).map((v) => (
                  <tr key={v.id} className={`border-t border-border align-top ${v.diverge ? "bg-highlight/25" : ""}`}>
                    <td className="py-2 pr-3 whitespace-nowrap">{v.data.split("-").reverse().join("/")}{v.diverge && <span className="mt-1 block w-fit border border-foreground px-1 text-[10px] font-semibold uppercase tracking-wide">Divergência</span>}</td>
                    <td className="py-2 pr-3">
                      {v.idProp ? <Link to="/proposicao/$casa/$id" params={{ casa: s.casa, id: v.idProp }} className="font-bold underline">{v.identificacao || "Ver proposição"}</Link> : <span className="font-bold">{v.identificacao}</span>}
                      {v.ementa && <p className="line-clamp-2">{v.ementa}</p>}
                      {v.decidia && <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-primary">Em votação: {v.decidia}</p>}
                      <p className="text-xs text-muted-foreground">{v.descricao}</p>
                    </td>
                    {v.votos.map((x, i) => { const r = rotuloVoto(x); return (
                      <td key={i} className={`pr-3 ${corVoto(x)}`}>
                        {r || "—"}
                        {r !== "" && r !== x && <span className="block text-[10px] font-normal text-muted-foreground">{x}</span>}
                      </td>); })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {vots.length === 0 && <p className="py-6 text-sm text-muted-foreground">Nenhuma votação com esses filtros. <Button variant="ghost" type="button" className="h-auto rounded-none p-0 font-semibold underline" onClick={limparTabela}>Limpar filtros</Button></p>}
          {vots.length > 200 && <p className="mt-2 h-auto whitespace-normal rounded-none px-0 text-sm text-muted-foreground">Mostrando as 200 mais recentes.</p>}
        </section>
      )}
      {r.data && <Fontes fontes={r.data.fontes} />}
    </div>
  );
}

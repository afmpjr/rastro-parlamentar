import { EscolhaData } from "@/components/Controles";
import { useMemo, useState } from "react";
import { Vote, ExternalLink, Check, X as XIcon, Search } from "lucide-react";
import { contemTermos } from "@/lib/filtros-votacao";
import { Selo } from "@/components/Fontes";
import { contar } from "./Desempenho";
import { rotuloVoto } from "@/lib/votos-label";

export type VotoItem = { data: string; voto: string; titulo: string; descricao?: string; aprovada?: boolean | null; url?: string };

/** Como o parlamentar votou num período escolhido. */
export function PainelVotos({ votos, carregando, erro, extra, embutido = false }: { votos: VotoItem[]; carregando?: boolean; erro?: string | undefined; extra?: React.ReactNode; embutido?: boolean }) {
  const datas = votos.map((v) => v.data).sort();
  const [de, setDe] = useState(""); const [ate, setAte] = useState(""); const [voto, setVoto] = useState(""); const [n, setN] = useState(30); const [busca, setBusca] = useState("");
  const noPeriodo = useMemo(() => votos.filter((v) => (!de || v.data >= de) && (!ate || v.data <= ate) && contemTermos([v.titulo, v.descricao], busca)), [votos, de, ate, busca]);
  const resumo = contar(noPeriodo.map((v) => rotuloVoto(v.voto) || "Sem registro"));
  const lista = voto ? noPeriodo.filter((v) => (rotuloVoto(v.voto) || "Sem registro") === voto) : noPeriodo;
  
  return (
    <section className={embutido ? "min-w-0" : "mt-12"}>
      <h2 className={embutido ? "flex items-center gap-2 border-b pb-3 font-display text-2xl font-bold" : "flex items-center gap-2 border-b-2 border-foreground pb-1 text-2xl font-bold"}><Vote className="h-6 w-6 text-primary" aria-hidden />Como votou no período</h2>
      <div className="mt-3 flex flex-wrap items-end gap-3">
        {extra}
        <div className="text-xs">De<br /><EscolhaData rotulo="Data inicial" value={de} min={datas[0]} max={ate || datas.at(-1)} onChange={setDe} /></div>
        <div className="text-xs">Até<br /><EscolhaData rotulo="Data final" value={ate} min={de || datas[0]} max={datas.at(-1)} onChange={setAte} /></div>
        <label className="relative flex min-w-[14rem] flex-1 items-center text-xs">
          <Search className="pointer-events-none absolute left-3 h-4 w-4 text-muted-foreground" aria-hidden />
          <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar votações por tema ou número"
            placeholder="Buscar por tema ou número (ex.: PL 4921, aposentadoria)" className={`w-full border bg-card py-2 pl-9 pr-3 text-sm ${busca.trim() ? "border-primary ring-1 ring-primary" : "border-input"}`} />
        </label>
        {(de || ate || voto || busca) && <button className="border border-border px-2 py-1 text-xs hover:border-foreground" onClick={() => { setDe(""); setAte(""); setVoto(""); setBusca(""); }}>Limpar</button>}
      </div>
      {carregando ? <p className="mt-4 text-sm text-muted-foreground">Lendo o arquivo oficial de votações… isso pode levar alguns segundos.</p>
        : erro ? <p role="alert" className="mt-4 text-sm text-muted-foreground">{erro}</p> : (<>
        <p className="label-caps mt-4">{noPeriodo.length} votações nominais no período{busca.trim() && ` com “${busca.trim()}”`} <Selo tipo="calculo" explica="Filtramos as votações nominais do período escolhido e contamos quantas vezes cada tipo de voto aparece. O percentual de cada botão é sobre as votações desse período." /></p>
        <div className="mt-2 flex flex-wrap gap-2">
          {resumo.map((r) => (
            <button key={r.nome} onClick={() => setVoto(voto === r.nome ? "" : r.nome)} className={`border px-3 py-2 text-left ${voto === r.nome ? "border-foreground bg-foreground text-background" : "border-border hover:border-foreground"}`}>
              <span className="block text-2xl font-bold">{r.n}</span><span className="text-xs">{r.nome} · {Math.round((r.n / noPeriodo.length) * 100)}%</span>
            </button>
          ))}
        </div>
        <ul className="mt-4 divide-y divide-border">
          {lista.slice(0, n).map((v, i) => (
            <li key={i} className="grid gap-1 py-3 text-sm md:grid-cols-[6rem_8rem_1fr]">
              <span className="text-muted-foreground">{v.data.split("-").reverse().join("/")}</span>
              <span className="font-bold">{rotuloVoto(v.voto) || "Sem registro"}</span>
              <div>
                <p className="font-semibold">{v.url ? <a className="link-evidence inline-flex items-center gap-1" href={v.url} target="_blank" rel="noreferrer">{v.titulo}<ExternalLink className="h-3 w-3" aria-hidden /></a> : v.titulo}</p>
                {v.descricao && <p className="text-muted-foreground">{v.descricao}</p>}
                {v.aprovada != null && <p className="mt-1 inline-flex items-center gap-1 text-xs">{v.aprovada ? <Check className="h-3 w-3" aria-hidden /> : <XIcon className="h-3 w-3" aria-hidden />}{v.aprovada ? "Aprovada" : "Rejeitada"}</p>}
              </div>
            </li>
          ))}
          {lista.length === 0 && <li className="py-3 text-sm text-muted-foreground">{busca.trim() ? `Nenhuma votação com “${busca.trim()}” no período.` : "Nenhuma votação no período."}</li>}
        </ul>
        {lista.length > n && <button className="mt-2 border border-foreground px-3 py-1 text-sm" onClick={() => setN(n + 30)}>Mostrar mais ({lista.length - n} restantes)</button>}
      </>)}
    </section>
  );
}

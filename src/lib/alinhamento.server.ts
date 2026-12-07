// Base de votações nominais de plenário por casa/ano, usada para comparar parlamentares e no teste de compatibilidade.
import { urlVotos, urlVotacoes } from "./votos.server";
import { criarLeitorCsv } from "./csv";
import { orientacaoOficial } from "./filtros-votacao";
import { jsonComPrazo } from "./prazo";

const CAMARA = "https://dadosabertos.camara.leg.br/api/v2";
const SENADO = "https://legis.senado.leg.br/dadosabertos";
export const urlVotProp = (ano: number) => `https://dadosabertos.camara.leg.br/arquivos/votacoesProposicoes/csv/votacoesProposicoes-${ano}.csv`;
export const urlOrientacoes = (ano: number) => `https://dadosabertos.camara.leg.br/arquivos/votacoesOrientacoes/csv/votacoesOrientacoes-${ano}.csv`;
export type Casa = "camara" | "senado";
export type Vt = { id: string; data: string; descricao: string; identificacao: string; idProp: string; ementa: string; aprovada: boolean | null; sim: number; nao: number };
export type Base = { votacoes: Map<string, Vt>; votos: Map<string, Map<string, [string, string]>>; parl: Map<string, { nome: string; partido: string; uf: string }>; fontes: string[];
  /** Orientação oficial do governo e da oposição por votação (só Câmara; vazio quando o arquivo não existe). */
  orient: Map<string, { gov: string; opo: string }>; coletadoEm: string };

async function* linhas(url: string): AsyncGenerator<string[]> {
  const r = await fetch(url, { signal: AbortSignal.timeout(60_000) });
  if (!r.ok || !r.body) throw new Error(`Arquivo respondeu ${r.status}`);
  const rd = r.body.pipeThrough(new TextDecoderStream()).getReader();
  const csv = criarLeitorCsv();
  try {
    for (;;) {
      const { value, done } = await rd.read();
      for (const linha of csv.ler(value ?? "", done)) yield linha;
      if (done) return;
    }
  } finally { await rd.cancel(); rd.releaseLock(); }
}

async function camara(ano: number): Promise<Base> {
  const votacoes = new Map<string, Vt>();
  let first = true;
  for await (const l of linhas(urlVotacoes(ano))) {
    if (first) { first = false; continue; }
    const f = l; if (f.length < 19 || f[6] !== "PLEN") continue;
    votacoes.set((f[0] ?? ""), { id: (f[0] ?? ""), data: (f[2] ?? ""), descricao: (f[13] ?? ""), identificacao: "", idProp: f[18] && f[18] !== "0" ? f[18] : "", ementa: "", aprovada: f[9] === "1" ? true : f[9] === "0" ? false : null, sim: Number(f[10]) || 0, nao: Number(f[11]) || 0 });
  }
  const votos = new Map<string, Map<string, [string, string]>>();
  const parl = new Map<string, { nome: string; partido: string; uf: string }>();
  first = true;
  for await (const l of linhas(urlVotos(ano))) {
    if (first) { first = false; continue; }
    const f = l; if (f.length < 10 || !votacoes.has((f[0] ?? ""))) continue;
    let m = votos.get((f[0] ?? "")); if (!m) { m = new Map(); votos.set((f[0] ?? ""), m); }
    m.set((f[4] ?? ""), [(f[3] ?? ""), (f[7] ?? "")]);
    parl.set((f[4] ?? ""), { nome: (f[6] ?? ""), partido: (f[7] ?? ""), uf: (f[9] ?? "") });
  }
  for (const k of [...votacoes.keys()]) if (!votos.has(k)) votacoes.delete(k);
  try {
    const PRI = (t: string) => (/^(PEC|PLP|PL|MPV|PLV|PDL|PRC)$/.test(t) ? 0 : 1);
    const melhor = new Map<string, number>();
    for await (const l of linhas(urlVotProp(ano))) {
      const f = l; if (f.length < 12) continue;
      const v = votacoes.get((f[0] ?? "")); if (!v) continue;
      const pr = PRI((f[9] ?? "")); if ((melhor.get((f[0] ?? "")) ?? 9) <= pr) continue;
      melhor.set((f[0] ?? ""), pr); v.idProp = (f[4] ?? ""); v.identificacao = (f[6] ?? ""); v.ementa = (f[7] ?? "");
    }
  } catch { /* opcional: sem o arquivo, ficam só as descrições */ }
  const orient = new Map<string, { gov: string; opo: string }>();
  try {
    let cab: string[] | null = null;
    for await (const f of linhas(urlOrientacoes(ano))) {
      if (!cab) { cab = f; continue; }
      const registro = orientacaoOficial(cab, f);
      if (!registro || !votacoes.has(registro.id)) continue;
      const { id, bancada, orientacao } = registro;
      const o = orient.get(id) ?? { gov: "", opo: "" }; orient.set(id, o);
      if (bancada === "Governo") o.gov = orientacao; else o.opo = orientacao;
    }
  } catch { orient.clear(); }
  return { votacoes, votos, parl, orient, coletadoEm: new Date().toISOString(), fontes: [urlVotacoes(ano), urlVotos(ano), urlVotProp(ano), ...(orient.size ? [urlOrientacoes(ano)] : [])] };

}

async function senado(ano: number): Promise<Base> {
  const url = `${SENADO}/votacao?ano=${ano}`;
  const lista: any[] = await jsonComPrazo(url);
  const votacoes = new Map<string, Vt>(); const votos = new Map<string, Map<string, [string, string]>>(); const parl = new Map<string, { nome: string; partido: string; uf: string }>();
  for (const z of lista) {
    if (z.votacaoSecreta === "S" || !z.votos?.length) continue;
    const id = String(z.codigoSessaoVotacao);
    votacoes.set(id, { id, data: z.dataSessao, descricao: z.descricaoVotacao ?? "", identificacao: z.identificacao ?? "", idProp: z.idProcesso ? String(z.idProcesso) : "", ementa: z.ementa ?? "", aprovada: z.resultadoVotacao === "A" ? true : z.resultadoVotacao === "R" ? false : null, sim: z.totalVotosSim ?? 0, nao: z.totalVotosNao ?? 0 });
    const m = new Map<string, [string, string]>();
    for (const q of z.votos) { const pid = String(q.codigoParlamentar); m.set(pid, [q.siglaVotoParlamentar ?? "", q.siglaPartidoParlamentar ?? ""]); parl.set(pid, { nome: q.nomeParlamentar, partido: q.siglaPartidoParlamentar ?? "", uf: q.siglaUFParlamentar ?? "" }); }
    votos.set(id, m);
  }
  return { votacoes, votos, parl, orient: new Map(), coletadoEm: new Date().toISOString(), fontes: [url] };
}

const cache = new Map<string, { t: number; v: Base }>(); // só resultados prontos, nunca leituras em andamento
export async function base(casa: Casa, ano: number) {
  const k = `${casa}:${ano}`;
  let c = cache.get(k);
  if (!c || Date.now() - c.t > 3600_000) { c = { t: Date.now(), v: await (casa === "camara" ? camara(ano) : senado(ano)) }; cache.set(k, c); if (cache.size > 4) { const primeira = cache.keys().next().value; if (primeira) cache.delete(primeira); } }
  return c.v;
}

const ementas = new Map<string, string>();
export async function ementaCamara(id: string) {
  if (!id) return "";
  const anterior = ementas.get(id); if (anterior !== undefined) return anterior;
  try { const d = (await jsonComPrazo(`${CAMARA}/proposicoes/${id}`)).dados; const e = `${d.siglaTipo} ${d.numero}/${d.ano}|${d.ementa ?? ""}`; ementas.set(id, e); return e; } catch { return ""; }
}
export const posicao = (v: string | undefined) => (v === "Sim" ? "Sim" : v === "Não" ? "Não" : null);

export { oQueSeDecidia } from "./filtros-votacao";

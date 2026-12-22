import { createServerFn } from "@tanstack/react-start";
import { jsonComPrazo } from "./prazo";
import type { Fonte } from "./fontes.functions";
import { GRUPOS, grupoSituacao, paradaHa, corteParada, TIPOS_INDICE } from "./situacao";

const CAMARA = "https://dadosabertos.camara.leg.br/api/v2";
const SENADO = "https://legis.senado.leg.br/dadosabertos";
const getJson = (url: string) => jsonComPrazo(url);
const fonte = (orgao: string, url: string): Fonte => ({ orgao, url, coletadoEm: new Date().toISOString() });
const limpa = (s: unknown, n = 80) => String(s ?? "").replace(/[^\p{L}\p{N} .,\-/]/gu, "").slice(0, n).trim();
const cache = new Map<string, { t: number; v: any }>();
async function cached<T>(k: string, f: () => Promise<T>): Promise<T> {
  const c = cache.get(k);
  if (c && Date.now() - c.t < 3600_000) return c.v;
  const v = await f();
  cache.set(k, { t: Date.now(), v });
  if (cache.size > 200) cache.delete(cache.keys().next().value!);
  return v;
}

export type ItemBusca = { casa: "camara" | "senado"; id: string; identificacao: string; ementa: string; data: string; autoria: string; situacao: string; dataSituacao: string; orgao?: string };
export type Busca = { casa: string; q: string; tipo: string; numero: string; ano: string; autor: string; tema: string; tramitando: string; grupo: string; parada: number; pagina: number };
/** Resumo do filtro "parados", calculado sobre todos os resultados e não só sobre a página. */
export type InfoParada = { anos: number; total: number; atualizado: string; tipos: string[] | null; autorLimitado: boolean };

export const temasCamara = createServerFn({ method: "GET" }).handler(async () =>
  cached("temas", async () => (await getJson(`${CAMARA}/referencias/proposicoes/codTema`)).dados.map((t: any) => ({ cod: String(t.cod), nome: String(t.nome) })) as { cod: string; nome: string }[]));

export const buscarProposicoes = createServerFn({ method: "GET" })
  .inputValidator((d: Busca) => ({
    casa: d.casa === "senado" ? "senado" : "camara", q: limpa(d.q), tipo: limpa(d.tipo, 6).toUpperCase(), numero: limpa(d.numero, 6).replace(/\D/g, ""),
    ano: limpa(d.ano, 4).replace(/\D/g, ""), autor: limpa(d.autor, 60), tema: limpa(d.tema, 4).replace(/\D/g, ""), tramitando: d.tramitando === "S" || d.tramitando === "N" ? d.tramitando : "",
    grupo: d.grupo && d.grupo in GRUPOS ? d.grupo : "",
    parada: Number(d.parada) === 1 || Number(d.parada) === 2 ? Number(d.parada) : 0,
    pagina: Math.max(1, Math.min(200, Math.floor(Number(d.pagina) || 1))),
  }))
  .handler(async ({ data: b }) => {
    const POR = 20;
    if (b.casa === "camara" && b.parada && (!b.tipo || TIPOS_INDICE.includes(b.tipo))) return paradasCamara(b);
    if (b.casa === "camara") {
      const p = new URLSearchParams({ itens: String(POR), pagina: String(b.pagina), ordem: ["arquivada", "aprovada", "encerrada"].includes(b.grupo) ? "ASC" : "DESC", ordenarPor: "id" });
      if (b.q) p.set("keywords", b.q);
      if (b.tipo) p.set("siglaTipo", b.tipo);
      if (b.numero) p.set("numero", b.numero);
      if (b.ano) p.set("ano", b.ano);
      if (b.autor) p.set("autor", b.autor);
      if (b.tema) p.set("codTema", b.tema);
      if (!b.ano && !b.numero) p.set("dataApresentacaoInicio", "2003-01-01");
      if (b.grupo) p.set("itens", "50");
      const url = `${CAMARA}/proposicoes?${p}`;
      try {
        const r = await getJson(url);
        const ultima = Number(new URL(r.links?.find((l: any) => l.rel === "last")?.href ?? url).searchParams.get("pagina")) || b.pagina;
        const [extra, ultimaPg] = await Promise.all([
          Promise.all(r.dados.map((x: any) => cached(`st:${x.id}`, async () => { try { const d = (await getJson(`${CAMARA}/proposicoes/${x.id}`)).dados; const st = d.statusProposicao ?? {}; return { situacao: st.descricaoSituacao ?? "", dataSituacao: String(st.dataHora ?? "").slice(0, 10) }; } catch { return { situacao: "", dataSituacao: "" }; } }))),
          ultima > b.pagina ? cached(`ult:${p}`, async () => { const u2 = new URL(url); u2.searchParams.set("pagina", String(ultima)); try { return (await getJson(u2.toString())).dados.length as number; } catch { return POR; } }) : Promise.resolve(r.dados.length as number),
        ]);
        let todos: ItemBusca[] = r.dados.map((x: any, i: number) => ({ casa: "camara", id: String(x.id), identificacao: `${x.siglaTipo} ${x.numero}/${x.ano}`, ementa: x.ementa ?? "", data: String(x.dataApresentacao ?? "").slice(0, 10), autoria: "", ...(extra[i] as { situacao: string; dataSituacao: string }) }));
        let examinadas = r.dados.length as number;
        // A API não filtra por situação. Quando a página não tem o grupo pedido,
        // examina as próximas páginas até achar resultados (limite de 5 por consulta).
        if (b.grupo && !todos.some((x) => grupoSituacao(x.situacao) === b.grupo)) {
          for (let salto = 1; salto <= 1; salto++) {
            const proxima = b.pagina + salto;
            if (proxima < 1 || proxima > ultima) break;
            const u = new URL(url); u.searchParams.set("pagina", String(proxima));
            const r2 = await getJson(u.toString());
            const detalhes = await Promise.all(r2.dados.map((x: any) => cached(`st:${x.id}`, async () => { try { const d = (await getJson(`${CAMARA}/proposicoes/${x.id}`)).dados; const st = d.statusProposicao ?? {}; return { situacao: st.descricaoSituacao ?? "", dataSituacao: String(st.dataHora ?? "").slice(0, 10) }; } catch { return { situacao: "", dataSituacao: "" }; } })));
            const mais: ItemBusca[] = r2.dados.map((x: any, i: number) => ({ casa: "camara" as const, id: String(x.id), identificacao: `${x.siglaTipo} ${x.numero}/${x.ano}`, ementa: x.ementa ?? "", data: String(x.dataApresentacao ?? "").slice(0, 10), autoria: "", ...(detalhes[i] as { situacao: string; dataSituacao: string }) }));
            todos = [...todos, ...mais]; examinadas += r2.dados.length;
            if (mais.some((x) => grupoSituacao(x.situacao) === b.grupo)) break;
          }
        }
        const itens = b.grupo ? todos.filter((x) => grupoSituacao(x.situacao) === b.grupo).slice(0, 20) : todos;
        const porPg = b.grupo ? 50 : POR;
        const temMais = !!r.links?.some((l: any) => l.rel === "next");
        const total = ultima > b.pagina ? (ultima - 1) * porPg + (ultimaPg as number) : (b.pagina - 1) * porPg + r.dados.length;
        return { itens, total: total as number | null, paginas: Math.max(ultima, b.pagina), temMais, filtradoNaPagina: b.grupo ? examinadas : 0, erro: "", parada: null as InfoParada | null, fontes: [fonte("Câmara dos Deputados — Dados Abertos", url)] };
      } catch (e) {
        console.error("Falha ao consultar proposições da Câmara", e);
        const indisponivel = e instanceof Error && /Fonte respondeu (502|503|504)/.test(e.message);
        return { itens: [] as ItemBusca[], total: null, paginas: 0, temMais: false, filtradoNaPagina: 0, erro: indisponivel ? "A Câmara está temporariamente indisponível. A fonte oficial não respondeu a tempo; tente novamente em instantes." : "Não foi possível consultar a Câmara. Tente novamente ou com menos filtros.", parada: null as InfoParada | null, fontes: [fonte("Câmara dos Deputados — Dados Abertos", url)] };
      }
    }
    const p = new URLSearchParams();
    if (b.q) p.set("termo", b.q);
    if (b.tipo) p.set("sigla", b.tipo);
    if (b.numero) p.set("numero", b.numero);
    if (b.ano) p.set("ano", b.ano);
    if (b.autor) p.set("nomeAutor", b.autor);
    if (b.tramitando) p.set("tramitando", b.tramitando);
    if (![...p.keys()].length) p.set("ano", String(new Date().getFullYear()));
    const url = `${SENADO}/processo?${p}`;
    try {
      const r: any[] = await cached(url, () => getJson(url));
      const rr = r.filter((x) => (!b.grupo || grupoSituacao(x.situacaoAtual ?? "") === b.grupo)
        && (!b.parada || paradaHa({ situacao: x.situacaoAtual ?? "", dataSituacao: String(x.dataSituacaoAtual ?? "") }, b.parada)));
      rr.sort((a, c) => String(c.dataApresentacao).localeCompare(String(a.dataApresentacao)));
      const itens: ItemBusca[] = rr.slice((b.pagina - 1) * POR, b.pagina * POR).map((x) => ({ casa: "senado", id: String(x.id), identificacao: x.identificacao, ementa: x.ementa ?? "", data: String(x.dataApresentacao ?? "").slice(0, 10), autoria: x.autoria ?? "", situacao: x.situacaoAtual ?? "", dataSituacao: String(x.dataSituacaoAtual ?? "").slice(0, 10) }));
      const parada: InfoParada | null = b.parada ? { anos: b.parada, total: rr.length, atualizado: new Date().toISOString(), tipos: null, autorLimitado: false } : null;
      return { itens, total: rr.length as number | null, paginas: Math.ceil(rr.length / POR), filtradoNaPagina: 0, temMais: b.pagina * POR < rr.length, erro: "", parada, fontes: [fonte("Senado Federal — Dados Abertos", url)] };
    } catch { return { itens: [] as ItemBusca[], total: null, paginas: 0, temMais: false, filtradoNaPagina: 0, erro: "O Senado não respondeu. Tente com mais filtros (ex.: ano).", parada: null as InfoParada | null, fontes: [fonte("Senado Federal — Dados Abertos", url)] }; }
  });

type Validada = Busca;
const statusAoVivo = (id: string) => cached(`st:${id}`, async () => {
  try { const d = (await getJson(`${CAMARA}/proposicoes/${id}`)).dados; const st = d.statusProposicao ?? {}; return { situacao: String(st.descricaoSituacao ?? ""), dataSituacao: String(st.dataHora ?? "").slice(0, 10), orgao: String(st.siglaOrgao ?? "") }; }
  catch { return null; }
});

/**
 * Projetos parados na Câmara, contados sobre TODOS os resultados: a API não filtra
 * por situação nem por data da última mudança, então a contagem usa o índice diário
 * dos arquivos oficiais. A situação de cada item exibido é conferida ao vivo.
 */
async function paradasCamara(b: Validada) {
  const POR = 20;
  const urlArq = "https://dadosabertos.camara.leg.br/arquivos/proposicoes/csv/";
  const fontes: Fonte[] = [];
  try {
    // Autoria não está no índice: a lista de projetos do autor vem da própria API (só identificadores).
    let ids: number[] | null = null, autorLimitado = false;
    if (b.autor) {
      const p = new URLSearchParams({ itens: "100", autor: b.autor, siglaTipo: b.tipo || TIPOS_INDICE.join(","), dataApresentacaoInicio: "2003-01-01", ordem: "DESC", ordenarPor: "id" });
      if (b.ano) p.set("ano", b.ano);
      if (b.numero) p.set("numero", b.numero);
      const u = `${CAMARA}/proposicoes?${p}`;
      fontes.push(fonte("Câmara dos Deputados — Dados Abertos (projetos do autor)", u));
      const ids0 = await cached(`ids:${p}`, async () => {
        const r1 = await getJson(u);
        const ultima = Number(new URL(r1.links?.find((l: any) => l.rel === "last")?.href ?? u).searchParams.get("pagina")) || 1;
        const MAX = 15, lista: number[] = r1.dados.map((x: any) => Number(x.id));
        for (let pg = 2; pg <= Math.min(ultima, MAX); pg += 5) {
          const lote = await Promise.all(Array.from({ length: Math.min(5, Math.min(ultima, MAX) - pg + 1) }, (_, i) => { const u2 = new URL(u); u2.searchParams.set("pagina", String(pg + i)); return getJson(u2.toString()); }));
          for (const r of lote) lista.push(...r.dados.map((x: any) => Number(x.id)));
        }
        return { lista, limitado: ultima > MAX };
      });
      ids = ids0.lista; autorLimitado = ids0.limitado;
    }
    const { bancoPublico } = await import("./dados.server");
    const db = await bancoPublico();
    const { data: r, error } = await db.rpc("proposicoes_paradas", {
      p_corte: corteParada(b.parada), p_q: b.q, p_tipo: b.tipo, p_numero: (b.numero ? Number(b.numero) : null) as number, p_ano: (b.ano ? Number(b.ano) : null) as number,
      p_tema: (b.tema ? Number(b.tema) : null) as number, p_grupo: b.grupo, p_ids: ids as number[], p_offset: (b.pagina - 1) * POR, p_limit: POR,
    });
    if (error) throw error;
    const res = r as { total: number; atualizado: string | null; itens: { id: number; sigla_tipo: string; numero: number; ano: number; ementa: string; data_apresentacao: string | null; situacao: string; data_situacao: string | null }[] };
    const vivos = await Promise.all(res.itens.map((x) => statusAoVivo(String(x.id))));
    const itens: ItemBusca[] = res.itens.map((x, i) => {
      const v = vivos[i];
      const situacao = v?.situacao || x.situacao, dataSituacao = v?.dataSituacao || String(x.data_situacao ?? "");
      return { casa: "camara", id: String(x.id), identificacao: `${x.sigla_tipo} ${x.numero}/${x.ano}`, ementa: x.ementa, data: String(x.data_apresentacao ?? ""), autoria: "", situacao, dataSituacao, ...(v?.orgao ? { orgao: v.orgao } : {}) };
    });
    // Corrige no índice o que mudou desde a última coleta (a próxima contagem já sai certa).
    const mudou = itens.filter((x, i) => vivos[i] && (x.situacao !== res.itens[i]!.situacao || x.dataSituacao !== String(res.itens[i]!.data_situacao ?? "")));
    await Promise.all(mudou.map((x) => db.from("proposicoes_camara").update({ situacao: x.situacao, grupo: grupoSituacao(x.situacao), data_situacao: x.dataSituacao || null, atualizado_em: new Date().toISOString() }).eq("id", Number(x.id))));
    const atualizado = res.atualizado ?? new Date().toISOString();
    fontes.unshift({ orgao: "Câmara dos Deputados — arquivos oficiais de proposições (índice diário da plataforma)", url: urlArq, coletadoEm: atualizado });
    const total = Number(res.total) || 0;
    const parada: InfoParada = { anos: b.parada, total, atualizado, tipos: b.tipo ? [b.tipo] : TIPOS_INDICE, autorLimitado };
    return { itens, total: total as number | null, paginas: Math.ceil(total / POR), temMais: b.pagina * POR < total, filtradoNaPagina: 0, erro: "", parada: parada as InfoParada | null, fontes };
  } catch (e) {
    console.error("Falha ao contar proposições paradas", e);
    return { itens: [] as ItemBusca[], total: null, paginas: 0, temMais: false, filtradoNaPagina: 0, erro: "Não foi possível contar os projetos parados agora. Tente novamente em instantes.", parada: null as InfoParada | null, fontes: [fonte("Câmara dos Deputados — arquivos oficiais de proposições", urlArq)] };
  }
}

export type Pessoa = { nome: string; papel: string; partido: string; uf: string; casa: "camara" | "senado" | ""; id: string };
export type Passo = { data: string; orgao: string; descricao: string; situacao: string; url: string };
export type Votacao = { id: string; data: string; orgao: string; descricao: string; resultado: string; sim: number | null; nao: number | null; abst: number | null; votosInline: { nome: string; partido: string; uf: string; voto: string; id: string }[] | null };
export type Detalhe = {
  casa: "camara" | "senado"; id: string; identificacao: string; tipo: string; ementa: string; resumo: string; palavras: string;
  apresentacao: string; situacao: string; dataSituacao: string; orgaoAtual: string; regime: string; norma: string; temas: string[];
  autores: Pessoa[]; relatores: (Pessoa & { orgao: string; desde: string; ate: string })[];
  pareceres: Passo[]; tramitacao: Passo[]; votacoes: Votacao[]; documentos: { titulo: string; data: string; url: string }[];
  linkOficial: string; inteiroTeor: string; fontes: Fonte[]; avisos: string[];
};

const idDe = (uri: string | null | undefined) => String(uri ?? "").split("/").pop() ?? "";

export const detalheProposicao = createServerFn({ method: "GET" })
  .inputValidator((d: { casa: string; id: string }) => {
    if (!/^\d{1,10}$/.test(d.id) || !["camara", "senado"].includes(d.casa)) throw new Error("parâmetros inválidos");
    return d as { casa: "camara" | "senado"; id: string };
  })
  .handler(async ({ data }): Promise<Detalhe> => cached(`det:${data.casa}:${data.id}`, () => data.casa === "camara" ? camara(data.id) : senado(data.id)));

async function camara(id: string): Promise<Detalhe> {
  const u = `${CAMARA}/proposicoes/${id}`;
  const [d, a, t, v, tm] = await Promise.allSettled([getJson(u), getJson(`${u}/autores`), getJson(`${u}/tramitacoes`), getJson(`${u}/votacoes`), getJson(`${u}/temas`)]);
  if (d.status !== "fulfilled") throw new Error("Proposição não encontrada na Câmara");
  const x = d.value.dados; const st = x.statusProposicao ?? {};
  const avisos: string[] = [];
  const autores: Pessoa[] = a.status === "fulfilled" ? a.value.dados.map((p: any) => ({ nome: p.nome, papel: p.proponente ? "Autor(a)" : "Coautor(a)", partido: "", uf: "", casa: p.uri?.includes("/deputados/") ? "camara" : "", id: p.uri?.includes("/deputados/") ? idDe(p.uri) : "" })) : (avisos.push("Autores indisponíveis"), []);
  const tram: Passo[] = t.status === "fulfilled" ? t.value.dados.map((p: any) => ({ data: String(p.dataHora ?? "").slice(0, 10), orgao: p.siglaOrgao ?? "", descricao: [p.descricaoTramitacao, p.despacho].filter(Boolean).join(" — "), situacao: p.descricaoSituacao ?? "", url: p.url ?? "" })).reverse() : (avisos.push("Tramitação indisponível"), []);
  const relatores: Detalhe["relatores"] = [];
  const re = /Designad[oa] Relator[a]?,?\s*(?:Dep\.|Deputad[oa])?\s*([^()]+?)\s*\(([^/]+)\/(\w{2})\)/i;
  for (const p of [...tram].reverse()) {
    const m = p.descricao.match(re);
    if (m) relatores.push({ nome: (m[1] ?? "").trim(), papel: "Relator(a)", partido: m[2] ?? "", uf: m[3] ?? "", casa: "", id: "", orgao: p.orgao, desde: p.data, ate: "" });
  }
  if (st.uriUltimoRelator) {
    try {
      const uRel = new URL(String(st.uriUltimoRelator));
      if (uRel.protocol === "https:" && uRel.hostname === "dadosabertos.camara.leg.br") {
        const r = (await getJson(uRel.toString())).dados; const ult = r.ultimoStatus ?? {};
        const nome = ult.nome ?? r.nomeCivil; const ja = relatores.find((p) => p.nome.toLowerCase() === String(nome).toLowerCase());
        if (ja) { ja.id = String(r.id); ja.casa = "camara"; ja.papel = "Relator(a) atual"; } else relatores.push({ nome, papel: "Relator(a) atual", partido: ult.siglaPartido ?? "", uf: ult.siglaUf ?? "", casa: "camara", id: String(r.id), orgao: st.siglaOrgao ?? "", desde: "", ate: "" });
      }
    } catch { /* opcional */ }
  }
  const pareceres = tram.filter((p) => /parecer/i.test(p.descricao));
  const votacoes: Votacao[] = v.status === "fulfilled" ? v.value.dados.map((z: any) => ({ id: z.id, data: z.data, orgao: z.siglaOrgao, descricao: z.descricao, resultado: z.aprovacao === 1 ? "Aprovada" : z.aprovacao === 0 ? "Rejeitada" : "", sim: null, nao: null, abst: null, votosInline: null })) : [];
  return {
    casa: "camara", id, identificacao: `${x.siglaTipo} ${x.numero}/${x.ano}`, tipo: x.descricaoTipo ?? x.siglaTipo, ementa: x.ementa ?? "", resumo: x.ementaDetalhada ?? "", palavras: x.keywords ?? "",
    apresentacao: String(x.dataApresentacao ?? "").slice(0, 10), situacao: st.descricaoSituacao ?? "", dataSituacao: String(st.dataHora ?? "").slice(0, 10), orgaoAtual: String(st.siglaOrgao ?? ""), regime: st.regime ?? "", norma: "",
    temas: tm.status === "fulfilled" ? tm.value.dados.map((q: any) => q.tema) : [],
    autores, relatores, pareceres, tramitacao: tram, votacoes, documentos: [],
    linkOficial: `https://www.camara.leg.br/propostas-legislativas/${id}`, inteiroTeor: x.urlInteiroTeor ?? "",
    fontes: [fonte("Câmara — proposição", u), fonte("Câmara — autores", `${u}/autores`), fonte("Câmara — tramitações", `${u}/tramitacoes`), fonte("Câmara — votações", `${u}/votacoes`)], avisos,
  };
}

async function senado(id: string): Promise<Detalhe> {
  const u = `${SENADO}/processo/${id}`, ur = `${SENADO}/processo/relatoria?idProcesso=${id}`, uv = `${SENADO}/votacao?idProcesso=${id}`, ud = `${SENADO}/processo/documento?idProcesso=${id}`;
  const [d, r, v, dc] = await Promise.allSettled([getJson(u), getJson(ur), getJson(uv), getJson(ud)]);
  if (d.status !== "fulfilled") throw new Error("Processo não encontrado no Senado");
  const x = d.value; const avisos: string[] = [];
  const tram: Passo[] = [];
  for (const au of x.autuacoes ?? []) for (const s of au.situacoes ?? []) tram.push({ data: String(s.inicio ?? ""), orgao: s.colegiado?.sigla ?? "", descricao: s.descricao ?? "", situacao: "", url: "" });
  for (const de of x.despachos ?? []) tram.push({ data: String(de.data ?? ""), orgao: "", descricao: `${de.tipoMotivacao ?? "Despacho"}: ${(de.providencias ?? []).map((p: any) => [p.descricao, ...(p.unidadesDestinatarias ?? []).map((q: any) => q.colegiado?.sigla ?? q.sigla ?? "")].filter(Boolean).join(" ")).join("; ")}`, situacao: "", url: "" });
  tram.sort((a, b) => b.data.localeCompare(a.data));
  const docs = dc.status === "fulfilled" && Array.isArray(dc.value) ? dc.value : [];
  return {
    casa: "senado", id, identificacao: x.identificacao, tipo: x.descricaoSigla ?? x.sigla, ementa: x.conteudo?.ementa ?? "", resumo: x.conteudo?.explicacao ?? "", palavras: String(x.documento?.indexacao ?? "").replace(/\s+,\s+/g, ", ").replace(/\s*\.\s*$/, "").trim(),
    apresentacao: x.documento?.dataApresentacao ?? x.dataInicioEfetivo ?? "", situacao: x.situacaoAtual ?? "", dataSituacao: x.dataSituacaoAtual ?? "", orgaoAtual: tram.find((p) => p.orgao)?.orgao ?? "", regime: "", norma: x.normaGerada?.descricao ?? "",
    temas: (x.classificacoes ?? []).map((c: any) => c.descricaoHierarquia ?? c.descricao),
    autores: (x.autoriaIniciativa ?? []).map((p: any) => ({ nome: p.autor, papel: p.ordem === 1 ? "Autor(a)" : "Coautor(a)", partido: p.siglaPartido ?? "", uf: p.uf ?? "", casa: p.codigoParlamentar && p.siglaEnte === "SF" ? "senado" : "", id: p.codigoParlamentar ? String(p.codigoParlamentar) : "" })),
    relatores: r.status === "fulfilled" && Array.isArray(r.value) ? r.value.map((p: any) => ({ nome: p.nomeParlamentar, papel: p.descricaoTipoRelator ?? "Relator", partido: p.siglaPartidoParlamentar ?? "", uf: p.ufParlamentar ?? "", casa: p.casaRelator === "SF" ? "senado" : "", id: String(p.codigoParlamentar ?? ""), orgao: p.siglaColegiado ?? "", desde: String(p.dataDesignacao ?? "").slice(0, 10), ate: String(p.dataDestituicao ?? "").slice(0, 10) })) : (avisos.push("Relatorias indisponíveis"), []),
    pareceres: docs.filter((q: any) => /parecer|relat/i.test(`${q.descricaoTipo ?? ""} ${q.descricao ?? ""}`)).map((q: any) => ({ data: String(q.dataDocumento ?? "").slice(0, 10), orgao: q.siglaColegiadoRecebedor ?? "", descricao: [q.identificacao, q.descricao].filter(Boolean).join(" — "), situacao: q.autoria ?? "", url: q.urlDocumento ?? "" })),
    tramitacao: tram,
    votacoes: v.status === "fulfilled" && Array.isArray(v.value) ? v.value.map((z: any) => ({ id: String(z.codigoSessaoVotacao), data: z.dataSessao, orgao: z.informeLegislativo?.siglaColegiado ?? "PLEN", descricao: z.descricaoVotacao ?? "", resultado: z.resultadoVotacao === "A" ? "Aprovada" : z.resultadoVotacao === "R" ? "Rejeitada" : z.resultadoVotacao ?? "", sim: z.totalVotosSim ?? null, nao: z.totalVotosNao ?? null, abst: z.totalVotosAbstencao ?? null, votosInline: (z.votos ?? []).map((q: any) => ({ nome: q.nomeParlamentar, partido: q.siglaPartidoParlamentar, uf: q.siglaUFParlamentar, voto: q.siglaVotoParlamentar ?? "", id: String(q.codigoParlamentar) })) })) : [],
    documentos: docs.slice(0, 40).map((q: any) => ({ titulo: [q.descricaoTipo, q.identificacao, q.descricao].filter(Boolean).join(" — ") || "Documento", data: String(q.dataDocumento ?? "").slice(0, 10), url: q.urlDocumento ?? "" })).filter((q: any) => q.url),
    linkOficial: `https://www25.senado.leg.br/web/atividade/materias/-/materia/${x.codigoMateria}`, inteiroTeor: x.documento?.url ?? "",
    fontes: [fonte("Senado — processo", u), fonte("Senado — relatorias", ur), fonte("Senado — votações", uv), fonte("Senado — documentos", ud)], avisos,
  };
}

export const votosCamara = createServerFn({ method: "GET" })
  .inputValidator((d: { id: string }) => { if (!/^\d{1,10}-\d{1,5}$/.test(d.id)) throw new Error("id inválido"); return d; })
  .handler(async ({ data }) => {
    const url = `${CAMARA}/votacoes/${data.id}/votos`;
    const r = await cached(url, () => getJson(url));
    return { votos: r.dados.map((q: any) => ({ nome: q.deputado_.nome, partido: q.deputado_.siglaPartido, uf: q.deputado_.siglaUf, voto: q.tipoVoto, id: String(q.deputado_.id) })) as { nome: string; partido: string; uf: string; voto: string; id: string }[], fonte: fonte("Câmara — votos", url) };
  });

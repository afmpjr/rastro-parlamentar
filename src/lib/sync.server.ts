import { createHash } from "node:crypto";
import { Unzip, UnzipInflate } from "fflate";
import { TIPOS_INDICE } from "./situacao";
import { bancoPublico } from "./dados.server";
import { criarIdentidadeNota } from "./identidade-nota.server";

const CAMARA = "https://dadosabertos.camara.leg.br/api/v2";
const SENADO = "https://legis.senado.leg.br/dadosabertos";
const CEAPS = "https://adm.senado.gov.br/adm-dadosabertos/api/v1/senadores/despesas_ceaps";
export const urlArquivoCeap = (ano: number) => `https://www.camara.leg.br/cotas/Ano-${ano}.csv.zip`;

type Admin = typeof import("@/integrations/supabase/client.server").supabaseAdmin;
type Despesa = {
  casa: "camara" | "senado"; parlamentar_id: string; ano: number; mes: number; data: string;
  categoria: string; fornecedor: string; cnpj_cpf: string; valor: number; documento_url: string | null; linha_hash: string;
};

async function admin(): Promise<Admin> {
  return bancoPublico();
}
async function texto(url: string) {
  const r = await fetch(url, { headers: { accept: "application/json" } });
  if (!r.ok) throw new Error(`Fonte respondeu ${r.status}`);
  return r.text();
}
function erro(e: unknown) { return e instanceof Error ? e.message : "Falha desconhecida"; }
function hash(valor: unknown) { return createHash("sha256").update(JSON.stringify(valor)).digest("hex"); }
async function emLotes<T>(itens: T[], tamanho: number, fn: (lote: T[]) => Promise<void>) {
  for (let i = 0; i < itens.length; i += tamanho) await fn(itens.slice(i, i + tamanho));
}
async function iniciar(fonte: string, url: string) {
  const db = await admin();
  // Marca coletas interrompidas há mais de 1 hora como erro para não deixarem o painel travado.
  const limite = new Date(Date.now() - 3600_000).toISOString();
  await db.from("coletas").update({ status: "erro", mensagem: "Coleta interrompida antes da conclusão.", concluido_em: new Date().toISOString() }).eq("status", "executando").lt("iniciado_em", limite);
  const { data, error } = await db.from("coletas").insert({ fonte, url, status: "executando" }).select("id").single();
  if (error) throw error;
  return data.id;
}
async function terminar(id: number, status: "sucesso" | "erro", registros: number, hash_sha256: string | null, mensagem?: string) {
  const db = await admin();
  const { error } = await db.from("coletas").update({ status, registros, hash_sha256, mensagem: mensagem?.slice(0, 1000) ?? null, concluido_em: new Date().toISOString() }).eq("id", id);
  if (error) throw error;
}
async function atualizarRanking(db: Admin) {
  // A publicação já foi confirmada. Uma falha no resumo não deve reclassificar a coleta como erro.
  const { error } = await db.rpc("atualizar_ranking_fornecedores").abortSignal(AbortSignal.timeout(60000));
  if (error) console.error("Resumo de fornecedores não atualizado; a versão anterior e sua data foram preservadas.", error);
}

export async function sincronizarParlamentares() {
  const uDep = `${CAMARA}/deputados?itens=1000&ordem=ASC&ordenarPor=nome`;
  const uSen = `${SENADO}/senador/lista/atual.json`;
  const coleta = await iniciar("Parlamentares em exercício — Câmara e Senado", `${uDep} | ${uSen}`);
  try {
    const [rd, rs] = await Promise.all([texto(uDep), texto(uSen)]);
    const dep = JSON.parse(rd), sen = JSON.parse(rs);
    const lista: { casa: string; id: string; nome: string; partido: string; uf: string; foto: string; atualizado_em: string }[] = [];
    for (const d of dep.dados) lista.push({ casa: "camara", id: String(d.id), nome: d.nome, partido: d.siglaPartido, uf: d.siglaUf, foto: d.urlFoto, atualizado_em: new Date().toISOString() });
    for (const p of sen.ListaParlamentarEmExercicio.Parlamentares.Parlamentar) {
      const i = p.IdentificacaoParlamentar;
      lista.push({ casa: "senado", id: String(i.CodigoParlamentar), nome: i.NomeParlamentar, partido: i.SiglaPartidoParlamentar ?? "—", uf: i.UfParlamentar ?? "—", foto: String(i.UrlFotoParlamentar ?? "").replace("http://", "https://"), atualizado_em: new Date().toISOString() });
    }
    const db = await admin();
    await emLotes(lista, 300, async (lote) => {
      const { error } = await db.from("parlamentares").upsert(lote);
      if (error) throw error;
    });
    const h = hash(rd + rs);
    await terminar(coleta, "sucesso", lista.length, h);
    return { etapa: "parlamentares", registros: lista.length, hash: h };
  } catch (e) {
    await terminar(coleta, "erro", 0, null, erro(e));
    throw e;
  }
}

async function gravarDespesas(db: Admin, despesas: Despesa[], coleta: number) {
  await emLotes(despesas, 500, async (lote) => {
    const { error } = await db.from("despesas_carga").upsert(lote.map((d) => ({ ...d, coleta_id: coleta })), { onConflict: "coleta_id,casa,linha_hash" });
    if (error) throw error;
  });
  const fornecedores = [...new Map(despesas.filter((d) => d.cnpj_cpf).map((d) => [`${d.casa}:${d.cnpj_cpf}`, { casa: d.casa, cnpj_cpf: d.cnpj_cpf, nome: d.fornecedor, atualizado_em: new Date().toISOString() }])).values()];
  await emLotes(fornecedores, 500, async (lote) => {
    const { error } = await db.from("fornecedores").upsert(lote);
    if (error) throw error;
  });
}

function campos(linha: string) {
  return linha.split('";"').map((c, i, a) => (i === 0 ? c.replace(/^\uFEFF?"/, "") : i === a.length - 1 ? c.replace(/"\r?$/, "") : c));
}

export async function sincronizarCeap(ano: number) {
  const url = urlArquivoCeap(ano);
  const coleta = await iniciar(`Câmara — CEAP ${ano}`, url);
  let total = 0;
  try {
    const r = await fetch(url);
    if (!r.ok || !r.body) throw new Error(`Arquivo respondeu ${r.status}`);
    const db = await admin();
    const resumo = createHash("sha256");
    let cab: string[] | null = null, resto = "";
    const identidade = criarIdentidadeNota();
    let lote: Despesa[] = [];
    const dec = new TextDecoder();
    const descarregar = async () => { if (lote.length) { await gravarDespesas(db, lote, coleta); total += lote.length; lote = []; } };
    let processa: (txt: string, fim: boolean) => Promise<void>;
    processa = async (txt, fim) => {
      const linhas = (resto + txt).split("\n");
      resto = fim ? "" : linhas.pop() ?? "";
      for (const l of linhas) {
        if (!l) continue;
        if (!cab) { cab = campos(l); continue; }
        const v = campos(l), g = (n: string) => v[cab!.indexOf(n)] ?? "";
        const id = g("ideCadastro");
        if (!/^\d+$/.test(id)) continue;
        const base = {
          casa: "camara" as const, parlamentar_id: id, ano: Number(g("numAno")) || ano, mes: Number(g("numMes")),
          data: g("datEmissao").slice(0, 10), categoria: g("txtDescricao"), fornecedor: g("txtFornecedor"),
          cnpj_cpf: g("txtCNPJCPF"), valor: Number(g("vlrLiquido").replace(",", ".")) || 0, documento_url: g("urlDocumento") || null,
        };
        if (!base.fornecedor || base.mes < 1 || base.mes > 12) continue;
        lote.push({ ...base, linha_hash: identidade(v) });
        if (lote.length >= 500) await descarregar();
      }
    };
    await new Promise<void>((resolve, reject) => {
      let cadeia = Promise.resolve();
      const uz = new Unzip((f) => {
        f.ondata = (err, chunk, final) => {
          if (err) return reject(err);
          cadeia = cadeia.then(() => processa(dec.decode(chunk, { stream: !final }), final)).then(() => descarregar());
          cadeia.catch(reject);
          if (final) cadeia.then(() => resolve()).catch(reject);
        };
        f.start();
      });
      uz.register(UnzipInflate);
      (async () => {
        const rd = r.body!.getReader();
        for (;;) {
          const { done, value } = await rd.read();
          if (done) { uz.push(new Uint8Array(0), true); break; }
          resumo.update(value); uz.push(value);
        }
      })().catch(reject);
    });
    await descarregar();
    const h = resumo.digest("hex");
    const { error: publicacao } = await db.rpc("publicar_despesas", { p_coleta: coleta, p_casa: "camara", p_ano: ano, p_hash: h });
    if (publicacao) throw publicacao;
    await atualizarRanking(db);
    return { etapa: `ceap-${ano}`, registros: total, hash: h };
  } catch (e) {
    await terminar(coleta, "erro", total, null, erro(e));
    throw e;
  }
}

export async function sincronizarCeaps(ano: number) {
  const url = `${CEAPS}/${ano}`;
  const coleta = await iniciar(`Senado — CEAPS ${ano}`, url);
  try {
    const bruto = await texto(url);
    const dados = JSON.parse(bruto) as any[];
    const identidade = criarIdentidadeNota();
    const despesas: Despesa[] = dados.map((x) => {
      const base = {
        casa: "senado" as const, parlamentar_id: String(x.codSenador), ano: Number(x.ano), mes: Number(x.mes),
        data: String(x.data ?? "").slice(0, 10), categoria: String(x.tipoDespesa ?? ""), fornecedor: String(x.fornecedor ?? ""),
        cnpj_cpf: String(x.cpfCnpj ?? ""), valor: Number(x.valorReembolsado) || 0, documento_url: null,
      };
      return { ...base, linha_hash: identidade(base) };
    }).filter((d) => d.parlamentar_id && d.fornecedor && d.mes >= 1 && d.mes <= 12);
    const db = await admin();
    await gravarDespesas(db, despesas, coleta);
    const h = createHash("sha256").update(bruto).digest("hex");
    const { error: publicacao } = await db.rpc("publicar_despesas", { p_coleta: coleta, p_casa: "senado", p_ano: ano, p_hash: h });
    if (publicacao) throw publicacao;
    await atualizarRanking(db);
    return { etapa: `ceaps-${ano}`, registros: despesas.length, hash: h };
  } catch (e) {
    await terminar(coleta, "erro", 0, null, erro(e));
    throw e;
  }
}

export async function sincronizarEmendas() {
  const { baixarResumo, URL_EMENDAS } = await import("./emendas.server");
  const coleta = await iniciar("emendas", URL_EMENDAS);
  try {
    const linhas = await baixarResumo();
    if (linhas.length < 1000) throw new Error("Arquivo de emendas veio incompleto");
    const db = await admin();
    await emLotes(linhas, 2000, async (lote) => { const { error } = await db.from("emendas_carga").insert(lote.map((l) => ({ ...l, coleta_id: coleta }))); if (error) throw error; });
    const { error: publicacao } = await db.rpc("publicar_emendas", { p_coleta: coleta, p_hash: hash(linhas.length + ":" + linhas.reduce((s, l) => s + l.empenhado, 0)) });
    if (publicacao) throw publicacao;
    return { registros: linhas.length };
  } catch (e) { await terminar(coleta, "erro", 0, null, erro(e)); throw e; }
}

const urlArqProp = (arq: string, ano: number) => `https://dadosabertos.camara.leg.br/arquivos/${arq}/csv/${arq}-${ano}.csv`;

/** Lê um CSV oficial em fluxo, linha a linha, entregando cada registro pelo nome da coluna. */
async function lerCsv(url: string, linha: (g: (n: string) => string) => Promise<void> | void, resumo?: ReturnType<typeof createHash>) {
  const { criarLeitorCsv } = await import("./csv");
  const r = await fetch(url);
  if (!r.ok || !r.body) throw new Error(`Arquivo respondeu ${r.status}`);
  const leitor = criarLeitorCsv(), dec = new TextDecoder();
  let cab: string[] | null = null;
  const trata = async (linhas: string[][]) => {
    for (const v of linhas) {
      if (!cab) { cab = v; continue; }
      const c = cab;
      await linha((n) => v[c.indexOf(n)] ?? "");
    }
  };
  const rd = r.body.getReader();
  for (;;) {
    const { done, value } = await rd.read();
    if (done) { await trata(leitor.ler(dec.decode(), true)); break; }
    resumo?.update(value);
    await trata(leitor.ler(dec.decode(value, { stream: true })));
  }
}

/** Índice de projetos legislativos apresentados num ano, com a situação oficial mais recente. */
export async function sincronizarProposicoes(ano: number) {
  const { grupoSituacao } = await import("./situacao");
  const url = urlArqProp("proposicoes", ano), urlTemas = urlArqProp("proposicoesTemas", ano);
  const coleta = await iniciar(`Câmara — Proposições ${ano}`, `${url} | ${urlTemas}`);
  let total = 0;
  try {
    const temas = new Map<number, number[]>();
    await lerCsv(urlTemas, (g) => {
      const id = Number(g("uriProposicao").split("/").pop()), cod = Number(g("codTema"));
      if (!id || !cod || !TIPOS_INDICE.includes(g("siglaTipo"))) return;
      const t = temas.get(id); if (t) { if (!t.includes(cod)) t.push(cod); } else temas.set(id, [cod]);
    });
    const db = await admin();
    const resumo = createHash("sha256");
    let lote: Record<string, unknown>[] = [];
    const grava = async () => {
      if (!lote.length) return;
      const { error } = await db.from("proposicoes_camara").upsert(lote as never);
      if (error) throw error;
      total += lote.length; lote = [];
    };
    const agora = new Date().toISOString();
    await lerCsv(url, async (g) => {
      const tipo = g("siglaTipo"), id = Number(g("id"));
      if (!id || !TIPOS_INDICE.includes(tipo)) return;
      const situacao = g("ultimoStatus_descricaoSituacao");
      lote.push({
        id, sigla_tipo: tipo, numero: Number(g("numero")) || 0, ano: Number(g("ano")) || ano,
        ementa: g("ementa").slice(0, 1000), keywords: g("keywords").slice(0, 600), temas: temas.get(id) ?? [],
        data_apresentacao: g("dataApresentacao").slice(0, 10) || null, situacao, grupo: grupoSituacao(situacao),
        data_situacao: g("ultimoStatus_dataHora").slice(0, 10) || null, coleta_id: coleta, atualizado_em: agora,
      });
      if (lote.length >= 500) await grava();
    }, resumo);
    await grava();
    const h = resumo.digest("hex");
    await terminar(coleta, "sucesso", total, h, `Projetos ${TIPOS_INDICE.join(", ")} apresentados em ${ano}`);
    return { etapa: `proposicoes-${ano}`, registros: total, hash: h };
  } catch (e) {
    await terminar(coleta, "erro", total, null, erro(e));
    throw e;
  }
}

export async function sincronizarDiario() {
  const ano = new Date().getFullYear();
  // Sequencial: respeita o limite de conexões e mantém a última coleta válida se uma fonte falhar.
  const resultados = [];
  resultados.push(await sincronizarParlamentares());
  resultados.push(await sincronizarCeap(ano));
  resultados.push(await sincronizarCeaps(ano));
  // Projetos: o ano atual e o anterior todo dia, e um ano antigo por dia em rodízio,
  // para que mudanças de situação de projetos antigos também cheguem ao índice.
  for (const a of [ano, ano - 1, 2003 + (Math.floor(Date.now() / 864e5) % (ano - 1 - 2003))]) {
    try { resultados.push(await sincronizarProposicoes(a)); }
    catch (e) { console.error(`Falha ao indexar proposições de ${a}`, e); }
  }
  return resultados;
}

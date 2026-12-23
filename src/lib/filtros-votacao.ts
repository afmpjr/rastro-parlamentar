// Regras puras (sem acesso a rede) para buscar e filtrar votações e montar textos de compartilhamento.
// Usadas no comparador, no teste de compatibilidade e nas fichas; seguras para o navegador.

/** Explica em linguagem simples o que estava sendo decidido, a partir da descrição oficial. */
export function oQueSeDecidia(d: string) {
  const t = d.toLowerCase();
  if (/urg[êe]ncia/.test(t)) return "Acelerar a tramitação (pedido de urgência)";
  if (/reda[çc][ãa]o final/.test(t)) return "Texto final do projeto";
  if (/destaque|emenda aglutinativa|emenda/.test(t)) return "Mudança em parte do texto (emenda ou destaque)";
  if (/substitutivo/.test(t)) return "Versão alternativa do texto (substitutivo)";
  if (/recurso/.test(t)) return "Recurso contra decisão de comissão";
  if (/retirada de pauta|adiamento|encerramento da discuss|requerimento/.test(t)) return "Procedimento: pauta, adiamento ou andamento da sessão";
  if (/parecer/.test(t)) return "Parecer do relator";
  if (/projeto|proposta|medida provis|pec|texto/.test(t)) return "O projeto em si (mérito)";
  return "";
}

export type Natureza = "merito" | "procedimento" | "indefinida";

/** Mérito decide o conteúdo do texto; procedimento decide rito, pauta ou andamento da sessão. */
export function naturezaVotacao(decidia: string): Natureza {
  if (!decidia) return "indefinida";
  if (/^(Acelerar|Procedimento|Recurso)/.test(decidia)) return "procedimento";
  return "merito";
}

export const normalizar = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Todas as palavras digitadas precisam aparecer em algum dos textos (sem diferenciar acento ou maiúscula). */
export function contemTermos(textos: (string | null | undefined)[], busca: string) {
  const termos = normalizar(busca).replace(/[/.,;:()-]/g, " ").split(/\s+/).filter(Boolean);
  if (!termos.length) return true;
  const alvo = normalizar(textos.filter(Boolean).join(" ")).replace(/[/.,;:()-]/g, " ");
  return termos.every((t) => alvo.includes(t));
}

const lado = (v: string | undefined) => (v === "Sim" ? "Sim" : v === "Não" ? "Não" : null);

/** Os dois votaram Sim ou Não e escolheram lados diferentes. */
export function duplaDivergiu(votos: string[], a: number, b: number) {
  const x = lado(votos[a]); const y = lado(votos[b]);
  return x != null && y != null && x !== y;
}

/** Algum dos parlamentares comparados não aparece na lista oficial de votos dessa votação. */
export const comAusencia = (votos: string[]) => votos.some((v) => !v);

export type ItemRanking = { nome: string; partido: string; uf: string; pct: number; comum?: number };

/** Texto curto para copiar ou mandar no WhatsApp com o resultado do teste. */
export function textoResultado({ casa, ano, respondidas, ranking, url }: { casa: "camara" | "senado"; ano: number; respondidas: number; ranking: ItemRanking[]; url: string }) {
  const quem = casa === "camara" ? "deputados" : "senadores";
  const top = ranking.slice(0, 3).map((p, i) => `${i + 1}. ${p.nome} (${p.partido}-${p.uf}) — ${p.pct}%${p.comum ? ` (${p.comum} votações em comum)` : ""}`);
  return [
    `Fiz o teste de compatibilidade do Plenário Aberto com ${respondidas} votações reais de ${ano}.`,
    top.length ? `Os ${quem} que mais votaram como eu:` : `Nenhum dos ${quem} votou em votações suficientes para comparar.`,
    ...top,
    `Faça o seu: ${url}`,
  ].join("\n");
}

/** Versão enxuta dentro de 280 caracteres para X/Twitter, sem enviar respostas individuais. */
export function textoResultadoX({ casa, ano, respondidas, ranking, url }: { casa: "camara" | "senado"; ano: number; respondidas: number; ranking: ItemRanking[]; url: string }) {
  const quem = casa === "camara" ? "deputado(a)" : "senador(a)";
  const primeiro = ranking[0];
  if (!primeiro) return `Fiz o teste de compatibilidade do Plenário Aberto com ${respondidas} votações reais de ${ano}. Faça o seu: ${url}`;
  const base = `Teste do Plenário Aberto (${ano}, ${respondidas} votações): maior afinidade com ${primeiro.nome} (${primeiro.partido}-${primeiro.uf}), ${primeiro.pct}%${primeiro.comum ? ` em ${primeiro.comum} votações` : ""} como ${quem}.`;
  const link = url.slice(0, 100);
  return `${base.slice(0, Math.max(0, 279 - link.length))} ${link}`;
}

/**
 * Compara um voto com a orientação oficial de uma bancada (governo, oposição).
 * Só conta quando os dois lados são Sim ou Não: ausência, abstenção, obstrução e "liberado" ficam de fora (null).
 */
export function seguiuOrientacao(voto: string | undefined, orientacao: string | undefined): boolean | null {
  const v = lado(voto); const o = lado(orientacao);
  return v == null || o == null ? null : v === o;
}

/** Percentual inteiro de votos iguais à orientação; null quando não há votação comparável. */
export const taxaOrientacao = (iguais: number, total: number) => (total > 0 ? Math.round((iguais / total) * 100) : null);

/** Extrai a orientação oficial pelas colunas nomeadas, não pela posição do texto da descrição. */
export function orientacaoOficial(cabecalho: string[], campos: string[]) {
  const id = campos[cabecalho.indexOf("idVotacao")] ?? "";
  const bancada = campos[cabecalho.indexOf("siglaBancada")] ?? "";
  const orientacao = campos[cabecalho.indexOf("orientacao")] ?? "";
  return id && (bancada === "Governo" || bancada === "Oposição") ? { id, bancada, orientacao } : null;
}

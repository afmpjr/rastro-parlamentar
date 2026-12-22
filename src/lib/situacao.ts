// Classifica a situação oficial de uma proposição em grupos visuais. A regra é da plataforma, a partir do texto oficial.
export type Grupo = "aprovada" | "votacao" | "analise" | "sem-analise" | "arquivada" | "encerrada" | "desconhecida";
export const GRUPOS: Record<Grupo, { rotulo: string; explica: string }> = {
  aprovada: { rotulo: "Aprovada / virou lei", explica: "Aprovada, transformada em norma ou enviada à sanção." },
  votacao: { rotulo: "Pronta para votar", explica: "Na pauta ou pronta para ser votada no plenário ou em comissão." },
  analise: { rotulo: "Em análise", explica: "Aguardando parecer de relator ou em discussão em comissão." },
  "sem-analise": { rotulo: "Ainda não analisada", explica: "Recém-apresentada, aguardando despacho ou a escolha de um relator." },
  arquivada: { rotulo: "Arquivada", explica: "Arquivada; só volta a tramitar se for desarquivada." },
  encerrada: { rotulo: "Rejeitada / retirada", explica: "Rejeitada, retirada pelo autor, prejudicada ou devolvida." },
  desconhecida: { rotulo: "Situação não informada", explica: "A fonte não informou a situação." },
};
export function grupoSituacao(s: string): Grupo {
  const t = s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  if (!t.trim()) return "desconhecida";
  if (/arquivad/.test(t)) return "arquivada";
  if (/transformad|norma juridica|sancao|aprovad|remetida a (camara|sancao)|promulga|enviada ao senado|autografo/.test(t)) return "aprovada";
  if (/rejeitad|retirad|prejudicad|devolvid|vetad|declarad|perdeu a eficacia/.test(t)) return "encerrada";
  if (/pauta|ordem do dia|pronta|incluida/.test(t)) return "votacao";
  if (/designacao (de|do) relator|despacho|recebimento|leitura|apresentac|aguardando constituicao|aguardando criacao/.test(t)) return "sem-analise";
  return "analise";
}
export const diasParada = (data: string) => (data ? Math.floor((Date.now() - new Date(data).getTime()) / 864e5) : null);

/** Grupos que encerram a tramitação: não contam como "parados". */
export const GRUPOS_FINAIS: Grupo[] = ["aprovada", "arquivada", "encerrada"];
/** Tipos de projeto legislativo da Câmara guardados no índice de projetos parados. */
export const TIPOS_INDICE = ["PL", "PEC", "PLP", "MPV", "PDL", "PDC", "PRC", "PLV"];
/** Data limite (AAAA-MM-DD): parada há mais de `anos` anos é quem não muda de situação desde antes dela. */
export const corteParada = (anos: number, hoje = Date.now()) => new Date(hoje - anos * 365 * 864e5).toISOString().slice(0, 10);
/** Ainda não concluída e sem mudança de situação há mais de `anos` anos. */
export const paradaHa = (p: { situacao: string; dataSituacao: string }, anos: number, hoje = Date.now()) =>
  !GRUPOS_FINAIS.includes(grupoSituacao(p.situacao)) && !!p.dataSituacao && p.dataSituacao.slice(0, 10) < corteParada(anos, hoje);

/** Mensagem neutra e verificável para o cidadão pedir andamento ou esclarecimento oficial sobre um projeto parado. */
export function mensagemCobrancaProjeto(d: {
  identificacao: string; casa: "camara" | "senado"; situacao: string; dataSituacao: string; orgao: string; relator: string; linkOficial: string;
}) {
  const nomeCasa = d.casa === "camara" ? "Câmara dos Deputados" : "Senado Federal";
  const dataBr = d.dataSituacao ? d.dataSituacao.slice(0, 10).split("-").reverse().join("/") : "";
  const detalhes = [
    d.situacao ? `Situação oficial registrada: ${d.situacao}${dataBr ? ` (desde ${dataBr})` : ""}.` : "",
    d.orgao ? `Órgão atual na tramitação: ${d.orgao}.` : "",
    d.relator ? `Relatoria registrada: ${d.relator}.` : "",
  ].filter(Boolean).join("\n");
  return `Prezado(a),

Como cidadão(ã), acompanho a tramitação da proposição ${d.identificacao} na ${nomeCasa} e gostaria de solicitar informações sobre o andamento atual e a previsão de análise ou pauta.

${detalhes}
Fonte oficial: ${d.linkOficial}

Agradeço a atenção e o retorno sobre as próximas etapas previstas.`;
}

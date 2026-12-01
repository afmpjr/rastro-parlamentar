/**
 * Traduz qualquer falha técnica numa explicação em português para o cidadão.
 * A mensagem original (muitas vezes em inglês, vinda do servidor ou da fonte
 * oficial) nunca é exibida: só serve para escolher o tipo de explicação.
 */
export type TipoErro = "fonte-fora" | "conexao" | "nao-encontrado" | "generico";

export function tipoErro(erro: unknown): TipoErro {
  const msg = (erro instanceof Error ? erro.message : typeof erro === "string" ? erro : "").toLowerCase();
  if (/não encontrad|nao encontrad|not found|404/.test(msg)) return "nao-encontrado";
  if (/fonte respondeu (5\d\d|429)|indispon|unavailable|timeout|timed out|demor|502|503|504/.test(msg)) return "fonte-fora";
  if (/fetch|network|rede|conex|promise|request|aborted|abort|socket|econn/.test(msg)) return "conexao";
  return "generico";
}

export const EXPLICACAO: Record<TipoErro, string> = {
  "fonte-fora": "A fonte oficial está fora do ar ou demorou demais para responder. Isso costuma passar em poucos minutos.",
  conexao: "A conexão com a fonte oficial foi interrompida no meio da leitura. Tente novamente.",
  "nao-encontrado": "Não encontramos esse registro na fonte oficial. Ele pode ter mudado de número ou ainda não ter sido publicado.",
  generico: "Aconteceu uma falha inesperada ao buscar os dados. Tente novamente em instantes.",
};

export const mensagemErro = (erro: unknown) => EXPLICACAO[tipoErro(erro)];

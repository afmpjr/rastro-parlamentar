import type { Fonte } from "./fontes.functions";

/** Cache limitado, apenas de respostas já resolvidas; nunca continua uma coleta depois do fim da requisição. */
export function criarCacheFontes(ttl = 3600_000, validade = 86400_000, limite = 20) {
  const cache = new Map<string, { t: number; valor: unknown }>();
  return async <T extends { fontes: Fonte[] }>(chave: string, carregar: () => Promise<T>): Promise<T> => {
    const anterior = cache.get(chave);
    if (anterior && Date.now() - anterior.t < ttl) return anterior.valor as T;
    try {
      const valor = await carregar();
      cache.delete(chave);
      cache.set(chave, { t: Date.now(), valor });
      while (cache.size > limite) {
        const primeira = cache.keys().next().value;
        if (primeira === undefined) break;
        cache.delete(primeira);
      }
      return valor;
    } catch (erro) {
      // Um registro removido não deve reaparecer a partir do cache.
      const naoEncontrado = erro instanceof Error && /404|not found|não encontrad/i.test(erro.message);
      if (!anterior || naoEncontrado || Date.now() - anterior.t >= validade) throw erro;
      const valor = anterior.valor as T;
      return { ...valor, fontes: valor.fontes.map((f) => ({ ...f, cacheAntigo: true })) };
    }
  };
}
export const respostaComCache = criarCacheFontes();

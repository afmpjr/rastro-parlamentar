import { createHash } from "node:crypto";

/** Preserva ocorrências idênticas sem vincular a identidade à posição global no CSV. */
export function criarIdentidadeNota() {
  const ocorrencias = new Map<string, number>();
  return (campos: unknown) => {
    const conteudo = createHash("sha256").update(JSON.stringify(campos)).digest("hex");
    const n = ocorrencias.get(conteudo) ?? 0;
    ocorrencias.set(conteudo, n + 1);
    return createHash("sha256").update(`${conteudo}:${n}`).digest("hex");
  };
}
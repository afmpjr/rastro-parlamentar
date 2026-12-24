import { expect, it } from "vitest";
import { criarIdentidadeNota } from "@/lib/identidade-nota.server";
it("inserir outra nota não muda a chave de uma nota existente", () => {
  const antes = criarIdentidadeNota();
  const depois = criarIdentidadeNota();
  const chave = antes(["doc1", 100]);
  depois(["docNovo", 20]);
  expect(depois(["doc1", 100])).toBe(chave);
});
it("preserva duas ocorrências idênticas da fonte sem conflito de gravação", () => {
  const identidade = criarIdentidadeNota();
  expect(identidade(["doc1", 100])).not.toBe(identidade(["doc1", 100]));
});
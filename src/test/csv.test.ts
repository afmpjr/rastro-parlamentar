import { describe, expect, it } from "vitest";
import { criarLeitorCsv } from "@/lib/csv";

describe("leitor de CSV em fluxo", () => {
  it("mantém quebras de linha e aspas dentro de um campo, mesmo partidas entre pedaços", () => {
    const l = criarLeitorCsv();
    const a = l.ler('\uFEFF"id";"ementa"\n"1";"Linha um\nlinha ""dois');
    const b = l.ler('"" fim"\n"2";"simples"\n', true);
    expect([...a, ...b]).toEqual([["id", "ementa"], ["1", 'Linha um\nlinha "dois" fim'], ["2", "simples"]]);
  });
  it("aceita campos vazios e linha final sem quebra", () => {
    const l = criarLeitorCsv();
    expect(l.ler('"a";"";"c"\n"x";"y";""', true)).toEqual([["a", "", "c"], ["x", "y", ""]]);
  });
});

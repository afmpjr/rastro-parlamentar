import { describe, expect, it } from "vitest";
import { agruparFornecedores } from "@/lib/fornecedores";

describe("Fornecedores da cota parlamentar", () => {
  it("junta notas do mesmo CNPJ mesmo com nome escrito diferente", () => {
    const g = agruparFornecedores([
      { fornecedor: "POSTO ALFA LTDA", cnpjCpf: "12.345.678/0001-90", valor: 100 },
      { fornecedor: "Posto Alfa", cnpjCpf: "12345678000190", valor: 50 },
      { fornecedor: "CIA AEREA", cnpjCpf: "98.765.432/0001-10", valor: 50 },
    ]);
    expect(g).toHaveLength(2);
    expect(g[0]).toMatchObject({ nome: "POSTO ALFA LTDA", total: 150, notas: 2, parte: 75 });
    expect(g[1]).toMatchObject({ total: 50, notas: 1, parte: 25 });
  });
  it("sem documento, separa por nome e ordena do maior para o menor", () => {
    const g = agruparFornecedores([
      { fornecedor: "A", cnpjCpf: "", valor: 10 },
      { fornecedor: "B", cnpjCpf: "", valor: 30 },
    ]);
    expect(g.map((x) => x.nome)).toEqual(["B", "A"]);
  });
  it("mantém estornos no valor líquido sem inventar percentual quando o saldo é zero", () => {
    const g = agruparFornecedores([{ fornecedor: "A", cnpjCpf: "1", valor: 100 }, { fornecedor: "A", cnpjCpf: "1", valor: -100 }]);
    expect(g[0]).toMatchObject({ total: 0, estornos: 100, notas: 2, parte: null });
  });
  it("lista vazia não divide por zero", () => {
    expect(agruparFornecedores([])).toEqual([]);
    expect(agruparFornecedores([{ fornecedor: "A", cnpjCpf: "1", valor: 0 }])[0]?.parte).toBeNull();
  });
});

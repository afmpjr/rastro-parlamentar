import { describe, expect, it } from "vitest";
import { criarLeitorCsv } from "@/lib/csv";
import { orientacaoOficial, seguiuOrientacao } from "@/lib/filtros-votacao";

describe("Arquivo oficial de orientações", () => {
  it("preserva a bancada e a orientação com aspas duplicadas e quebras na descrição", () => {
    const csv = criarLeitorCsv();
    const linhas = csv.ler('"idVotacao";"descricao";"siglaBancada";"orientacao"\n"123-1";"Resultado: 44 votos ""Sim"".\nTexto final.";"Governo";"Não"\n"123-1";"Outra descrição";"Oposição";"Sim"', true);
    const cab = linhas[0] ?? [];
    const gov = orientacaoOficial(cab, linhas[1] ?? []);
    const opo = orientacaoOficial(cab, linhas[2] ?? []);
    expect(gov).toEqual({ id: "123-1", bancada: "Governo", orientacao: "Não" });
    expect(opo).toEqual({ id: "123-1", bancada: "Oposição", orientacao: "Sim" });
    expect(seguiuOrientacao("Sim", gov?.orientacao)).toBe(false);
    expect(seguiuOrientacao("Sim", opo?.orientacao)).toBe(true);
  });
  it("não trata maioria ou bloco partidário como governo", () => {
    expect(orientacaoOficial(["idVotacao", "siglaBancada", "orientacao"], ["123-1", "Maioria", "Sim"])).toBeNull();
  });
});

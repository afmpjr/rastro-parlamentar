import { describe, expect, it } from "vitest";
import { comAusencia, contemTermos, duplaDivergiu, naturezaVotacao, oQueSeDecidia, textoResultado } from "@/lib/filtros-votacao";

describe("Busca de votações", () => {
  it("encontra pelo número do projeto mesmo com barra e ano", () => {
    expect(contemTermos(["PL 4921/2025"], "pl 4921")).toBe(true);
  });
  it("ignora acentos e exige todas as palavras", () => {
    expect(contemTermos(["Dispõe sobre a educação básica"], "educacao basica")).toBe(true);
    expect(contemTermos(["Dispõe sobre a educação básica"], "educacao saude")).toBe(false);
  });
});

describe("Tipo de votação", () => {
  it("urgência é procedimento", () => {
    expect(naturezaVotacao(oQueSeDecidia("Requerimento de Urgência (Art. 155 do RICD)"))).toBe("procedimento");
  });
  it("retirada de pauta é procedimento", () => {
    expect(naturezaVotacao(oQueSeDecidia("Requerimento de retirada de pauta"))).toBe("procedimento");
  });
  it("votação do projeto é mérito", () => {
    expect(naturezaVotacao(oQueSeDecidia("Aprovado o Projeto de Lei"))).toBe("merito");
  });
});

describe("Divergência e ausência", () => {
  it("dupla diverge só quando os dois votaram Sim/Não em lados opostos", () => {
    expect(duplaDivergiu(["Sim", "Não", ""], 0, 1)).toBe(true);
    expect(duplaDivergiu(["Sim", "Não", ""], 0, 2)).toBe(false);
    expect(duplaDivergiu(["Sim", "Abstenção"], 0, 1)).toBe(false);
  });
  it("ausência é quem não aparece na lista de votos", () => {
    expect(comAusencia(["Sim", ""])).toBe(true);
    expect(comAusencia(["Sim", "Não"])).toBe(false);
  });
});

describe("Texto para compartilhar", () => {
  it("lista os 3 mais compatíveis e o link", () => {
    const t = textoResultado({ casa: "camara", ano: 2026, respondidas: 8, url: "https://x/compatibilidade", ranking: [
      { nome: "A", partido: "P1", uf: "MT", pct: 90 }, { nome: "B", partido: "P2", uf: "SP", pct: 80 },
      { nome: "C", partido: "P3", uf: "RJ", pct: 70 }, { nome: "D", partido: "P4", uf: "BA", pct: 60 },
    ] });
    expect(t).toContain("1. A (P1-MT) — 90%");
    expect(t).toContain("3. C (P3-RJ) — 70%");
    expect(t).not.toContain("D (P4-BA)");
    expect(t).toContain("https://x/compatibilidade");
  });
});

describe("Voto comparado à orientação oficial", () => {
  it("conta só quando voto e orientação são Sim ou Não", async () => {
    const { seguiuOrientacao, taxaOrientacao } = await import("@/lib/filtros-votacao");
    expect(seguiuOrientacao("Sim", "Sim")).toBe(true);
    expect(seguiuOrientacao("Não", "Sim")).toBe(false);
    expect(seguiuOrientacao("Sim", "Liberado")).toBeNull();
    expect(seguiuOrientacao("Sim", "Obstrução")).toBeNull();
    expect(seguiuOrientacao("Abstenção", "Sim")).toBeNull();
    expect(seguiuOrientacao(undefined, "Não")).toBeNull();
    expect(taxaOrientacao(3, 4)).toBe(75);
    expect(taxaOrientacao(0, 0)).toBeNull();
  });
});

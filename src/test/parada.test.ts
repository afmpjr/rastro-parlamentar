import { describe, expect, it } from "vitest";
import { corteParada, paradaHa } from "@/lib/situacao";

const hoje = Date.parse("2026-12-01T12:00:00Z");
describe("projetos parados", () => {
  it("o corte de 1 ano é 365 dias antes de hoje", () => {
    expect(corteParada(1, hoje)).toBe("2025-12-01");
    expect(corteParada(2, hoje)).toBe("2024-12-01");
  });
  it("conta projeto em análise sem mudança há mais de 1 ano", () => {
    expect(paradaHa({ situacao: "Aguardando Parecer", dataSituacao: "2025-06-10" }, 1, hoje)).toBe(true);
    expect(paradaHa({ situacao: "Aguardando Parecer", dataSituacao: "2025-06-10" }, 2, hoje)).toBe(false);
  });
  it("não conta projeto que mudou de situação no último ano", () => {
    expect(paradaHa({ situacao: "Pronta para Pauta", dataSituacao: "2026-03-01" }, 1, hoje)).toBe(false);
  });
  it("não conta projeto concluído (arquivado, virou lei ou retirado), por mais antigo que seja", () => {
    expect(paradaHa({ situacao: "Arquivada", dataSituacao: "2010-01-01" }, 1, hoje)).toBe(false);
    expect(paradaHa({ situacao: "Transformado em Norma Jurídica", dataSituacao: "2010-01-01" }, 1, hoje)).toBe(false);
    expect(paradaHa({ situacao: "Retirado pelo(a) Autor(a)", dataSituacao: "2010-01-01" }, 1, hoje)).toBe(false);
  });
  it("sem data de situação não dá para afirmar que está parado", () => {
    expect(paradaHa({ situacao: "Aguardando Parecer", dataSituacao: "" }, 1, hoje)).toBe(false);
  });
});

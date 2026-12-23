import { describe, it, expect } from "vitest";
import { documentoFornecedor, documentoValido, formatarDocumento, filtroDossie, percentualLiquido } from "@/lib/dossie";
describe("Dossiê do fornecedor", () => {
  it("consulta o mesmo documento independentemente da máscara", () => {
    expect(documentoFornecedor("12.345.678/0001-90")).toBe("12345678000190");
    expect(formatarDocumento("12345678000190")).toBe("12.345.678/0001-90");
  });
  it("não permite buscar documentos incompletos", () => {
    expect(documentoValido("1234")).toBe(false);
    expect(documentoValido("12345678901")).toBe(false);
  });
  it("não calcula percentual com saldo total zero ou negativo", () => {
    expect(percentualLiquido(50, 200)).toBe(25);
    expect(percentualLiquido(50, 0)).toBeNull();
    expect(percentualLiquido(50, -100)).toBeNull();
  });
  it("limita paginação e rejeita opções de consulta desconhecidas", () => {
    expect(filtroDossie({ pagina: -3, casa: "outra", ordem: "invalida", ano: -1 })).toEqual({ pagina: 1, casa: "", ordem: "recentes", ano: 0 });
  });
});
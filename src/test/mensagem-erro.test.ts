import { describe, expect, it } from "vitest";
import { mensagemErro, tipoErro } from "@/lib/mensagem-erro";

describe("mensagens de erro para o cidadão", () => {
  it("promessa encerrada entre requisições vira falha de conexão em português", () => {
    const e = new Error("This promise was created by a request that has since ended, so it can never settle.");
    expect(tipoErro(e)).toBe("conexao");
    expect(mensagemErro(e)).not.toMatch(/promise|request/i);
  });
  it("fonte oficial fora do ar é reconhecida", () => {
    expect(tipoErro(new Error("Fonte respondeu 503"))).toBe("fonte-fora");
  });
  it("registro inexistente é reconhecido", () => {
    expect(tipoErro(new Error("Proposição não encontrada na Câmara"))).toBe("nao-encontrado");
  });
  it("erro desconhecido recebe explicação genérica, nunca o texto original", () => {
    const e = new Error("Cannot read properties of undefined (reading 'x')");
    expect(tipoErro(e)).toBe("generico");
    expect(mensagemErro(e)).not.toContain("Cannot read");
  });
});

describe("fonte lenta", () => {
  it("prazo estourado é explicado como fonte fora do ar ou lenta", () => {
    expect(tipoErro(new Error("Fonte demorou mais de 20s para responder"))).toBe("fonte-fora");
  });
});

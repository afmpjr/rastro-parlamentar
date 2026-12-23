import { expect, it } from "vitest";
import { documentoValido, exibirDocumento, filtroRankingFornecedores } from "@/lib/dossie";
import { chaveFornecedor } from "@/lib/fornecedores";
import { mensagemCobrancaProjeto, grupoSituacao } from "@/lib/situacao";
import { textoResultadoX } from "@/lib/filtros-votacao";
import { pedidoEmendas } from "@/lib/execucao-emendas";

it("protege CPF e não abre dossiê de pessoas físicas", () => {
  expect(exibirDocumento("12345678901")).toBe("***.456.789-**");
  expect(documentoValido("12345678901")).toBe(false);
  expect(documentoValido("12.345.678/0001-90")).toBe(true);
});
it("documentos mascarados iguais não unem pessoas diferentes", () => {
  expect(chaveFornecedor({ cnpjCpf: "171.***.***-66", fornecedor: "Pessoa A" })).not.toBe(chaveFornecedor({ cnpjCpf: "171.***.***-66", fornecedor: "Pessoa B" }));
});
it("ranking limita ano e casa", () => {
  expect(filtroRankingFornecedores({ ano: 999999999, casa: "outra" })).toEqual({ ano: 0, casa: "" });
});
it("projeto que perdeu eficácia não conta como ativo", () => {
  expect(grupoSituacao("Perdeu a Eficácia")).toBe("encerrada");
});
it("cobrança não inventa destinatário ou causa da demora", () => {
  const m = mensagemCobrancaProjeto({ identificacao: "PL 1/2025", casa: "camara", situacao: "Aguardando parecer", dataSituacao: "2025-01-01", orgao: "", relator: "", linkOficial: "https://www.camara.leg.br/" });
  expect(m).toContain("PL 1/2025");
  expect(m).not.toContain("Relatoria registrada:");
  expect(m).toContain("01/01/2025");
});
it("X limita caracteres e mantém o número de votações em comum", () => {
  const m = textoResultadoX({ casa: "camara", ano: 2026, respondidas: 8, ranking: [{ nome: "Maria", partido: "ABC", uf: "MT", pct: 80, comum: 5 }], url: "https://rastro-parlamentar.lovable.app/compatibilidade" });
  expect(m.length).toBeLessThanOrEqual(280);
  expect(m).toContain("5 votações");
});
it("pedido inclui a área que restringe os totais", () => {
  const m = pedidoEmendas({ municipio: "Nobres", uf: "MT", autor: "", ano: 2026, area: "Saúde", empenhado: 100, pago: 20 });
  expect(m).toContain("na área de Saúde");
});
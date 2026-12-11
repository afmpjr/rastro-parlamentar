import { describe, expect, it } from "vitest";
import { noticiasContextuais, noticiaRelacionada, citaEstado, buscaImprensa, type Noticia } from "@/lib/noticias";
const noticia: Noticia = { titulo: "Nelson Barbudo participa de debate", resumo: "Saúde em Mato Grosso", url: "https://www.camara.leg.br/noticias/123", data: "2026-12-08T12:00:00.000Z", veiculo: "Câmara" };
describe("Notícias contextuais", () => {
  it("exige nome completo como expressão, sem confundir sobrenomes", () => {
    expect(noticiaRelacionada(noticia, { nome: "Nelson Barbudo", tipo: "politico" })).toBe(true);
    expect(noticiaRelacionada(noticia, { nome: "Nelson Silva", tipo: "politico" })).toBe(false);
  });
  it("aceita acentos e impede fragmentos de nomes de cidades", () => {
    expect(noticiaRelacionada({ ...noticia, titulo: "Ação em São Paulo" }, { nome: "sao paulo", tipo: "cidade" })).toBe(true);
    expect(noticiaRelacionada({ ...noticia, titulo: "Nobres recebe recursos" }, { nome: "Nobre", tipo: "cidade" })).toBe(false);
  });
  it("remove duplicatas e ordena pela publicação, não por importância", () => {
    const recente = { ...noticia, url: "https://www.camara.leg.br/noticias/124", data: "2026-12-09T12:00:00.000Z" };
    expect(noticiasContextuais([noticia, noticia, recente], { nome: "Nelson Barbudo", tipo: "politico" }).map((n) => n.url)).toEqual([recente.url, noticia.url]);
  });
  it("limita a seis e ignora links inseguros e datas ausentes", () => {
    const lista = Array.from({ length: 10 }, (_, i) => ({ ...noticia, url: `https://www.camara.leg.br/noticias/${i}` }));
    expect(noticiasContextuais(lista, { nome: "Nelson Barbudo", tipo: "politico" })).toHaveLength(6);
    expect(noticiasContextuais([{ ...noticia, url: "javascript:alert(1)" }, { ...noticia, data: "" }], { nome: "Nelson Barbudo", tipo: "politico" })).toEqual([]);
  });
  it("desambigua a busca externa de cidade pela UF", () => {
    const u = new URL(buscaImprensa({ nome: "Nobres", uf: "MT", tipo: "cidade" }));
    expect(u.searchParams.get("q")).toBe('"Nobres" MT');
  });
  it("não confunde Mato Grosso com Mato Grosso do Sul e aceita a sigla entre parênteses", () => {
    const base = { ...noticia, resumo: "" };
    expect(citaEstado({ ...base, titulo: "Seca atinge Mato Grosso do Sul" }, "MT")).toBe(false);
    expect(citaEstado({ ...base, titulo: "Seca atinge Mato Grosso do Sul" }, "MS")).toBe(true);
    expect(citaEstado({ ...base, titulo: "Seca atinge Mato Grosso e Mato Grosso do Sul" }, "MT")).toBe(true);
    expect(citaEstado({ ...base, titulo: "Rodovia em Cuiabá (MT) é liberada" }, "MT")).toBe(true);
    expect(citaEstado({ ...base, titulo: "Comissão reúne-se para votar" }, "SE")).toBe(false);
    expect(citaEstado({ ...base, titulo: "Senador Fulano (PL-MT) discursa" }, "MT")).toBe(false);
  });
  it("entre as menções ao estado, o título vem antes de uma citação de passagem no texto", () => {
    const noTexto = { ...noticia, titulo: "Serviços caem em outubro", resumo: "Houve alta em Mato Grosso", url: "https://www.camara.leg.br/noticias/301", data: "2026-12-10T12:00:00.000Z" };
    const noTitulo = { ...noticia, titulo: "Mato Grosso recebe recursos", resumo: "", url: "https://www.camara.leg.br/noticias/302", data: "2026-12-09T12:00:00.000Z" };
    expect(noticiasContextuais([noTexto, noTitulo], { nome: "Mato Grosso", uf: "MT", tipo: "estado" }).map((n) => n.url)).toEqual([noTitulo.url, noTexto.url]);
  });
  it("para um político, lista primeiro quem cita o nome e completa com o estado, cada um com seu selo", () => {
    const doEstado = { ...noticia, titulo: "Repasse para Mato Grosso", resumo: "", url: "https://www.camara.leg.br/noticias/200", data: "2026-12-10T12:00:00.000Z" };
    const r = noticiasContextuais([doEstado, noticia], { nome: "Nelson Barbudo", uf: "MT", tipo: "politico" });
    expect(r.map((n) => [n.url, n.motivo])).toEqual([[noticia.url, "nome"], [doEstado.url, "estado"]]);
    expect(noticiasContextuais([doEstado], { nome: "Mauro Mendes", uf: "MT", tipo: "politico" }).map((n) => n.motivo)).toEqual(["estado"]);
    expect(noticiasContextuais([doEstado], { nome: "Mauro Mendes", tipo: "politico" })).toEqual([]);
  });
});
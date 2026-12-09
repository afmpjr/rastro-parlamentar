import { describe, expect, it } from "vitest";
import { noticiasContextuais, noticiaRelacionada, buscaImprensa, type Noticia } from "@/lib/noticias";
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
});
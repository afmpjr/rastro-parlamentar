export type ContextoNoticias = { nome: string; uf?: string; tipo: "politico" | "estado" | "cidade" };
export type Noticia = { titulo: string; resumo: string; url: string; data: string; veiculo: string };
const normalizar = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
export function noticiaRelacionada(n: Noticia, contexto: ContextoNoticias) {
  const nome = normalizar(contexto.nome);
  if (nome.length < 3) return false;
  const texto = ` ${normalizar(`${n.titulo} ${n.resumo}`)} `;
  return texto.includes(` ${nome} `);
}
export function noticiasContextuais(lista: Noticia[], contexto: ContextoNoticias) {
  const unicas = new Map<string, Noticia>();
  for (const n of lista) if (noticiaRelacionada(n, contexto) && /^https:\/\//.test(n.url) && n.data) unicas.set(n.url, n);
  return [...unicas.values()].sort((a, b) => b.data.localeCompare(a.data)).slice(0, 6);
}
export const buscaImprensa = (c: ContextoNoticias) => `https://news.google.com/search?q=${encodeURIComponent(`"${c.nome}"${c.tipo === "cidade" && c.uf ? ` ${c.uf}` : ""}`)}&hl=pt-BR&gl=BR&ceid=BR:pt-419`;
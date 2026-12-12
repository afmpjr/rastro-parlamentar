import { NOMES_UF } from "./ufs";

export type ContextoNoticias = { nome: string; nomeCompleto?: string; cargo?: "governador" | "deputado" | "senador"; uf?: string; tipo: "politico" | "estado" | "cidade" };
/** Por que a notícia aparece: cita o nome consultado ou apenas o estado. */
export type MotivoNoticia = "nome" | "estado";
export type Noticia = { titulo: string; resumo: string; url: string; data: string; veiculo: string; motivo?: MotivoNoticia };
const normalizar = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const siglaValida = (uf?: string) => (uf && /^[A-Z]{2}$/.test(uf) && NOMES_UF[uf] ? uf : undefined);
export const estadoDoContexto = (c: ContextoNoticias) => { const uf = siglaValida(c.uf); return uf ? NOMES_UF[uf] : undefined; };

export function noticiaRelacionada(n: Noticia, contexto: ContextoNoticias) {
  const nome = normalizar(contexto.nome);
  if (nome.length < 3) return false;
  if (contexto.tipo !== "politico") return ` ${normalizar(`${n.titulo} ${n.resumo}`)} `.includes(` ${nome} `);
  const curto = !nome.includes(" ");
  const completo = normalizar(contexto.nomeCompleto ?? "");
  const nomes = new Set([nome]);
  if (completo.includes(" ")) {
    nomes.add(completo);
    // Apenas para nome de urna uninominal: prefixo composto do nome oficial,
    // nunca um apelido inventado ou um sobrenome isolado.
    const partes = completo.split(" ");
    if (curto && partes[0] === nome && partes[1] && !["de", "da", "do", "dos", "das"].includes(partes[1])) nomes.add(partes.slice(0, 2).join(" "));
  }
  // Título e frases são avaliados separadamente: o cargo em outra parte da
  // matéria não transforma uma cidade homônima em uma pessoa.
  const trechos = [n.titulo, ...n.resumo.split(/[.!?;\n]+/)];
  for (const trecho of trechos) {
    const texto = ` ${normalizar(trecho)} `;
    for (const alvo of nomes) {
      for (const match of texto.matchAll(new RegExp(`(?= ${alvo} )`, "g"))) {
        const inicio = match.index + 1;
        const antes = texto.slice(0, inicio);
        if (/(?:\bsao|\bsanta|\bsanto|\bmunicipio de|\bcidade de|\bhospital(?: de)?|\bparque(?: de)?|\bescola(?: de)?|\brua(?: de)?|\bavenida(?: de)?|\bigreja(?: de)?)\s+$/.test(antes)) continue;
        if (alvo.includes(" ")) return true;
        const perto = texto.slice(Math.max(0, inicio - 100), inicio + alvo.length + 100);
        const cargo = contexto.cargo ? new RegExp(`\\b${contexto.cargo}(?:a)?\\b`) : /\b(?:governador(?:a)?|deputad[oa]|senador(?:a)?)\b/;
        if (cargo.test(perto) || (contexto.uf && citaEstado({ ...n, titulo: trecho, resumo: "" }, contexto.uf))) return true;
      }
    }
  }
  return false;
}
/** Cita o estado por extenso (sem confundir com outro estado de nome mais longo) ou pela sigla em "(MT)" ou "/MT"; "PL-MT" identifica um parlamentar, não o estado. */
export function citaEstado(n: Noticia, uf: string) {
  const sigla = siglaValida(uf);
  if (!sigla) return false;
  const alvo = normalizar(NOMES_UF[sigla] ?? "");
  const bruto = `${n.titulo} ${n.resumo}`;
  let texto = ` ${normalizar(bruto)} `;
  for (const outro of Object.values(NOMES_UF)) {
    const o = normalizar(outro);
    if (o !== alvo && ` ${o} `.includes(` ${alvo} `)) texto = texto.split(` ${o} `).join("  ");
  }
  return texto.includes(` ${alvo} `) || new RegExp(`[(/]\\s?${sigla}(?![\\p{L}\\p{N}])`, "u").test(bruto);
}
export function noticiasContextuais(lista: Noticia[], contexto: ContextoNoticias) {
  const uf = siglaValida(contexto.uf);
  const validas = lista.filter((n) => /^https:\/\//.test(n.url) && n.data).sort((a, b) => b.data.localeCompare(a.data));
  const unicas = new Map<string, Noticia>();
  const incluir = (motivo: MotivoNoticia, cita: (n: Noticia) => boolean) => { for (const n of validas) if (!unicas.has(n.url) && cita(n)) unicas.set(n.url, { ...n, motivo }); };
  // Dentro das menções ao estado, o título vem antes de uma citação de passagem no corpo do texto.
  const doEstado = (sigla: string) => { incluir("estado", (n) => citaEstado({ ...n, resumo: "" }, sigla)); incluir("estado", (n) => citaEstado(n, sigla)); };
  if (contexto.tipo === "estado" && uf) doEstado(uf);
  else incluir(contexto.tipo === "estado" ? "estado" : "nome", (n) => noticiaRelacionada(n, contexto));
  // Para um político, o estado só completa a lista, depois das menções nominais e com selo próprio.
  if (contexto.tipo === "politico" && uf) doEstado(uf);
  return [...unicas.values()].slice(0, 6);
}
export const buscaImprensa = (c: ContextoNoticias) => `https://news.google.com/search?q=${encodeURIComponent(`"${c.nome}"${c.tipo !== "estado" && c.uf ? ` ${c.uf}` : ""}`)}&hl=pt-BR&gl=BR&ceid=BR:pt-419`;

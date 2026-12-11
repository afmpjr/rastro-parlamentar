import { XMLParser } from "fast-xml-parser";
import { criarCacheFontes } from "./cache-fontes.server";
import { noticiasContextuais, type ContextoNoticias, type Noticia } from "./noticias";
import type { Fonte } from "./fontes.functions";

const feeds = [
  { orgao: "Agência Câmara", url: "https://www.camara.leg.br/noticias/rss/ultimas-noticias", host: "www.camara.leg.br" },
  { orgao: "Agência Senado", url: "https://www12.senado.leg.br/noticias/rss", host: "www12.senado.leg.br" },
  { orgao: "Agência Brasil", url: "https://agenciabrasil.ebc.com.br/rss/ultimasnoticias/feed.xml", host: "agenciabrasil.ebc.com.br" },
  { orgao: "Agência Brasil · Política", url: "https://agenciabrasil.ebc.com.br/rss/politica/feed.xml", host: "agenciabrasil.ebc.com.br" },
  { orgao: "Agência Brasil · Geral", url: "https://agenciabrasil.ebc.com.br/rss/geral/feed.xml", host: "agenciabrasil.ebc.com.br" },
  { orgao: "Agência Brasil · Economia", url: "https://agenciabrasil.ebc.com.br/rss/economia/feed.xml", host: "agenciabrasil.ebc.com.br" },
  { orgao: "Agência Brasil · Justiça", url: "https://agenciabrasil.ebc.com.br/rss/justica/feed.xml", host: "agenciabrasil.ebc.com.br" },
  { orgao: "Agência Brasil · Saúde", url: "https://agenciabrasil.ebc.com.br/rss/saude/feed.xml", host: "agenciabrasil.ebc.com.br" },
  { orgao: "Agência Brasil · Educação", url: "https://agenciabrasil.ebc.com.br/rss/educacao/feed.xml", host: "agenciabrasil.ebc.com.br" },
];
const cache = criarCacheFontes(15 * 60_000, 86400_000, 12);
const texto = (v: unknown) => typeof v === "string" ? v.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim() : "";
type ItemRss = { title?: unknown; description?: unknown; link?: unknown; pubDate?: unknown; "content:encoded"?: unknown };
async function lerFeed(f: typeof feeds[number]) {
  return cache(f.url, async () => {
    const r = await fetch(f.url, { signal: AbortSignal.timeout(10000), headers: { accept: "application/rss+xml, application/xml, text/xml" } });
    if (!r.ok) throw new Error("Notícias indisponíveis");
    const xml = await r.text();
    if (xml.length > 3_000_000 || /<!ENTITY/i.test(xml)) throw new Error("Feed inválido");
    const parsed = new XMLParser({ ignoreAttributes: true, processEntities: false }).parse(xml) as { rss?: { channel?: { item?: ItemRss | ItemRss[] } } };
    const raw = parsed.rss?.channel?.item;
    const itens = (Array.isArray(raw) ? raw : raw ? [raw] : []).slice(0, 150);
    const noticias: Noticia[] = [];
    for (const i of itens) {
      const url = texto(i.link), titulo = texto(i.title), timestamp = Date.parse(texto(i.pubDate));
      try {
        const u = new URL(url);
        if (u.protocol !== "https:" || u.hostname !== f.host || !titulo || !Number.isFinite(timestamp)) continue;
      } catch { continue; }
      noticias.push({ titulo, resumo: `${texto(i.description)} ${texto(i["content:encoded"])}`.slice(0, 30000), url, data: new Date(timestamp).toISOString(), veiculo: f.orgao });
    }
    return { noticias, fontes: [{ orgao: f.orgao, url: f.url, coletadoEm: new Date().toISOString() }] as Fonte[] };
  });
}
export async function buscarNoticias(contexto: ContextoNoticias) {
  const resultados = await Promise.allSettled(feeds.map(lerFeed));
  const noticias: Noticia[] = [], fontes: Fonte[] = [];
  let falhas = 0;
  for (const r of resultados) {
    if (r.status === "fulfilled") { noticias.push(...r.value.noticias); fontes.push(...r.value.fontes); }
    else falhas++;
  }
  return { noticias: noticiasContextuais(noticias, contexto), fontes, falhas };
}
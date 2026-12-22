import { createServerFn } from "@tanstack/react-start";
import { estadoEmendas } from "./filtros-emendas";
import type { Fonte } from "./fontes.functions";

export type FiltroEmendas = { ano: number; uf: string; municipio: string; autor: string; area: string };
type Grupo = { nome: string; empenhado: number; pago: number; qtd: number };
const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().trim().replace(/[\\%_]/g, "");
function validarAno(valor: unknown) {
  const n = Math.floor(Number(valor) || 0);
  if (n === -1 || n === 0) return n;
  return n >= 2000 && n <= 2100 ? n : 0;
}

export const buscarEmendas = createServerFn({ method: "GET" })
  .inputValidator((d: Partial<FiltroEmendas>) => ({
    ano: validarAno(d.ano),
    uf: estadoEmendas(String(d.uf ?? "").slice(0, 40)),
    municipio: String(d.municipio ?? "").slice(0, 80),
    autor: String(d.autor ?? "").slice(0, 80),
    area: String(d.area ?? "").trim().slice(0, 80),
  }))
  .handler(async ({ data }) => {
    const { bancoPublico } = await import("./dados.server");
    const { URL_EMENDAS } = await import("./emendas.server");
    const db = await bancoPublico();
    const [{ data: r, error }, { data: coleta }] = await Promise.all([
      db.rpc("resumo_emendas_area", { p_ano: data.ano, p_uf: data.uf, p_municipio: norm(data.municipio), p_autor: norm(data.autor), p_area: data.area }),
      db.from("coletas").select("concluido_em").eq("fonte", "emendas").eq("status", "sucesso").order("concluido_em", { ascending: false }).limit(1).maybeSingle(),
    ]);
    if (error) { console.error("Falha ao ler emendas", error); throw new Error("Não foi possível ler as emendas guardadas."); }
    const res = r as { ano: number; anos: number[]; ufs: string[]; qtd: number; empenhado: number; pago: number; anos_cidade?: { ano: number; empenhado: number }[]; grupos: Record<string, Grupo[]> };
    const g = (k: string) => (res.grupos?.[k] ?? []).map((x) => ({ ...x, empenhado: Number(x.empenhado), pago: Number(x.pago), qtd: Number(x.qtd) }));
    // Áreas e anos da cidade já vêm somados do banco, com os mesmos filtros, numa única consulta.
    const areas = g("areas");
    // Anos em que a cidade recebeu algo (para orientar quando o ano escolhido vem zerado).
    const anosCidade = data.municipio.trim() && Number(res.qtd) === 0
      ? (res.anos_cidade ?? []).map((a) => ({ ano: Number(a.ano), empenhado: Number(a.empenhado) }))
      : [];
    const fontes: Fonte[] = [{ orgao: "Portal da Transparência (CGU) · emendas parlamentares", url: URL_EMENDAS, coletadoEm: coleta?.concluido_em ?? new Date().toISOString() }];
    return {
      ano: res.ano, anos: res.anos ?? [], ufs: res.ufs ?? [], fontes, qtd: Number(res.qtd),
      empenhado: Number(res.empenhado), pago: Number(res.pago),
      autores: g("autores"), municipios: g("municipios"), areas, tipos: g("tipos"), anosCidade,
    };
  });

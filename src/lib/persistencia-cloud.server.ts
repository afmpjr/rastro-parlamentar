import type { PersistenciaCivica, GrupoEmendas } from "./persistencia";
import type { Dossie, RankingFornecedores } from "./dossie";
import { bancoPublico } from "./dados.server";

const normalizar = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().trim().replace(/[\\%_]/g, "");

/** Adaptador ativo. Outros motores implementam os mesmos contratos, não uma cópia do SDK. */
export async function criarPersistenciaCloud(): Promise<PersistenciaCivica> {
  const db = await bancoPublico();
  return {
    emendas: {
      async resumir(f) {
        const { URL_EMENDAS } = await import("./emendas.server");
        const [r, coleta] = await Promise.all([
          db.rpc("resumo_emendas_area", { p_ano: f.ano, p_uf: f.uf, p_municipio: normalizar(f.municipio), p_autor: normalizar(f.autor), p_area: f.area }).abortSignal(AbortSignal.timeout(20000)),
          db.from("coletas").select("concluido_em").eq("fonte", "emendas").eq("status", "sucesso").order("concluido_em", { ascending: false }).limit(1).maybeSingle(),
        ]);
        if (r.error || !r.data || coleta.error || !coleta.data?.concluido_em) throw new Error("Não foi possível ler as emendas guardadas.");
        const res = r.data as unknown as { ano: number; anos: number[]; ufs: string[]; qtd: number; empenhado: number; pago: number; anos_cidade?: { ano: number; empenhado: number }[]; grupos: Record<string, GrupoEmendas[]> };
        const g = (k: string) => (res.grupos?.[k] ?? []).map((x) => ({ ...x, empenhado: Number(x.empenhado), pago: Number(x.pago), qtd: Number(x.qtd) }));
        return {
          ano: res.ano, anos: res.anos ?? [], ufs: res.ufs ?? [], qtd: Number(res.qtd), empenhado: Number(res.empenhado), pago: Number(res.pago),
          autores: g("autores"), municipios: g("municipios"), areas: g("areas"), tipos: g("tipos"),
          anosCidade: f.municipio.trim() && Number(res.qtd) === 0 ? (res.anos_cidade ?? []).map((a) => ({ ano: Number(a.ano), empenhado: Number(a.empenhado) })) : [],
          fontes: [{ orgao: "Portal da Transparência (CGU) · emendas parlamentares", url: URL_EMENDAS, coletadoEm: coleta.data.concluido_em }],
        };
      },
    },
    fornecedores: {
      async dossie(f) {
        const r = await db.rpc("dossie_fornecedor", { p_documento: f.documento, p_ano: f.ano, p_casa: f.casa, p_pagina: f.pagina, p_ordem: f.ordem }).abortSignal(AbortSignal.timeout(20000));
        if (r.error || !r.data) throw new Error("Não foi possível consultar o fornecedor");
        return r.data as unknown as Dossie;
      },
      async ranking(f) {
        const r = await db.rpc("ranking_fornecedores", { p_ano: f.ano, p_casa: f.casa }).abortSignal(AbortSignal.timeout(20000));
        if (r.error || !r.data) throw new Error("Não foi possível consultar o ranking de fornecedores");
        return r.data as unknown as RankingFornecedores;
      },
    },
  };
}
import { estadoEmendas } from "./filtros-emendas";
import type { Fonte } from "./fontes.functions";
import type { Dossie, FiltroDossie, FiltroRankingFornecedores, RankingFornecedores } from "./dossie";

export type FiltroEmendas = { ano: number; uf: string; municipio: string; autor: string; area: string };
export type GrupoEmendas = { nome: string; empenhado: number; pago: number; qtd: number };
export type ResumoEmendas = {
  ano: number; anos: number[]; ufs: string[]; fontes: Fonte[]; qtd: number; empenhado: number; pago: number;
  autores: GrupoEmendas[]; municipios: GrupoEmendas[]; areas: GrupoEmendas[]; tipos: GrupoEmendas[];
  anosCidade: { ano: number; empenhado: number }[];
};
export interface RepositorioEmendas {
  resumir(filtro: FiltroEmendas): Promise<ResumoEmendas>;
}
export interface RepositorioFornecedores {
  dossie(filtro: FiltroDossie & { documento: string }): Promise<Dossie>;
  ranking(filtro: FiltroRankingFornecedores): Promise<RankingFornecedores>;
}
/** Contratos de domínio: nenhum SDK, query builder, tabela ou dialeto é exposto. */
export type PersistenciaCivica = { emendas: RepositorioEmendas; fornecedores: RepositorioFornecedores };

export function validarFiltroEmendas(d: Partial<FiltroEmendas>): FiltroEmendas {
  const n = Math.floor(Number(d.ano) || 0);
  return {
    ano: n === -1 || n === 0 || (n >= 2000 && n <= 2100) ? n : 0,
    uf: estadoEmendas(String(d.uf ?? "").slice(0, 40)),
    municipio: String(d.municipio ?? "").slice(0, 80),
    autor: String(d.autor ?? "").slice(0, 80),
    area: String(d.area ?? "").trim().slice(0, 80),
  };
}

/** Injeção por instância/request, sem estado global ou escolha implícita de outro banco. */
export function criarConsultasCivicas(repositorios: PersistenciaCivica) {
  return {
    resumirEmendas: (f: FiltroEmendas) => repositorios.emendas.resumir(f),
    dossieFornecedor: (f: FiltroDossie & { documento: string }) => repositorios.fornecedores.dossie(f),
    rankingFornecedores: (f: FiltroRankingFornecedores) => repositorios.fornecedores.ranking(f),
  };
}
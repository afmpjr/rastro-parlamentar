import type { Fonte } from "./fontes.functions";

export const documentoFornecedor = (valor: string) => valor.replace(/\D/g, "");
/** Apenas CNPJ (14 dígitos) pode abrir dossiê público; CPFs de pessoas físicas são mascarados e não têm URL própria. */
export const documentoValido = (valor: string) => !valor.includes("*") && /^\d{14}$/.test(documentoFornecedor(valor));
export function formatarDocumento(valor: string) {
  const d = documentoFornecedor(valor);
  if (d.length === 14) return d.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5");
  if (d.length === 11) return `***.${d.slice(3, 6)}.${d.slice(6, 9)}-**`;
  return valor;
}
/** Exibe CNPJ formatado e mascara CPF de pessoa física no padrão oficial (***.456.789-**). */
export function exibirDocumento(valor: string) {
  const limpo = valor.trim();
  if (!limpo) return "documento não informado";
  if (limpo.includes("*")) return limpo;
  return formatarDocumento(limpo);
}
export const percentualLiquido = (valor: number, total: number) => total > 0 ? valor / total * 100 : null;
export const dinheiro = (valor: number) => valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export type FiltroDossie = { ano: number; casa: string; pagina: number; ordem: string };
export function filtroDossie(s: Record<string, unknown>): FiltroDossie {
  return { ano: Math.max(0, Math.min(2100, Math.floor(Number(s["ano"]) || 0))), casa: s["casa"] === "camara" || s["casa"] === "senado" ? s["casa"] : "", pagina: Math.max(1, Math.min(100000, Math.floor(Number(s["pagina"]) || 1))), ordem: s["ordem"] === "maior" ? "maior" : "recentes" };
}
export type FiltroRankingFornecedores = { ano: number; casa: string };
export function filtroRankingFornecedores(s: Record<string, unknown>): FiltroRankingFornecedores {
  const bruto = Math.floor(Number(s["ano"]) || 0);
  const ano = bruto >= 2000 && bruto <= 2100 ? bruto : 0;
  return { ano, casa: s["casa"] === "camara" || s["casa"] === "senado" ? s["casa"] : "" };
}
export type ItemRankingFornecedor = {
  documento: string; nome: string; total: number; estornos: number; notas: number; parlamentares: number; categoria: string;
};
export type RankingFornecedores = {
  itens: ItemRankingFornecedor[]; empresas: number; total_empresas: number; total_geral: number;
  anos: number[]; cobertura: { casa: string; ano: number }[]; fontes: Fonte[]; atualizado_em?: string | null;
};
export type Dossie = {
  documento: string; nome: string; total: number; estornos: number; quantidade: number; anos: number[];
  parlamentares: { casa: string; id: string; nome: string; partido: string; uf: string; total: number; notas: number }[];
  categorias: { nome: string; total: number; notas: number }[];
  evolucao: { ano: number; total: number }[];
  notas: { casa: string; parlamentar_id: string; ano: number; mes: number; data: string; categoria: string; fornecedor: string; valor: number; documento_url: string | null; linha_hash: string }[];
  fontes: Fonte[]; cobertura: { casa: string; ano: number }[];
};
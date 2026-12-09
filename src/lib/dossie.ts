import type { Fonte } from "./fontes.functions";

export const documentoFornecedor = (valor: string) => valor.replace(/\D/g, "");
export const documentoValido = (valor: string) => /^(\d{11}|\d{14})$/.test(documentoFornecedor(valor));
export function formatarDocumento(valor: string) {
  const d = documentoFornecedor(valor);
  if (d.length === 14) return d.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5");
  if (d.length === 11) return d.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, "$1.$2.$3-$4");
  return valor;
}
export const percentualLiquido = (valor: number, total: number) => total > 0 ? valor / total * 100 : null;
export const dinheiro = (valor: number) => valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export type FiltroDossie = { ano: number; casa: string; pagina: number; ordem: string };
export function filtroDossie(s: Record<string, unknown>): FiltroDossie {
  return { ano: Math.max(0, Math.min(2100, Math.floor(Number(s["ano"]) || 0))), casa: s["casa"] === "camara" || s["casa"] === "senado" ? s["casa"] : "", pagina: Math.max(1, Math.min(100000, Math.floor(Number(s["pagina"]) || 1))), ordem: s["ordem"] === "maior" ? "maior" : "recentes" };
}
export type Dossie = {
  documento: string; nome: string; total: number; estornos: number; quantidade: number; anos: number[];
  parlamentares: { casa: string; id: string; nome: string; partido: string; uf: string; total: number; notas: number }[];
  categorias: { nome: string; total: number; notas: number }[];
  evolucao: { ano: number; total: number }[];
  notas: { casa: string; parlamentar_id: string; ano: number; mes: number; data: string; categoria: string; fornecedor: string; valor: number; documento_url: string | null; linha_hash: string }[];
  fontes: Fonte[]; cobertura: { casa: string; ano: number }[];
};
// Regras puras para agrupar notas da cota parlamentar por fornecedor. Seguras para o navegador.
export type NotaFornecedor = { fornecedor: string; cnpjCpf: string; valor: number };
export type GrupoFornecedor = { chave: string; nome: string; cnpjCpf: string; total: number; notas: number; parte: number };

const digitos = (t: string) => t.replace(/\D/g, "");

/** Notas do mesmo CNPJ/CPF contam para o mesmo fornecedor, mesmo com o nome escrito de formas diferentes. Sem documento, vale o nome. */
export const chaveFornecedor = (n: { fornecedor: string; cnpjCpf: string }) => digitos(n.cnpjCpf) || `nome:${n.fornecedor.trim().toUpperCase()}`;

/** Soma por fornecedor, do maior para o menor; "parte" é a fatia (0 a 100) no total das notas recebidas. */
export function agruparFornecedores(notas: NotaFornecedor[]): GrupoFornecedor[] {
  const m = new Map<string, GrupoFornecedor>();
  let geral = 0;
  for (const n of notas) {
    const chave = chaveFornecedor(n);
    const g = m.get(chave) ?? { chave, nome: n.fornecedor.trim(), cnpjCpf: n.cnpjCpf, total: 0, notas: 0, parte: 0 };
    g.total += n.valor; g.notas++; geral += n.valor;
    m.set(chave, g);
  }
  return [...m.values()].map((g) => ({ ...g, parte: geral > 0 ? (g.total / geral) * 100 : 0 })).sort((a, b) => b.total - a.total || a.nome.localeCompare(b.nome));
}

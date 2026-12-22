// Regras puras para agrupar notas da cota parlamentar por fornecedor. Seguras para o navegador.
export type NotaFornecedor = { fornecedor: string; cnpjCpf: string; valor: number };
export type GrupoFornecedor = { chave: string; nome: string; cnpjCpf: string; total: number; notas: number; parte: number | null; estornos: number };

const digitos = (t: string) => t.replace(/\D/g, "");

/** Notas do mesmo CNPJ/CPF completo contam para o mesmo fornecedor. Documento mascarado ou incompleto agrupa pelo nome para evitar colisões. */
export function chaveFornecedor(n: { fornecedor: string; cnpjCpf: string }) {
  const bruto = n.cnpjCpf.trim();
  const d = digitos(bruto);
  if (!bruto.includes("*") && (d.length === 14 || d.length === 11)) return d;
  return `nome:${n.fornecedor.trim().toUpperCase()}`;
}

/** Soma por fornecedor, do maior para o menor; "parte" é a fatia (0 a 100) no total das notas recebidas. */
export function agruparFornecedores(notas: NotaFornecedor[]): GrupoFornecedor[] {
  const m = new Map<string, GrupoFornecedor>();
  let geral = 0;
  for (const n of notas) {
    const chave = chaveFornecedor(n);
    const g = m.get(chave) ?? { chave, nome: n.fornecedor.trim(), cnpjCpf: n.cnpjCpf, total: 0, notas: 0, parte: 0, estornos: 0 };
    g.total = Math.round((g.total + n.valor) * 100) / 100; g.notas++; geral = Math.round((geral + n.valor) * 100) / 100;
    if (n.valor < 0) g.estornos = Math.round((g.estornos - n.valor) * 100) / 100;
    m.set(chave, g);
  }
  return [...m.values()].map((g) => ({ ...g, parte: geral > 0 ? (g.total / geral) * 100 : null })).sort((a, b) => b.total - a.total || a.nome.localeCompare(b.nome));
}

import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { documentoFornecedor, documentoValido, exibirDocumento } from "@/lib/dossie";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  Building2, CalendarDays, CalendarRange, Car, Fuel, Hotel, Megaphone, Phone, Plane, Receipt, ShieldCheck, Utensils, BookOpen, Briefcase, Calendar, Tags, Search, ExternalLink,
} from "lucide-react";
import { Selo } from "@/components/Fontes";
import { FiltrosAtivos } from "@/components/FiltrosAtivos";
import { contemTermos } from "@/lib/filtros-votacao";
import { agruparFornecedores, chaveFornecedor } from "@/lib/fornecedores";
import { Button } from "@/components/ui/button";
import { Segmentos } from "@/components/Controles";

export type Desp = { data: string; ano: number; mes: number; tipo: string; fornecedor: string; cnpjCpf: string; valor: number; doc?: string | null };
const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const brlCurto = (v: number) => v.toLocaleString("pt-BR", { notation: "compact", style: "currency", currency: "BRL" });
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

export function iconeCategoria(t: string) {
  const s = t.toLowerCase();
  if (s.includes("combust")) return Fuel;
  if (s.includes("aéreo") || s.includes("aeronave") || s.includes("passage")) return Plane;
  if (s.includes("veículo") || s.includes("locomo") || s.includes("táxi") || s.includes("pedágio")) return Car;
  if (s.includes("divulga")) return Megaphone;
  if (s.includes("telefon") || s.includes("postais")) return Phone;
  if (s.includes("hosped")) return Hotel;
  if (s.includes("aliment")) return Utensils;
  if (s.includes("escritório") || s.includes("imóve")) return Building2;
  if (s.includes("segurança")) return ShieldCheck;
  if (s.includes("publica") || s.includes("assinatura") || s.includes("curso")) return BookOpen;
  if (s.includes("consultor") || s.includes("contrata")) return Briefcase;
  return Receipt;
}

type Escala = "dia" | "mes" | "ano";
const ESCALAS: { v: Escala; rotulo: string; Icone: typeof Calendar }[] = [
  { v: "dia", rotulo: "Dia", Icone: CalendarDays },
  { v: "mes", rotulo: "Mês", Icone: Calendar },
  { v: "ano", rotulo: "Ano", Icone: CalendarRange },
];

export function ExploradorDespesas({ despesas, titulo, embutido = false }: { despesas: Desp[]; titulo: string; embutido?: boolean }) {
  const anos = useMemo(() => [...new Set(despesas.map((d) => d.ano))].sort((a, b) => b - a), [despesas]);
  const [escala, setEscala] = useState<Escala>("mes");
  const [ano, setAno] = useState<number | "todos">(anos[0] ?? "todos");
  const [cat, setCat] = useState<string | null>(null);
  const [busca, setBusca] = useState("");
  const [forn, setForn] = useState<{ chave: string; nome: string } | null>(null);
  const [ordem, setOrdem] = useState<"recentes" | "maior">("recentes");
  const [n, setN] = useState(20);
  const soDigitos = busca.replace(/\D/g, "");

  const doAno = despesas.filter((d) => (escala === "ano" || ano === "todos" ? true : d.ano === ano)
    && (contemTermos([d.fornecedor, d.tipo, d.cnpjCpf], busca) || (soDigitos.length >= 4 && d.cnpjCpf.replace(/\D/g, "").includes(soDigitos))));
  const daCat = cat ? doAno.filter((d) => d.tipo === cat) : doAno;
  const filtradas = forn ? daCat.filter((d) => chaveFornecedor(d) === forn.chave) : daCat;
  const total = filtradas.reduce((s, d) => s + d.valor, 0);

  const serie = useMemo(() => {
    const m = new Map<string, number>();
    for (const d of filtradas) {
      const k = escala === "ano" ? String(d.ano) : escala === "mes" ? `${d.ano}-${String(d.mes).padStart(2, "0")}` : d.data.slice(0, 10);
      if (!k) continue;
      m.set(k, (m.get(k) ?? 0) + d.valor);
    }
    return [...m.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => ({
      k, v, rotulo: escala === "mes" ? `${MESES[Number(k.slice(5, 7)) - 1]}/${k.slice(2, 4)}` : escala === "dia" ? `${k.slice(8, 10)}/${k.slice(5, 7)}` : k,
    }));
  }, [filtradas, escala]);

  const porCat = useMemo(() => {
    const m = new Map<string, number>();
    for (const d of doAno) m.set(d.tipo, (m.get(d.tipo) ?? 0) + d.valor);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [doAno]);
  const totalAno = porCat.reduce((s, [, v]) => s + v, 0);

  const fornecedores = useMemo(() => agruparFornecedores(daCat), [daCat]);
  const notas = useMemo(() => [...filtradas].sort((a, b) => (ordem === "maior" ? b.valor - a.valor : 0) || b.data.localeCompare(a.data) || b.ano - a.ano || b.mes - a.mes), [filtradas, ordem]);

  const btn = (ativo: boolean) => `inline-flex h-auto items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm transition-colors ${ativo ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary"}`;

  return (
    <section className={embutido ? "min-w-0" : "mt-12"}>
      <h2 className={embutido ? "border-b pb-3 font-display text-2xl font-bold" : "border-b border-border pb-2 text-2xl font-bold"}>{titulo}</h2>
      {despesas.length === 0 ? <p className="mt-4 text-muted-foreground">A fonte oficial não retornou despesas no período consultado.</p> : (<>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="label-caps mr-1">Agrupar por</span>
          {ESCALAS.map(({ v, rotulo, Icone }) => (
            <Button variant="ghost" key={v} type="button" className={btn(escala === v)} onClick={() => setEscala(v)}><Icone className="h-4 w-4" aria-hidden />{rotulo}</Button>
          ))}
          {escala !== "ano" && (<>
            <span className="label-caps ml-4 mr-1">Ano</span>
            {anos.map((a) => <Button variant="ghost" key={a} type="button" className={btn(ano === a)} onClick={() => setAno(a)}>{a}</Button>)}
            <Button variant="ghost" type="button" className={btn(ano === "todos")} onClick={() => setAno("todos")}>Todos</Button>
          </>)}
        </div>
        <label className="relative mt-4 flex max-w-xl items-center">
          <Search className="pointer-events-none absolute left-3 h-4 w-4 text-muted-foreground" aria-hidden />
          <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar despesas por fornecedor, CNPJ ou tipo de gasto"
            placeholder="Buscar fornecedor, CNPJ/CPF ou tipo de gasto" className={`w-full border bg-card py-2 pl-9 pr-3 text-sm ${busca.trim() ? "border-primary ring-1 ring-primary" : "border-input"}`} />
        </label>
        <FiltrosAtivos aoLimpar={() => { setCat(null); setBusca(""); setForn(null); }} chips={[
          ...(busca.trim() ? [{ rotulo: `Busca: ${busca.trim()}`, aoRemover: () => setBusca("") }] : []),
          ...(cat ? [{ rotulo: `Categoria: ${cat}`, aoRemover: () => setCat(null) }] : []),
          ...(forn ? [{ rotulo: `Fornecedor: ${forn.nome}`, aoRemover: () => setForn(null) }] : []),
        ]} />
        {busca.trim() && doAno.length === 0 && <p className="mt-3 inline-flex items-center gap-2 text-sm text-muted-foreground"><Tags className="h-4 w-4" aria-hidden />Nenhuma nota com “{busca.trim()}” no período escolhido.</p>}
        <p className="label-caps mt-4">{filtradas.length} notas · total {brl(total)} <Selo tipo="calculo" explica="Somamos o valor líquido reembolsado (incluindo eventuais estornos) de cada nota do arquivo oficial que passa pelos filtros escolhidos nesta tela (ano, mês, categoria ou busca por fornecedor). A fonte publica as notas uma a uma, não o total." /></p>
        <div className="mt-2 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={serie} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
              <CartesianGrid vertical={false} stroke="var(--border)" />
              <XAxis dataKey="rotulo" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={{ stroke: "var(--foreground)" }} minTickGap={12} />
              <YAxis tickFormatter={brlCurto} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} width={70} />
              <Tooltip formatter={(v: number) => brl(v)} labelFormatter={(l) => String(l)} cursor={{ fill: "var(--secondary)" }}
                contentStyle={{ background: "var(--background)", border: "1px solid var(--foreground)", borderRadius: 0, fontSize: 12 }} />
              <Bar dataKey="v" name="Valor" fill="var(--primary)" />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-8 grid gap-8 md:grid-cols-2">
          <div>
            <p className="label-caps">Por categoria · clique para filtrar <Selo tipo="calculo" explica="Agrupamos as notas pelo tipo de despesa informado na fonte e somamos os valores de cada grupo. A barra e o percentual comparam cada categoria com a maior delas." /></p>
            <ul className="mt-3 space-y-1">{porCat.map(([t, v]) => {
              const Icone = iconeCategoria(t);
              return (
                <li key={t}>
                  <Button variant="ghost" type="button" onClick={() => setCat(cat === t ? null : t)} className={`h-auto w-full flex-col items-stretch whitespace-normal rounded-md p-1 text-left ${cat === t ? "bg-secondary" : "hover:bg-secondary"}`}>
                    <div className="flex items-start justify-between gap-3 text-sm">
                      <span className="inline-flex items-start gap-2"><Icone className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />{t}</span>
                      <span className="whitespace-nowrap font-medium">{brl(v)} <span className="text-muted-foreground">· {((v / (totalAno || 1)) * 100).toFixed(1)}%</span></span>
                    </div>
                    <div className="mt-1 h-2 bg-secondary"><div className="h-2 bg-primary" style={{ width: `${(v / (porCat[0]?.[1] ?? 1)) * 100}%` }} /></div>
                  </Button>
                </li>);
            })}</ul>
          </div>
          <div>
            <p className="label-caps">Quem mais recebeu · clique para ver as notas <Selo tipo="calculo" explica="Juntamos as notas pelo CNPJ ou CPF do fornecedor (pelo nome, quando a fonte não informa o documento) dentro do filtro atual e somamos os valores. O percentual é a fatia de cada fornecedor no total líquido, incluindo os estornos (valores negativos) que a fonte publicou. Se o total líquido não for positivo, não calculamos percentual. Mostramos os 10 maiores." /></p>
            <ol className="mt-3 space-y-1 text-sm">{fornecedores.slice(0, 10).map((f) => (
              <li key={f.chave}>
                <Button variant="ghost" type="button" aria-pressed={forn?.chave === f.chave} onClick={() => { setForn(forn?.chave === f.chave ? null : { chave: f.chave, nome: f.nome }); setN(20); }} className={`grid h-auto w-full whitespace-normal rounded-md grid-cols-[minmax(0,1fr)_auto] gap-x-3 border-b border-border p-1 text-left ${forn?.chave === f.chave ? "bg-secondary" : "hover:bg-secondary"}`}>
                  <span className="min-w-0"><span className="block break-words font-medium">{f.nome}</span><span className="block text-xs text-muted-foreground">{exibirDocumento(f.cnpjCpf)} · {f.notas} {f.notas === 1 ? "nota" : "notas"}{f.estornos > 0 && ` · estornos ${brl(f.estornos)}`}</span></span>
                  <span className="whitespace-nowrap text-right font-medium">{brl(f.total)}<span className="block text-xs font-normal text-muted-foreground">{f.parte == null ? "saldo não positivo" : `${f.parte.toFixed(1).replace(".", ",")}% do total líquido`}</span></span>
                </Button>
                {documentoValido(f.cnpjCpf) && <Link to="/fornecedor/$cnpj" params={{ cnpj: documentoFornecedor(f.cnpjCpf) }} search={{ ano: 0, casa: "", pagina: 1, ordem: "recentes" }} className="link-evidence inline-flex min-h-8 items-center gap-1 text-xs">Ver dossiê do fornecedor<ExternalLink className="h-3 w-3" aria-hidden /></Link>}
              </li>))}</ol>
            {fornecedores.length > 10 && <p className="mt-2 text-xs text-muted-foreground">{fornecedores.length} fornecedores no filtro atual; aparecem os 10 maiores.</p>}
            <p className="mt-2 text-xs text-muted-foreground">Fornecedor recorrente não indica irregularidade.</p>
          </div>
        </div>
        <div className="mt-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2">
            <h3 className="font-display text-xl font-bold">Notas uma a uma <span className="text-sm font-normal text-muted-foreground">({notas.length})</span></h3>
            <Segmentos rotulo="Ordenar notas" value={ordem} onChange={(v) => { setOrdem(v); setN(20); }} opcoes={[{ v: "recentes", l: "Mais recentes" }, { v: "maior", l: "Maior valor" }]} />
          </div>
          <ul className="divide-y divide-border">
            {notas.slice(0, n).map((d, i) => (
              <li key={i} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 py-2 text-sm">
                <div className="min-w-0">
                  <p className="break-words font-medium">{d.fornecedor || "Fornecedor não informado"}</p>
                  {documentoValido(d.cnpjCpf) && <Link to="/fornecedor/$cnpj" params={{ cnpj: documentoFornecedor(d.cnpjCpf) }} search={{ ano: 0, casa: "", pagina: 1, ordem: "recentes" }} className="link-evidence inline-flex min-h-8 items-center text-xs">Ver dossiê do fornecedor</Link>}
                  <p className="text-xs text-muted-foreground">{d.data ? d.data.slice(0, 10).split("-").reverse().join("/") : `${MESES[d.mes - 1] ?? ""}/${d.ano}`}</p>
                  <p className="hidden break-words text-xs text-muted-foreground md:block">{d.tipo}{d.cnpjCpf && ` · ${exibirDocumento(d.cnpjCpf)}`}</p>
                  <details className="mt-1 text-xs md:hidden"><summary className="cursor-pointer font-medium text-primary">Detalhes da nota</summary><p className="mt-1 break-words text-muted-foreground">{d.tipo}{d.cnpjCpf && ` · ${exibirDocumento(d.cnpjCpf)}`}</p></details>
                </div>
                <div className="text-right">
                  <p className="whitespace-nowrap font-medium tabular-nums">{brl(d.valor)}</p>
                  {d.doc && <a className="link-evidence inline-flex items-center gap-1 text-xs" href={d.doc} target="_blank" rel="noreferrer">Ver nota<ExternalLink className="h-3 w-3" aria-hidden /></a>}
                </div>
              </li>
            ))}
            {notas.length === 0 && <li className="py-3 text-sm text-muted-foreground">Nenhuma nota com esses filtros.</li>}
          </ul>
          {notas.length > n && <Button variant="ghost" type="button" className="mt-2 h-auto rounded-md border border-border px-3 py-1 text-sm" onClick={() => setN(n + 20)}>Mostrar mais ({notas.length - n} restantes)</Button>}
        </div>
      </>)}
    </section>
  );
}

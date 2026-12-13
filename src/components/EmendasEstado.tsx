import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Banknote } from "lucide-react";
import { buscarEmendas } from "@/lib/emendas.functions";
import { execucaoEmendas } from "@/lib/execucao-emendas";
import { Selo } from "./Fontes";
import { Skeleton } from "./ui/skeleton";

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

/** Resumo das emendas com destino no estado; falha ou demora aqui não bloqueia o restante da página. */
export function EmendasEstado({ uf }: { uf: string }) {
  const filtro = { ano: 0, uf, municipio: "", autor: "" };
  const { data, isPending, isError } = useQuery({ queryKey: ["emendas", filtro], queryFn: () => buscarEmendas({ data: filtro }), staleTime: 3600_000, retry: false });
  const ex = data ? execucaoEmendas(data.empenhado, data.pago) : null;
  return <section aria-label="Emendas destinadas ao estado" className="mt-4 min-w-0 rounded-lg border border-border bg-card p-5 shadow-card">
    <h2 className="flex items-center gap-2 font-display text-lg font-bold"><Banknote className="h-5 w-5 shrink-0 text-primary" aria-hidden />Emendas com destino em {uf}{data && data.ano > 0 ? ` · ${data.ano}` : ""}</h2>
    {isPending && <div role="status" aria-label="Consultando as emendas do estado" className="mt-4 space-y-3"><div className="grid grid-cols-2 gap-3"><Skeleton className="h-14" /><Skeleton className="h-14" /></div><Skeleton className="h-3 w-full" /></div>}
    {isError && <p className="mt-3 text-sm text-muted-foreground">Não foi possível resumir as emendas agora. A página de emendas traz os valores completos.</p>}
    {data && ex && (data.qtd === 0 ? <p className="mt-3 text-sm text-muted-foreground">Nenhuma emenda registrada para este recorte na base consultada. Isso não comprova ausência de repasses.</p> : <>
      <dl className="mt-4 grid grid-cols-2 gap-3">
        <div className="min-w-0 rounded-lg bg-secondary p-3"><dt className="text-xs text-muted-foreground">Empenhado (reservado)</dt><dd className="mt-1 break-words text-xl font-bold">{brl(data.empenhado)}</dd></div>
        <div className="min-w-0 rounded-lg bg-secondary p-3"><dt className="text-xs text-muted-foreground">Pago (saiu do caixa)</dt><dd className="mt-1 break-words text-xl font-bold">{brl(data.pago)}</dd></div>
      </dl>
      {ex.percentual !== null && <div className="mt-3">
        <div role="img" aria-label={`${ex.percentual.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}% do valor empenhado já foi pago`} className="h-2.5 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-primary" style={{ width: `${ex.barra}%` }} /></div>
        <p className="mt-2 flex flex-wrap items-center gap-2 text-sm"><span><strong>{ex.percentual.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%</strong> do empenhado já foi pago · {data.qtd.toLocaleString("pt-BR")} emenda(s)</span><Selo tipo="calculo" explica="Dividimos o total pago pelo total empenhado das emendas publicadas pelo Portal da Transparência para este estado e ano. Pagamento não comprova obra ou serviço concluído." /></p>
      </div>}
    </>)}
    <div className="mt-4"><Link to="/emendas" search={filtro} className="inline-flex min-h-10 items-center gap-1 border border-primary px-4 py-2 text-sm font-semibold text-primary hover:bg-accent">Ver emendas para {uf}<ArrowRight className="h-4 w-4 shrink-0" aria-hidden /></Link></div>
    <p className="mt-2 text-xs text-muted-foreground">As emendas são de deputados e senadores, não do governador. Fonte: Portal da Transparência (CGU).</p>
  </section>;
}

import { Suspense, type ReactNode } from "react";
import { queryOptions, useSuspenseQuery, useQueryErrorResetBoundary } from "@tanstack/react-query";
import { ErrorBoundary } from "react-error-boundary";
import { ExternalLink, Newspaper } from "lucide-react";
import { noticiasDoContexto } from "@/lib/noticias.functions";
import { buscaImprensa, type ContextoNoticias } from "@/lib/noticias";
import { ErroCarregamento } from "./ErroCarregamento";

function Noticias({ contexto }: { contexto: ContextoNoticias }) {
  const { data, refetch } = useSuspenseQuery(queryOptions({ queryKey: ["noticias", contexto], queryFn: () => noticiasDoContexto({ data: contexto }), staleTime: 15 * 60_000, retry: false }));
  return <>
    {data.falhas > 0 && <ErroCarregamento titulo="Algumas fontes de notícias não responderam" erro={null} aoTentar={() => void refetch()} />}
    {data.noticias.length === 0 && <p className="mt-3 text-sm text-muted-foreground">Nenhuma menção a {contexto.nome} nos feeds recentes consultados. Isso não significa ausência de notícias.</p>}
    <ul className="mt-3 divide-y divide-border">{data.noticias.map((n) => <li key={n.url} className="py-4">
      <p className="text-xs text-muted-foreground">{n.veiculo} · <time dateTime={n.data}>{new Date(n.data).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}</time></p>
      <a href={n.url} target="_blank" rel="noreferrer" className="mt-1 block break-words text-sm font-semibold leading-snug hover:text-primary hover:underline">{n.titulo}<ExternalLink className="ml-1 inline h-3 w-3" aria-hidden /></a>
    </li>)}</ul>
    <p className="mt-3 text-xs text-muted-foreground">Menções pelo nome, em ordem de publicação; não é uma seleção de importância. Cobertura limitada aos feeds recentes das agências oficiais.</p>
    <ul className="mt-2 space-y-1 text-xs text-muted-foreground">{data.fontes.map((f) => <li key={f.url}><a className="underline" href={f.url} target="_blank" rel="noreferrer">{f.orgao}</a> · consulta {new Date(f.coletadoEm).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}{f.cacheAntigo && " · última consulta disponível; atualização não respondeu"}</li>)}</ul>
  </>;
}
export function ColunaNoticias({ contexto }: { contexto: ContextoNoticias }) {
  const { reset } = useQueryErrorResetBoundary();
  return <aside aria-label={`Notícias sobre ${contexto.nome}`} className="min-w-0 self-start border-t-2 border-foreground pt-4 xl:border-l xl:border-t-0 xl:pl-5">
    <h2 className="flex items-center gap-2 font-display text-xl font-bold"><Newspaper className="h-5 w-5 text-primary" aria-hidden />Notícias recentes</h2>
    <p className="mt-1 break-words text-sm text-muted-foreground">{contexto.nome}{contexto.tipo === "cidade" && contexto.uf ? ` · ${contexto.uf}` : ""}</p>
    <ErrorBoundary onReset={reset} resetKeys={[contexto.nome, contexto.uf, contexto.tipo]} fallbackRender={({ error, resetErrorBoundary }) => <ErroCarregamento titulo="Não foi possível consultar as notícias agora" erro={error} aoTentar={resetErrorBoundary} />}>
      <Suspense fallback={<p role="status" className="mt-4 text-sm text-muted-foreground">Consultando notícias oficiais…</p>}><Noticias contexto={contexto} /></Suspense>
    </ErrorBoundary>
    <a className="link-evidence mt-5 inline-flex items-center gap-1 text-sm" href={buscaImprensa(contexto)} target="_blank" rel="noreferrer">Ver cobertura na imprensa<ExternalLink className="h-3 w-3" aria-hidden /></a>
    <p className="mt-1 text-xs text-muted-foreground">Busca externa no Google Notícias; conteúdo de terceiros.</p>
  </aside>;
}
export function ComNoticias({ contexto, children }: { contexto: ContextoNoticias; children: ReactNode }) {
  return <div className="grid min-w-0 gap-8 xl:grid-cols-[minmax(0,1fr)_18rem]"><div className="min-w-0">{children}</div><ColunaNoticias contexto={contexto} /></div>;
}
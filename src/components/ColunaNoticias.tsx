import { Suspense, type ReactNode } from "react";
import { queryOptions, useQuery, useSuspenseQuery, useQueryErrorResetBoundary } from "@tanstack/react-query";
import { ErrorBoundary } from "react-error-boundary";
import { ArrowDown, ExternalLink, MapPin, Newspaper, UserRound } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./ui/tooltip";
import { noticiasDoContexto } from "@/lib/noticias.functions";
import { buscaImprensa, estadoDoContexto, type ContextoNoticias } from "@/lib/noticias";
import { ErroCarregamento } from "./ErroCarregamento";
import { Skeleton } from "./ui/skeleton";

const consulta = (contexto: ContextoNoticias) => queryOptions({ queryKey: ["noticias", contexto], queryFn: () => noticiasDoContexto({ data: contexto }), staleTime: 15 * 60_000, retry: false });

function Noticias({ contexto }: { contexto: ContextoNoticias }) {
  const { data, refetch } = useSuspenseQuery(consulta(contexto));
  const estado = estadoDoContexto(contexto);
  const alemDoNome = contexto.tipo === "politico" && estado;
  return <>
    {data.falhas > 0 && <ErroCarregamento titulo="Algumas fontes de notícias não responderam" erro={null} aoTentar={() => void refetch()} />}
    {data.noticias.length === 0 && <div className="mt-3 border border-border bg-secondary p-3 text-sm">
      <p className="font-semibold">Nenhuma publicação recente das agências oficiais cita {contexto.nome}{alemDoNome ? ` nem ${estado}` : ""}.</p>
      <p className="mt-1 text-muted-foreground">Isso não significa ausência de notícias: essas agências cobrem principalmente Brasília. Veja a cobertura da imprensa no botão abaixo.</p>
    </div>}
    <TooltipProvider delayDuration={200}><ul className="mt-3 divide-y divide-border">{data.noticias.map((n) => <li key={n.url} className="py-4">
      <p className="text-xs text-muted-foreground">
        <Tooltip>
          <TooltipTrigger asChild>
            <span role="img" tabIndex={0} aria-label={n.motivo === "estado" ? `Menciona a localidade: ${estado ?? contexto.nome}` : `Menciona a pessoa: ${contexto.nome}`} className={`mr-2 inline-flex h-6 w-6 shrink-0 items-center justify-center align-middle outline-none focus-visible:ring-2 focus-visible:ring-ring ${n.motivo === "estado" ? "text-foreground" : "text-primary"}`}>
              {n.motivo === "estado" ? <MapPin className="h-4 w-4" aria-hidden /> : <UserRound className="h-4 w-4" aria-hidden />}
            </span>
          </TooltipTrigger>
          <TooltipContent>{n.motivo === "estado" ? `Menciona ${estado ?? contexto.nome}, não necessariamente a pessoa.` : `Menciona ${contexto.nome}.`}</TooltipContent>
        </Tooltip>
        {n.veiculo} · <time dateTime={n.data}>{new Date(n.data).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}</time>
      </p>
      <a href={n.url} target="_blank" rel="noreferrer" className="mt-1 block break-words text-sm font-semibold leading-snug hover:text-primary hover:underline">{n.titulo}<ExternalLink className="ml-1 inline h-3 w-3" aria-hidden /></a>
    </li>)}</ul></TooltipProvider>
    <p className="mt-3 text-xs text-muted-foreground">
      {alemDoNome
        ? `Primeiro as publicações que citam ${contexto.nome}; depois as que citam apenas ${estado}, que tratam do estado e não necessariamente de atos desta pessoa. `
        : "Publicações que citam o nome consultado. "}
      Em ordem de publicação; não é uma seleção de importância. Cobertura limitada às publicações recentes das agências oficiais.
    </p>
    <details className="mt-2 text-xs text-muted-foreground"><summary className="flex min-h-8 cursor-pointer items-center underline">Agências consultadas ({data.fontes.length}) e horário</summary><ul className="mt-1 space-y-1">{data.fontes.map((f) => <li key={f.url}><a className="underline" href={f.url} target="_blank" rel="noreferrer">{f.orgao}</a> · consulta {new Date(f.coletadoEm).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}{f.cacheAntigo && " · última consulta disponível; atualização não respondeu"}</li>)}</ul></details>
  </>;
}
/** Em telas estreitas a coluna fica no fim da página; este atalho avisa que ela existe e leva até lá. */
function AtalhoNoticias({ contexto }: { contexto: ContextoNoticias }) {
  const { data } = useQuery(consulta(contexto));
  const total = data?.noticias.length;
  return <a href="#noticias" onClick={(e) => { e.preventDefault(); document.getElementById("noticias")?.scrollIntoView(); }} className="mb-4 flex min-h-10 items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm shadow-card lg:hidden">
    <Newspaper className="h-4 w-4 shrink-0 text-primary" aria-hidden />
    <span className="min-w-0 flex-1">{total === undefined ? "Notícias recentes das agências oficiais" : total === 0 ? "Sem publicações oficiais recentes · veja como buscar na imprensa" : `${total} ${total === 1 ? "notícia recente" : "notícias recentes"} das agências oficiais`}</span>
    <ArrowDown className="h-4 w-4 shrink-0" aria-hidden />
  </a>;
}
export function ColunaNoticias({ contexto }: { contexto: ContextoNoticias }) {
  const { reset } = useQueryErrorResetBoundary();
  return <aside id="noticias" aria-label={`Notícias sobre ${contexto.nome}`} className="min-w-0 scroll-mt-24 self-start rounded-lg border border-border bg-card p-4 shadow-card">
    <h2 className="flex items-center gap-2 font-display text-xl font-bold"><Newspaper className="h-5 w-5 text-primary" aria-hidden />Notícias recentes</h2>
    <p className="mt-1 break-words text-sm text-muted-foreground">{contexto.nome}{contexto.tipo !== "estado" && contexto.uf ? ` · ${contexto.uf}` : ""}</p>
    <ErrorBoundary onReset={reset} resetKeys={[contexto.nome, contexto.uf, contexto.tipo]} fallbackRender={({ error, resetErrorBoundary }) => <ErroCarregamento titulo="Não foi possível consultar as notícias agora" erro={error} aoTentar={resetErrorBoundary} />}>
      <Suspense fallback={<div role="status" aria-label="Consultando notícias oficiais" className="mt-4 space-y-4">{[0, 1, 2].map((i) => <div key={i} className="space-y-2"><Skeleton className="h-3 w-1/2" /><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-4/5" /></div>)}</div>}><Noticias contexto={contexto} /></Suspense>
    </ErrorBoundary>
    <a className="mt-5 inline-flex min-h-10 items-center gap-1 border border-primary px-3 py-2 text-sm font-semibold text-primary hover:bg-secondary" href={buscaImprensa(contexto)} target="_blank" rel="noreferrer">Ver cobertura na imprensa<ExternalLink className="h-3 w-3" aria-hidden /></a>
    <p className="mt-1 text-xs text-muted-foreground">Busca externa no Google Notícias; conteúdo de terceiros.</p>
  </aside>;
}
export function ComNoticias({ contexto, children }: { contexto: ContextoNoticias; children: ReactNode }) {
  return <div className="min-w-0"><AtalhoNoticias contexto={contexto} /><div className="grid min-w-0 gap-8 lg:grid-cols-[minmax(0,1fr)_17rem]"><div className="min-w-0">{children}</div><ColunaNoticias contexto={contexto} /></div></div>;
}

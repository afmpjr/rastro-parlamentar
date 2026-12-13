import { Suspense } from "react";
import { Link } from "@tanstack/react-router";
import { queryOptions, useQueryErrorResetBoundary, useSuspenseQuery } from "@tanstack/react-query";
import { ErrorBoundary } from "react-error-boundary";
import { ArrowRight, Landmark } from "lucide-react";
import { governadorDaUf } from "@/lib/governadores.functions";
import { ErroCarregamento } from "./ErroCarregamento";
import { Fontes } from "./Fontes";
import { PartidoLink } from "./Rotulos";
import { Skeleton } from "./ui/skeleton";
import { nomeLegivel } from "@/lib/nomes";

export const governadorEstadoQuery = (uf: string) => queryOptions({ queryKey: ["governador", uf], queryFn: () => governadorDaUf({ data: { uf } }), staleTime: 3600_000 });
type DadosGovernador = Awaited<ReturnType<typeof governadorDaUf>> | null;

function Resumo({ uf, dados }: { uf: string; dados: DadosGovernador }) {
  const { data } = useSuspenseQuery({ ...governadorEstadoQuery(uf), ...(dados ? { initialData: dados } : {}) });
  const mandatos = [{ g: data.atual, selo: `Mandato ${data.anoMandato + 1}–${data.anoMandato + 4}`, titulo: `Eleito em ${data.anoMandato}` },
    { g: data.eleito, selo: `Eleito em ${data.anoEleitos}`, titulo: `Posse prevista em 1º de janeiro de ${data.anoEleitos + 1}` }];
  return <>
    <div className="mt-4 grid gap-3 sm:grid-cols-2">{mandatos.map(({ g, selo, titulo }) => g && <div key={g.ano} className="min-w-0 rounded-lg bg-secondary p-4">
      <p className="inline-flex rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-primary">{selo}</p>
      <p className="mt-2 break-words font-display text-xl font-bold leading-tight">{nomeLegivel(g.nomeUrna)}</p>
      <p className="mt-1 text-xs text-muted-foreground">{titulo}</p>
      <p className="mt-2 text-sm"><PartidoLink sigla={g.partido} /></p>
      <p className="mt-2 text-sm text-muted-foreground">Vice: {g.vice ? `${nomeLegivel(g.vice.nome)} (${g.vice.partido})` : "Não informado na fonte consultada"}</p>
    </div>)}</div>
    {!data.atual && !data.eleito && <p className="mt-3 text-sm text-muted-foreground">Nenhum registro de governador encontrado para este estado na base eleitoral consultada.</p>}
    <p className="mt-3 text-xs text-muted-foreground">Dados eleitorais do TSE; não confirmam mudanças no cargo ou de partido após a eleição.</p>
    <Fontes fontes={data.fontes} compacto />
  </>;
}

export function GovernadorEstado({ uf, dados }: { uf: string; dados: DadosGovernador }) {
  const { reset } = useQueryErrorResetBoundary();
  return <section aria-label="Governo estadual" className="mt-6 min-w-0 rounded-lg border border-border bg-card p-5 shadow-card">
    <h2 className="flex items-center gap-2 font-display text-lg font-bold"><Landmark className="h-5 w-5 shrink-0 text-primary" aria-hidden />Governo estadual</h2>
    <ErrorBoundary onReset={reset} resetKeys={[uf]} fallbackRender={({ error, resetErrorBoundary }) => <ErroCarregamento className="mt-3" titulo="Não foi possível consultar o governador agora" erro={error} aoTentar={resetErrorBoundary} />}>
      <Suspense fallback={<div role="status" aria-label="Consultando os dados do governador no TSE" className="mt-4 grid gap-3 sm:grid-cols-2">{[0, 1].map((i) => <div key={i} className="space-y-2 rounded-lg bg-secondary p-4"><Skeleton className="h-4 w-28" /><Skeleton className="h-6 w-3/4" /><Skeleton className="h-4 w-1/2" /><Skeleton className="h-4 w-2/3" /></div>)}</div>}><Resumo uf={uf} dados={dados} /></Suspense>
    </ErrorBoundary>
    <div className="mt-4 flex flex-wrap gap-3">
      <Link to="/governador/$uf" params={{ uf }} className="inline-flex min-h-10 items-center gap-1 bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90">Ver perfil e bens declarados<ArrowRight className="h-4 w-4 shrink-0" aria-hidden /></Link>
    </div>
  </section>;
}

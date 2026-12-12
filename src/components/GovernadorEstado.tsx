import { Suspense } from "react";
import { Link } from "@tanstack/react-router";
import { queryOptions, useQueryErrorResetBoundary, useSuspenseQuery } from "@tanstack/react-query";
import { ErrorBoundary } from "react-error-boundary";
import { ArrowRight, Landmark } from "lucide-react";
import { governadorDaUf } from "@/lib/governadores.functions";
import { ErroCarregamento } from "./ErroCarregamento";
import { Fontes } from "./Fontes";
import { PartidoLink } from "./Rotulos";

export const governadorEstadoQuery = (uf: string) => queryOptions({ queryKey: ["governador", uf], queryFn: () => governadorDaUf({ data: { uf } }), staleTime: 3600_000 });
type DadosGovernador = Awaited<ReturnType<typeof governadorDaUf>> | null;

function Resumo({ uf, dados }: { uf: string; dados: DadosGovernador }) {
  const { data } = useSuspenseQuery({ ...governadorEstadoQuery(uf), ...(dados ? { initialData: dados } : {}) });
  return <>
    {[{ g: data.atual, titulo: `Eleito em ${data.anoMandato} · mandato ${data.anoMandato + 1}–${data.anoMandato + 4}` },
      { g: data.eleito, titulo: `Eleito em ${data.anoEleitos} · posse prevista em 1º de janeiro de ${data.anoEleitos + 1}` }].map(({ g, titulo }) => g && <div key={g.ano} className="mt-3 border-l-2 border-primary pl-3">
      <p className="text-xs text-muted-foreground">{titulo}</p>
      <p className="mt-1 break-words font-display text-2xl font-bold">{g.nomeUrna}</p>
      <p className="mt-1 text-sm"><PartidoLink sigla={g.partido} /></p>
      <p className="mt-2 text-sm text-muted-foreground">Vice: {g.vice ? `${g.vice.nome} (${g.vice.partido})` : "Não informado na fonte consultada"}</p>
    </div>)}
    {!data.atual && !data.eleito && <p className="mt-3 text-sm text-muted-foreground">Nenhum registro de governador encontrado para este estado na base eleitoral consultada.</p>}
    <p className="mt-3 text-xs text-muted-foreground">Dados eleitorais do TSE; não confirmam mudanças no cargo ou de partido após a eleição.</p>
    <Fontes fontes={data.fontes} />
  </>;
}

export function GovernadorEstado({ uf, dados }: { uf: string; dados: DadosGovernador }) {
  const { reset } = useQueryErrorResetBoundary();
  return <section aria-label="Governo estadual" className="mt-6 min-w-0 border border-border bg-card p-4">
    <h2 className="flex items-center gap-2 font-display text-xl font-bold"><Landmark className="h-5 w-5 shrink-0 text-primary" aria-hidden />Governo estadual</h2>
    <ErrorBoundary onReset={reset} resetKeys={[uf]} fallbackRender={({ error, resetErrorBoundary }) => <ErroCarregamento className="mt-3" titulo="Não foi possível consultar o governador agora" erro={error} aoTentar={resetErrorBoundary} />}>
      <Suspense fallback={<p role="status" className="mt-3 text-sm text-muted-foreground">Consultando os dados do governador no TSE…</p>}><Resumo uf={uf} dados={dados} /></Suspense>
    </ErrorBoundary>
    <div className="mt-4 flex flex-wrap gap-3">
      <Link to="/governador/$uf" params={{ uf }} className="inline-flex min-h-10 items-center gap-1 bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground">Ver perfil e bens declarados<ArrowRight className="h-4 w-4 shrink-0" aria-hidden /></Link>
      <Link to="/emendas" search={{ ano: 0, uf, municipio: "", autor: "" }} className="inline-flex min-h-10 items-center gap-1 border border-primary px-3 py-2 text-sm font-semibold text-primary">Ver emendas para {uf}<ArrowRight className="h-4 w-4 shrink-0" aria-hidden /></Link>
    </div>
    <p className="mt-2 text-xs text-muted-foreground">As emendas são de deputados e senadores, não do governador.</p>
  </section>;
}
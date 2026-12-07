import { Link } from "@tanstack/react-router";

/** Marca tipográfica neutra da sigla; não representa o logotipo oficial do partido. */
export function LogoPartido({ sigla, className = "h-5 w-5" }: { sigla: string; className?: string }) {
  return <span aria-hidden className={`${className} inline-flex shrink-0 items-center justify-center border border-border bg-secondary text-xs font-bold leading-none text-muted-foreground no-underline`}>{sigla.trim().charAt(0).toUpperCase()}</span>;
}

export function PartidoLink({ sigla, className = "" }: { sigla: string; className?: string }) {
  if (!sigla || sigla === "—") return <span>{sigla}</span>;
  return <Link to="/partido/$sigla" params={{ sigla }} className={`inline-flex items-center gap-1.5 underline decoration-dotted underline-offset-2 hover:text-primary ${className}`}><LogoPartido sigla={sigla} />{sigla}</Link>;
}

export function UfLink({ uf, className = "" }: { uf: string; className?: string }) {
  if (!uf || uf === "—") return <span>{uf}</span>;
  return <Link to="/estado/$uf" params={{ uf }} className={`underline decoration-dotted underline-offset-2 hover:text-primary ${className}`}>{uf}</Link>;
}

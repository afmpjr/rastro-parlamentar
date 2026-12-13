import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, ExternalLink, Info, ShieldCheck } from "lucide-react";
import type { Fonte } from "@/lib/fontes.functions";
import { ehArquivo, paginaDe } from "@/lib/paginas";

/** Fontes e horários de coleta, recolhidos numa gaveta; `compacto` é para uso dentro de um cartão. */
export function Fontes({ fontes, compacto = false }: { fontes: Fonte[]; compacto?: boolean }) {
  return (
    <aside className={compacto ? "mt-3" : "mt-10"}>
      {fontes.some((f) => f.cacheAntigo) && <p role="status" className="mb-3 border-l-4 border-primary pl-3 text-sm text-muted-foreground">A fonte oficial não respondeu à atualização. Mostramos a última consulta disponível; confira abaixo a data da coleta antes de usar os números.</p>}
      <details className={`group rounded-lg border border-border ${compacto ? "bg-background" : "bg-card shadow-card"}`}>
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-4 py-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
          <ShieldCheck className="h-4 w-4 shrink-0 text-official" aria-hidden />
          <span className="min-w-0 flex-1">Fontes oficiais e horários de coleta ({fontes.length})</span>
          <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
        </summary>
        <ul className="space-y-2 border-t border-border px-4 py-3 text-sm">
          {fontes.map((f) => (
            <li key={f.url} className="flex flex-wrap gap-x-2">
              <span className="font-medium">{f.orgao}</span>
              {paginaDe(f.url) ? <>
                <a className="link-evidence inline-flex items-center gap-1" href={paginaDe(f.url)!} target="_blank" rel="noreferrer">Ver na página oficial<ExternalLink className="h-3 w-3" aria-hidden /></a>
                <a className="text-muted-foreground underline" href={f.url} target="_blank" rel="noreferrer">baixar arquivo original</a>
              </> : ehArquivo(f.url)
                ? <a className="link-evidence" href={f.url} target="_blank" rel="noreferrer">Baixar arquivo original (para especialistas)</a>
                : <a className="link-evidence break-all" href={f.url} target="_blank" rel="noreferrer">{f.url}</a>}
              <span className="text-muted-foreground">coletado {new Date(f.coletadoEm).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}</span>
            </li>
          ))}
        </ul>
      </details>
    </aside>
  );
}

const EXPLICA_PADRAO = "Soma, contagem ou percentual feito por nós a partir dos dados oficiais. A fonte publica os itens um a um; o número mostrado aqui é calculado pelo site.";

/** Selo de procedência. "Dado oficial" abre a fonte; "Cálculo da plataforma" explica como o número foi obtido. */
export function Selo({ tipo, url, explica }: { tipo: "oficial" | "calculo"; url?: string | undefined; explica?: string | undefined }) {
  if (tipo === "oficial") {
    if (url) url = paginaDe(url) ?? url;
    return url
      ? <a href={url} target="_blank" rel="noreferrer" className="selo-oficial inline-flex items-center gap-1 hover:underline">Dado oficial<ExternalLink className="h-3 w-3" aria-hidden /><span className="sr-only"> (abre em nova aba)</span></a>
      : <span className="selo-oficial">Dado oficial</span>;
  }
  return <SeloCalculo explica={explica ?? EXPLICA_PADRAO} />;
}

/** Selo clicável: abre uma etiqueta explicando o cálculo (hover, teclado ou clique). */
function SeloCalculo({ explica }: { explica: string }) {
  const id = useId();
  const gatilho = useRef<HTMLButtonElement>(null);
  const [aberta, setAberta] = useState(false);
  const [fixa, setFixa] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number; cima: boolean } | null>(null);

  const mostrar = () => {
    const r = gatilho.current?.getBoundingClientRect();
    if (!r) return;
    const LARG = 288;
    const cima = r.bottom + 130 > window.innerHeight;
    setPos({
      x: Math.min(Math.max(8, r.left), Math.max(8, window.innerWidth - LARG - 8)),
      y: cima ? r.top - 6 : r.bottom + 6,
      cima,
    });
    setAberta(true);
  };
  const esconder = () => { if (!fixa) setAberta(false); };
  const fechar = () => { setFixa(false); setAberta(false); };
  const alternar = () => { if (fixa) fechar(); else { mostrar(); setFixa(true); } };

  useEffect(() => {
    if (!fixa) return;
    const fora = (e: PointerEvent) => { if (!gatilho.current?.contains(e.target as Node)) fechar(); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") fechar(); };
    document.addEventListener("pointerdown", fora);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", fora); document.removeEventListener("keydown", esc); };
  }, [fixa]);

  useEffect(() => {
    if (!aberta) return;
    const sair = () => { setFixa(false); setAberta(false); };
    window.addEventListener("scroll", sair, true);
    window.addEventListener("resize", sair);
    return () => { window.removeEventListener("scroll", sair, true); window.removeEventListener("resize", sair); };
  }, [aberta]);

  return (
    <span className="relative inline-flex">
      <button ref={gatilho} type="button" className="selo-calculo inline-flex items-center gap-1 hover:underline"
        aria-describedby={aberta ? id : undefined} aria-expanded={aberta}
        onMouseEnter={mostrar} onMouseLeave={esconder} onFocus={mostrar} onBlur={esconder} onClick={alternar}>
        Cálculo da plataforma<Info className="h-3 w-3" aria-hidden />
      </button>
      {aberta && pos && (
        <span role="tooltip" id={id}
          className="pointer-events-none fixed z-50 w-72 max-w-[calc(100vw-1rem)] rounded-md border border-foreground bg-foreground px-3 py-2 text-left text-xs leading-snug font-normal normal-case tracking-normal text-background shadow-md"
          style={{ left: pos.x, top: pos.y, transform: pos.cima ? "translateY(-100%)" : undefined }}>
          {explica}
        </span>
      )}
    </span>
  );
}

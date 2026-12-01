import { useEffect } from "react";
import { useRouter } from "@tanstack/react-router";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { mensagemErro } from "@/lib/mensagem-erro";

/** Aviso de falha em português, sem a mensagem técnica original, com botão de nova tentativa. */
export function ErroCarregamento({ titulo, erro, aoTentar, className = "" }: { titulo: string; erro: unknown; aoTentar?: () => void; className?: string }) {
  useEffect(() => { console.error(erro); }, [erro]);
  return (
    <div role="alert" className={`flex flex-col gap-4 border border-destructive bg-destructive/5 p-4 sm:flex-row sm:items-start ${className}`}>
      <AlertTriangle className="h-5 w-5 shrink-0 text-destructive" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-destructive">{titulo}</p>
        <p className="mt-1 text-sm text-muted-foreground">{mensagemErro(erro)}</p>
      </div>
      {aoTentar && (
        <button type="button" onClick={aoTentar} className="flex shrink-0 items-center justify-center gap-2 border border-input bg-card px-4 py-2 text-sm font-medium hover:border-foreground">
          <RotateCcw className="h-4 w-4" aria-hidden />Tentar novamente
        </button>
      )}
    </div>
  );
}

/** Versão para errorComponent de rota: recarrega os dados da página ao tentar de novo. */
export function ErroDeRota({ titulo, erro, reset }: { titulo: string; erro: unknown; reset: () => void }) {
  const router = useRouter();
  return <ErroCarregamento className="my-8" titulo={titulo} erro={erro} aoTentar={() => { void router.invalidate(); reset(); }} />;
}

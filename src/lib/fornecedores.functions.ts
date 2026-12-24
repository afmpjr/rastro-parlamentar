import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import {
  documentoFornecedor, documentoValido, filtroDossie, filtroRankingFornecedores,
  type Dossie, type FiltroDossie, type FiltroRankingFornecedores, type RankingFornecedores,
} from "./dossie";

export const dossieFornecedor = createServerFn({ method: "GET" })
  .inputValidator((entrada: FiltroDossie & { documento: string }) => {
    if (!documentoValido(entrada.documento)) throw new Error("Documento não encontrado");
    return { ...filtroDossie(entrada), documento: documentoFornecedor(entrada.documento) };
  })
  .handler(async ({ data }) => {
    const { consultasCivicas } = await import("./consultas-civicas.server");
    return (await consultasCivicas()).dossieFornecedor(data);
  });

export const rankingFornecedores = createServerFn({ method: "GET" })
  .inputValidator((entrada: Partial<FiltroRankingFornecedores>) => filtroRankingFornecedores(entrada as Record<string, unknown>))
  .handler(async ({ data }) => {
    const { consultasCivicas } = await import("./consultas-civicas.server");
    const r = await (await consultasCivicas()).rankingFornecedores(data);
    setResponseHeader("cache-control", "public, s-maxage=3600, stale-while-revalidate=86400");
    return r;
  });
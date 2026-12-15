import { createServerFn } from "@tanstack/react-start";
import { documentoFornecedor, documentoValido, filtroDossie, type Dossie, type FiltroDossie } from "./dossie";

export const dossieFornecedor = createServerFn({ method: "GET" })
  .inputValidator((entrada: FiltroDossie & { documento: string }) => {
    if (!documentoValido(entrada.documento)) throw new Error("Documento não encontrado");
    return { ...filtroDossie(entrada), documento: documentoFornecedor(entrada.documento) };
  })
  .handler(async ({ data }) => {
    // A consulta só pode ser executada pelo servidor; o documento já foi validado acima.
    const { bancoPublico } = await import("./dados.server");
    const db = await bancoPublico();
    const r = await db.rpc("dossie_fornecedor", { p_documento: data.documento, p_ano: data.ano, p_casa: data.casa, p_pagina: data.pagina, p_ordem: data.ordem }).abortSignal(AbortSignal.timeout(20000));
    if (r.error || !r.data) throw new Error("Não foi possível consultar o fornecedor");
    return r.data as unknown as Dossie;
  });
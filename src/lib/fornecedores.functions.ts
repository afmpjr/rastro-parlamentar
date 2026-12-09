import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { documentoFornecedor, documentoValido, filtroDossie, type Dossie, type FiltroDossie } from "./dossie";
import type { Database } from "@/integrations/supabase/types";

export const dossieFornecedor = createServerFn({ method: "GET" })
  .inputValidator((entrada: FiltroDossie & { documento: string }) => {
    if (!documentoValido(entrada.documento)) throw new Error("Documento não encontrado");
    return { ...filtroDossie(entrada), documento: documentoFornecedor(entrada.documento) };
  })
  .handler(async ({ data }) => {
    const url = process.env['SUPABASE_URL'];
    const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
    if (!url || !key) throw new Error("Consulta temporariamente indisponível");
    const db = createClient<Database>(url, key, { auth: { persistSession: false }, global: { fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
      headers.set("apikey", key);
      return fetch(input, { ...init, headers, signal: AbortSignal.timeout(20000) });
    } } });
    const r = await db.rpc("dossie_fornecedor", { p_documento: data.documento, p_ano: data.ano, p_casa: data.casa, p_pagina: data.pagina, p_ordem: data.ordem });
    if (r.error || !r.data) throw new Error("Não foi possível consultar o fornecedor");
    return r.data as unknown as Dossie;
  });
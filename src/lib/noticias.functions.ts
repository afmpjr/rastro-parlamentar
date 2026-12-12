import { createServerFn } from "@tanstack/react-start";
import type { ContextoNoticias } from "./noticias";
import { buscarNoticias } from "./noticias.server";

export const noticiasDoContexto = createServerFn({ method: "GET" })
  .inputValidator((c: ContextoNoticias): ContextoNoticias => ({ nome: String(c.nome).trim().slice(0, 160), nomeCompleto: String(c.nomeCompleto ?? "").trim().slice(0, 160), ...(c.cargo === "governador" || c.cargo === "deputado" || c.cargo === "senador" ? { cargo: c.cargo } : {}), uf: String(c.uf ?? "").slice(0, 40), tipo: c.tipo === "cidade" || c.tipo === "estado" ? c.tipo : "politico" }))
  .handler(async ({ data }) => buscarNoticias(data));
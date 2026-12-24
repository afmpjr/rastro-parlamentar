import { createServerFn } from "@tanstack/react-start";
import { validarFiltroEmendas, type FiltroEmendas } from "./persistencia";
export type { FiltroEmendas } from "./persistencia";

export const buscarEmendas = createServerFn({ method: "GET" })
  .inputValidator((d: Partial<FiltroEmendas>) => validarFiltroEmendas(d))
  .handler(async ({ data }) => {
    const { consultasCivicas } = await import("./consultas-civicas.server");
    return (await consultasCivicas()).resumirEmendas(data);
  });

import { expect, it } from "vitest";
import { estadoEmendas } from "@/lib/filtros-emendas";
it("links com MT consultam os mesmos registros que o filtro Mato Grosso", () => {
  expect(estadoEmendas("MT")).toBe("MATO GROSSO");
  expect(estadoEmendas("Mato Grosso")).toBe("MATO GROSSO");
  expect(estadoEmendas("MS")).toBe("MATO GROSSO DO SUL");
  expect(estadoEmendas("")).toBe("");
});

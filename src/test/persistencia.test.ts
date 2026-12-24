import { expect, it, vi } from "vitest";
import { criarConsultasCivicas, validarFiltroEmendas, type PersistenciaCivica } from "@/lib/persistencia";

it("injeta repositórios sem acoplar o serviço a SDK ou motor de banco", async () => {
  const resumo = { ano: 2026, anos: [2026], ufs: [], fontes: [], qtd: 1, empenhado: 100, pago: 20, autores: [], municipios: [], areas: [], tipos: [], anosCidade: [] };
  const resumir = vi.fn().mockResolvedValue(resumo);
  const p: PersistenciaCivica = { emendas: { resumir }, fornecedores: { dossie: vi.fn(), ranking: vi.fn() } };
  const f = validarFiltroEmendas({ municipio: "Nobres", area: "Saúde" });
  expect(await criarConsultasCivicas(p).resumirEmendas(f)).toBe(resumo);
  expect(resumir).toHaveBeenCalledWith(f);
});
it("normaliza os limites de entrada sem perder o filtro de área", () => {
  expect(validarFiltroEmendas({ ano: 999999999, uf: "MT", area: " Saúde " })).toMatchObject({ ano: 0, uf: "MATO GROSSO", area: "Saúde" });
  expect(validarFiltroEmendas({ ano: -1 })).toMatchObject({ ano: -1 });
});
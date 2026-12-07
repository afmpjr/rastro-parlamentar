import { afterEach, describe, expect, it, vi } from "vitest";
import { criarCacheFontes } from "@/lib/cache-fontes.server";

afterEach(() => vi.useRealTimers());
describe("Cache de fontes resolvidas", () => {
  const original = { total: 150, fontes: [{ orgao: "Câmara", url: "https://dadosabertos.camara.leg.br/api/v2/deputados", coletadoEm: "2026-12-06T00:00:00Z" }] };
  it("preserva valor, URL e coleta quando a atualização falha", async () => {
    vi.useFakeTimers(); const cache = criarCacheFontes(100, 1000);
    await cache("lista", async () => original);
    vi.advanceTimersByTime(101);
    const r = await cache<typeof original>("lista", async () => { throw new Error("Fonte demorou"); });
    expect(r.total).toBe(150);
    expect(r.fontes[0]).toEqual({ ...original.fontes[0], cacheAntigo: true });
  });
  it("não retorna coleta vencida nem oculta um 404", async () => {
    vi.useFakeTimers(); const cache = criarCacheFontes(100, 1000);
    await cache("lista", async () => original);
    vi.advanceTimersByTime(101);
    await expect(cache("lista", async () => { throw new Error("Fonte respondeu 404"); })).rejects.toThrow("404");
    vi.advanceTimersByTime(1000);
    await expect(cache("lista", async () => { throw new Error("Fonte demorou"); })).rejects.toThrow("demorou");
  });
  it("reutiliza resposta pronta sem refazer a coleta antes do prazo", async () => {
    const cache = criarCacheFontes(); const load = vi.fn(async () => original);
    await cache("lista", load); await cache("lista", load);
    expect(load).toHaveBeenCalledTimes(1);
  });
});

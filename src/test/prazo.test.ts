import { afterEach, expect, it, vi } from "vitest";
import { jsonComPrazo, PRAZO_FONTE_MS } from "@/lib/prazo";
afterEach(() => vi.unstubAllGlobals());
it("limita a consulta oficial a 20 segundos e traduz o vencimento", async () => {
  expect(PRAZO_FONTE_MS).toBe(20_000);
  vi.stubGlobal("fetch", vi.fn(async (_url: string, init: RequestInit) => {
    expect(init.signal).toBeInstanceOf(AbortSignal);
    throw new DOMException("The operation timed out", "TimeoutError");
  }));
  await expect(jsonComPrazo("https://dadosabertos.camara.leg.br/api/v2/deputados")).rejects.toThrow("Fonte demorou mais de 20s para responder");
});

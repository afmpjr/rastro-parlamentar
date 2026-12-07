// Leitura de fontes oficiais com prazo: uma fonte lenta vira explicação em português em vez de espera sem fim.
export const PRAZO_FONTE_MS = 20_000;

/** Lê JSON de uma fonte oficial e desiste depois do prazo. */
export async function jsonComPrazo(url: string, ms: number = PRAZO_FONTE_MS) {
  try {
    const r = await fetch(url, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(ms) });
    if (!r.ok) throw new Error(`Fonte respondeu ${r.status}`);
    return (await r.json()) as any;
  } catch (e) {
    if (e && typeof e === "object" && "name" in e && (e.name === "TimeoutError" || e.name === "AbortError")) throw new Error(`Fonte demorou mais de ${Math.round(ms / 1000)}s para responder`);
    throw e;
  }
}

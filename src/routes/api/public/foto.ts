import { createFileRoute } from "@tanstack/react-router";

const HOSTS = new Set(["www.camara.leg.br", "camara.leg.br", "www.senado.leg.br", "senado.leg.br", "legis.senado.leg.br"]);
const TIPOS = new Set(["image/jpeg", "image/png", "image/gif"]);
const LIMITE_BYTES = 2 * 1024 * 1024;

// Proxy de fotos oficiais: evita bloqueios do navegador ao carregar direto das Casas.
export const Route = createFileRoute("/api/public/foto")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const u = new URL(request.url).searchParams.get("u") ?? "";
        let alvo: URL;
        try { alvo = new URL(u); } catch { return new Response("url inválida", { status: 400 }); }
        if (alvo.protocol !== "https:" || !HOSTS.has(alvo.hostname) || !/\.(jpe?g|png|gif)$/i.test(alvo.pathname))
          return new Response("origem não permitida", { status: 400 });
        // Prazo curto: se a Casa não responder, a foto falha rápido em vez de segurar a conexão.
        let r: Response;
        try {
          r = await fetch(alvo.toString(), { headers: { "user-agent": "Mozilla/5.0 PlenarioAberto" }, redirect: "manual", signal: AbortSignal.timeout(8000) });
        } catch (e) {
          console.error("Foto oficial indisponível", alvo.hostname, e instanceof Error ? e.name : "erro");
          return new Response("foto indisponível", { status: 504, headers: { "cache-control": "no-store" } });
        }
        if (!r.ok) return new Response("foto indisponível", { status: 404 });
        const tipo = (r.headers.get("content-type") ?? "").split(";")[0]?.trim().toLowerCase() ?? "";
        if (!TIPOS.has(tipo)) return new Response("foto indisponível", { status: 404 });
        const tamanho = Number(r.headers.get("content-length") ?? 0);
        if (tamanho > LIMITE_BYTES) return new Response("foto indisponível", { status: 413 });
        return new Response(r.body, {
          headers: {
            "content-type": tipo,
            "cache-control": "public, max-age=86400",
            "x-content-type-options": "nosniff",
            "content-security-policy": "default-src 'none'",
          },
        });
      },
    },
  },
});

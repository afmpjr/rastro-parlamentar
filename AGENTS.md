<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- Parliamentary data is fetched live from official Câmara/Senado open-data APIs via server functions in src/lib/fontes.functions.ts, and every response carries its source URLs + collection time; why: provenance is a core product rule.
- Activity view default (card vs heatmap) comes from anonymous per-visitor votes in public.preferencia_visual, read/written only via server functions in src/lib/preferencia.functions.ts; why: data tables are server-only.
- Amendment execution calculations live in a browser-safe pure module, and civic guidance uses aggregate filters without inventing record identifiers or beneficiaries; why: aggregate amounts cannot prove destination, completion, or reasons for nonpayment.
- Vote classification (merit vs. procedure), text search, pair divergence and share-text rules live in one browser-safe pure module reused by server and UI; why: the comparator, quiz and profiles must classify votes identically and stay unit-testable.
- User-facing errors render through src/components/ErroCarregamento.tsx, which maps any failure to a fixed pt-BR explanation (src/lib/mensagem-erro.ts) and never shows the raw message; why: server and source errors arrive in English or technical jargon.
- Server-side module caches store only resolved values, never in-flight promises; why: on the Worker runtime a promise created by one request cannot be awaited by another and fails with "request has since ended".
- The "stalled bills" filter for the Câmara counts over public.proposicoes_camara (daily index from official yearly CSV files, legislative types only, read via the proposicoes_paradas RPC) and re-checks displayed items live; why: the Câmara API cannot filter by status or last-change date, so per-page filtering could not give an exact total.
- Official-source response caches are bounded, store resolved DTOs only, and preserve original source timestamps on failure fallback with an explicit stale-data notice; why: continued background fetches are unsafe after a Worker request ends and fresh timestamps must not be invented.
- Supplier aggregation is a browser-safe pure module keyed by normalized tax identifier (name only when absent), retaining negative refunds in net totals; why: different spellings must not split one supplier or conceal reversals.
- Government/opposition alignment uses the official Câmara guidance CSV, parsed by header with the streaming CSV reader, and only comparable Sim/Não pairs; why: majority-party votes and editorial labels are not official leadership guidance.
- Supplier dossiers and amendment summaries are aggregated in SQL functions executable only by the server role (never anon), called from server functions after input validation, with global filtered aggregates and bounded notes; why: pagination must not truncate totals, row-by-row reads were slow, and base tables stay private.
- Contextual news uses allowlisted official RSS feeds, exact normalized name mentions (state mentions only as a separately labelled complement), original publication dates and isolated query boundaries; why: news failures must not block civic data or imply exhaustive coverage.
- Political news matching checks each occurrence, rejects place/institution prefixes and requires nearby role/state context for single-word names; official full names may supply a matching compound prefix, never invented aliases. Why: homonymous places must not count as personal mentions.
- State pages load the TSE governor summary in an isolated query boundary using the governor profile's cache key, and label election periods rather than asserting live incumbency; why: TSE failures must not hide the federal delegation and electoral data cannot prove later office changes.
- Civic dashboard styling uses semantic tokens and shared surface defaults in src/styles.css; source timestamps remain accessible in expandable disclosures, with stale-source warnings outside. Why: keep screens consistent without hiding data provenance.
- Use SOLID, KISS and YAGNI: inject narrow domain repositories per request, not SDK-shaped abstractions or global service registries; why: engine adapters must preserve civic DTOs and rules without leaking a dialect into the UI.
- Emendas and supplier queries use the contracts in src/lib/persistencia.ts; Lovable Cloud is the active adapter, while native PostgreSQL, MySQL/MariaDB and MongoDB require their own migrations and real contract tests before activation; why: supporting another PostgreSQL host is not engine independence.
- Publish expenses and amendments only from isolated staging through a transaction that replaces the public dataset and marks collection success; why: an interrupted source fetch must never publish partial totals. Domain events are explicit completion operations, not detached background jobs.
- Public supplier dossiers accept CNPJ only; mask personal CPF before browser DTOs and never put it in a dossier URL; why: public-source data still requires minimization.

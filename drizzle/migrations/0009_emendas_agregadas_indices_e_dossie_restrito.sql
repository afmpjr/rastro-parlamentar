CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA extensions;

CREATE INDEX IF NOT EXISTS emendas_municipio_trgm_idx ON public.emendas
  USING gin ((upper(translate(municipio,'ÁÀÂÃÉÊÍÓÔÕÚÇáàâãéêíóôõúç','AAAAEEIOOOUCaaaaeeiooouc'))) extensions.gin_trgm_ops);
CREATE INDEX IF NOT EXISTS emendas_autor_trgm_idx ON public.emendas
  USING gin ((upper(translate(autor,'ÁÀÂÃÉÊÍÓÔÕÚÇáàâãéêíóôõúç','AAAAEEIOOOUCaaaaeeiooouc'))) extensions.gin_trgm_ops);
CREATE INDEX IF NOT EXISTS despesas_coleta_id_idx ON public.despesas (coleta_id);

CREATE OR REPLACE FUNCTION public.resumo_emendas(p_ano integer, p_uf text, p_municipio text, p_autor text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
WITH anos AS (SELECT coalesce(jsonb_agg(a ORDER BY a DESC), '[]') j, max(a) mx FROM (SELECT DISTINCT ano a FROM emendas) x),
ufs AS (SELECT coalesce(jsonb_agg(u ORDER BY u), '[]') j FROM (SELECT DISTINCT uf u FROM emendas WHERE uf <> '' AND uf !~* '(sem informa|m[uú]ltiplo|exterior)') x),
sel AS (SELECT e.* FROM emendas e, anos WHERE (p_ano = -1 OR e.ano = coalesce(nullif(p_ano,0), anos.mx))
  AND (p_uf = '' OR e.uf = p_uf)
  AND (p_municipio = '' OR upper(translate(e.municipio,'ÁÀÂÃÉÊÍÓÔÕÚÇáàâãéêíóôõúç','AAAAEEIOOOUCaaaaeeiooouc')) LIKE '%' || p_municipio || '%')
  AND (p_autor = '' OR upper(translate(e.autor,'ÁÀÂÃÉÊÍÓÔÕÚÇáàâãéêíóôõúç','AAAAEEIOOOUCaaaaeeiooouc')) LIKE '%' || p_autor || '%')),
g AS (SELECT 'autores' k, autor n, sum(empenhado) e, sum(pago) p, sum(qtd) q FROM sel GROUP BY autor
  UNION ALL SELECT 'municipios', municipio, sum(empenhado), sum(pago), sum(qtd) FROM sel GROUP BY municipio
  UNION ALL SELECT 'areas', funcao, sum(empenhado), sum(pago), sum(qtd) FROM sel GROUP BY funcao
  UNION ALL SELECT 'tipos', tipo, sum(empenhado), sum(pago), sum(qtd) FROM sel GROUP BY tipo),
r AS (SELECT k, n, e, p, q, row_number() OVER (PARTITION BY k ORDER BY e DESC) rn FROM g),
ac AS (SELECT e.ano, sum(e.empenhado) v FROM emendas e
  WHERE p_municipio <> ''
  AND (p_uf = '' OR e.uf = p_uf)
  AND upper(translate(e.municipio,'ÁÀÂÃÉÊÍÓÔÕÚÇáàâãéêíóôõúç','AAAAEEIOOOUCaaaaeeiooouc')) LIKE '%' || p_municipio || '%'
  AND (p_autor = '' OR upper(translate(e.autor,'ÁÀÂÃÉÊÍÓÔÕÚÇáàâãéêíóôõúç','AAAAEEIOOOUCaaaaeeiooouc')) LIKE '%' || p_autor || '%')
  GROUP BY e.ano)
SELECT jsonb_build_object(
  'ano', (SELECT coalesce(nullif(p_ano,0), mx) FROM anos), 'anos', (SELECT j FROM anos), 'ufs', (SELECT j FROM ufs),
  'qtd', (SELECT coalesce(sum(qtd),0) FROM sel), 'empenhado', (SELECT coalesce(sum(empenhado),0) FROM sel), 'pago', (SELECT coalesce(sum(pago),0) FROM sel),
  'anos_cidade', (SELECT coalesce(jsonb_agg(jsonb_build_object('ano', ano, 'empenhado', v) ORDER BY ano DESC), '[]'::jsonb) FROM ac),
  'grupos', (SELECT coalesce(jsonb_object_agg(k, itens), '{}') FROM (SELECT k, jsonb_agg(jsonb_build_object('nome', coalesce(nullif(n,''),'Sem informação'), 'empenhado', e, 'pago', p, 'qtd', q) ORDER BY e DESC) itens FROM r WHERE rn <= CASE k WHEN 'areas' THEN 100000 WHEN 'tipos' THEN 6 ELSE 10 END GROUP BY k) z));
$function$;

REVOKE EXECUTE ON FUNCTION public.resumo_emendas(integer, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.resumo_emendas(integer, text, text, text) TO service_role;

ALTER FUNCTION public.dossie_fornecedor(text, integer, text, integer, text) SECURITY INVOKER;
REVOKE EXECUTE ON FUNCTION public.dossie_fornecedor(text, integer, text, integer, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.dossie_fornecedor(text, integer, text, integer, text) TO service_role;
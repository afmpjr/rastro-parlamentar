CREATE FUNCTION public.resumo_emendas_area(p_ano integer, p_uf text, p_municipio text, p_autor text, p_area text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
WITH anos AS (SELECT coalesce(jsonb_agg(a ORDER BY a DESC), '[]') j, max(a) mx FROM (SELECT DISTINCT ano a FROM emendas) x),
ufs AS (SELECT coalesce(jsonb_agg(u ORDER BY u), '[]') j FROM (SELECT DISTINCT uf u FROM emendas WHERE uf <> '' AND uf !~* '(sem informa|m[uú]ltiplo|exterior)') x),
base AS (SELECT e.* FROM emendas e, anos WHERE (p_ano = -1 OR e.ano = coalesce(nullif(p_ano,0), anos.mx))
  AND (p_uf = '' OR e.uf = p_uf)
  AND (p_municipio = '' OR upper(translate(e.municipio,'ÁÀÂÃÉÊÍÓÔÕÚÇáàâãéêíóôõúç','AAAAEEIOOOUCaaaaeeiooouc')) LIKE '%' || p_municipio || '%')
  AND (p_autor = '' OR upper(translate(e.autor,'ÁÀÂÃÉÊÍÓÔÕÚÇáàâãéêíóôõúç','AAAAEEIOOOUCaaaaeeiooouc')) LIKE '%' || p_autor || '%')),
sel AS (SELECT * FROM base WHERE p_area = '' OR coalesce(nullif(funcao,''),'Sem informação') = p_area),
g AS (SELECT 'autores' k, autor n, sum(empenhado) e, sum(pago) p, sum(qtd) q FROM sel GROUP BY autor
  UNION ALL SELECT 'municipios', municipio, sum(empenhado), sum(pago), sum(qtd) FROM sel GROUP BY municipio
  UNION ALL SELECT 'areas', funcao, sum(empenhado), sum(pago), sum(qtd) FROM base GROUP BY funcao
  UNION ALL SELECT 'tipos', tipo, sum(empenhado), sum(pago), sum(qtd) FROM sel GROUP BY tipo),
r AS (SELECT k, n, e, p, q, row_number() OVER (PARTITION BY k ORDER BY e DESC) rn FROM g),
ac AS (SELECT e.ano, sum(e.empenhado) v FROM emendas e
  WHERE p_municipio <> ''
  AND (p_uf = '' OR e.uf = p_uf)
  AND upper(translate(e.municipio,'ÁÀÂÃÉÊÍÓÔÕÚÇáàâãéêíóôõúç','AAAAEEIOOOUCaaaaeeiooouc')) LIKE '%' || p_municipio || '%'
  AND (p_autor = '' OR upper(translate(e.autor,'ÁÀÂÃÉÊÍÓÔÕÚÇáàâãéêíóôõúç','AAAAEEIOOOUCaaaaeeiooouc')) LIKE '%' || p_autor || '%')
  AND (p_area = '' OR coalesce(nullif(e.funcao,''),'Sem informação') = p_area)
  GROUP BY e.ano)
SELECT jsonb_build_object(
  'ano', (SELECT coalesce(nullif(p_ano,0), mx) FROM anos), 'anos', (SELECT j FROM anos), 'ufs', (SELECT j FROM ufs),
  'qtd', (SELECT coalesce(sum(qtd),0) FROM sel), 'empenhado', (SELECT coalesce(sum(empenhado),0) FROM sel), 'pago', (SELECT coalesce(sum(pago),0) FROM sel),
  'anos_cidade', (SELECT coalesce(jsonb_agg(jsonb_build_object('ano', ano, 'empenhado', v) ORDER BY ano DESC), '[]'::jsonb) FROM ac),
  'grupos', (SELECT coalesce(jsonb_object_agg(k, itens), '{}') FROM (SELECT k, jsonb_agg(jsonb_build_object('nome', coalesce(nullif(n,''),'Sem informação'), 'empenhado', e, 'pago', p, 'qtd', q) ORDER BY e DESC) itens FROM r WHERE rn <= CASE k WHEN 'areas' THEN 100000 WHEN 'tipos' THEN 6 ELSE 10 END GROUP BY k) z));
$function$;

REVOKE EXECUTE ON FUNCTION public.resumo_emendas_area(integer, text, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.resumo_emendas_area(integer, text, text, text, text) TO service_role;
COMMENT ON FUNCTION public.resumo_emendas(integer, text, text, text) IS 'DEPRECATED: replaced by resumo_emendas_area';

CREATE FUNCTION public.ranking_fornecedores(p_ano integer, p_casa text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
WITH f AS MATERIALIZED (SELECT regexp_replace(d.cnpj_cpf, '\D', '', 'g') doc, d.casa, d.parlamentar_id, d.ano, d.mes, d.data, d.categoria, d.fornecedor, d.valor, d.linha_hash, d.coleta_id
  FROM despesas d WHERE (p_ano = 0 OR d.ano = p_ano) AND (p_casa = '' OR d.casa = p_casa)),
g AS (SELECT doc, (array_agg(fornecedor ORDER BY ano DESC, mes DESC, data DESC, linha_hash))[1] nome, sum(valor) total,
    coalesce(-sum(valor) FILTER (WHERE valor < 0), 0) estornos, count(*) notas,
    count(DISTINCT casa || ':' || parlamentar_id) parlamentares, mode() WITHIN GROUP (ORDER BY categoria) categoria
  FROM f WHERE length(doc) = 14 GROUP BY doc),
t AS (SELECT * FROM g ORDER BY total DESC, doc LIMIT 50),
fs AS (SELECT DISTINCT c.fonte AS orgao, c.url, c.concluido_em AS "coletadoEm" FROM (SELECT DISTINCT coleta_id FROM f) x JOIN coletas c ON c.id = x.coleta_id WHERE c.concluido_em IS NOT NULL)
SELECT jsonb_build_object(
  'itens', coalesce((SELECT jsonb_agg(jsonb_build_object('documento', doc, 'nome', nome, 'total', total, 'estornos', estornos, 'notas', notas, 'parlamentares', parlamentares, 'categoria', categoria) ORDER BY total DESC, doc) FROM t), '[]'::jsonb),
  'empresas', (SELECT count(*) FROM g),
  'total_empresas', coalesce((SELECT sum(total) FROM g), 0),
  'total_geral', coalesce((SELECT sum(valor) FROM f), 0),
  'anos', coalesce((SELECT jsonb_agg(ano ORDER BY ano DESC) FROM (SELECT DISTINCT ano FROM despesas) a), '[]'::jsonb),
  'cobertura', coalesce((SELECT jsonb_agg(jsonb_build_object('casa', casa, 'ano', ano) ORDER BY casa, ano) FROM (SELECT DISTINCT casa, ano FROM despesas) c), '[]'::jsonb),
  'fontes', coalesce((SELECT jsonb_agg(to_jsonb(fs) ORDER BY "coletadoEm" DESC) FROM fs), '[]'::jsonb));
$function$;

REVOKE EXECUTE ON FUNCTION public.ranking_fornecedores(integer, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ranking_fornecedores(integer, text) TO service_role;
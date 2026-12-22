CREATE OR REPLACE FUNCTION public.ranking_fornecedores(p_ano integer, p_casa text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
WITH f AS MATERIALIZED (
  SELECT regexp_replace(d.cnpj_cpf, '\D', '', 'g') doc, d.casa, d.parlamentar_id, d.ano, d.mes, d.data, d.categoria, d.fornecedor, d.valor, d.linha_hash, d.coleta_id
  FROM public.despesas d
  JOIN public.coletas c ON c.id = d.coleta_id AND c.status = 'sucesso'
  WHERE (p_ano = 0 OR d.ano = p_ano) AND (p_casa = '' OR d.casa = p_casa)
),
g AS (SELECT doc, (array_agg(fornecedor ORDER BY ano DESC, mes DESC, data DESC, linha_hash))[1] nome, sum(valor) total,
    coalesce(-sum(valor) FILTER (WHERE valor < 0), 0) estornos, count(*) notas,
    count(DISTINCT casa || ':' || parlamentar_id) parlamentares, mode() WITHIN GROUP (ORDER BY categoria) categoria
  FROM f WHERE length(doc) = 14 GROUP BY doc),
t AS (SELECT * FROM g ORDER BY total DESC, doc LIMIT 50),
fs AS (SELECT DISTINCT c.fonte AS orgao, c.url, c.concluido_em AS "coletadoEm" FROM (SELECT DISTINCT coleta_id FROM f) x JOIN public.coletas c ON c.id = x.coleta_id WHERE c.concluido_em IS NOT NULL)
SELECT jsonb_build_object(
  'itens', coalesce((SELECT jsonb_agg(jsonb_build_object('documento', doc, 'nome', nome, 'total', total, 'estornos', estornos, 'notas', notas, 'parlamentares', parlamentares, 'categoria', categoria) ORDER BY total DESC, doc) FROM t), '[]'::jsonb),
  'empresas', (SELECT count(*) FROM g),
  'total_empresas', coalesce((SELECT sum(total) FROM g), 0),
  'total_geral', coalesce((SELECT sum(valor) FROM f), 0),
  'anos', coalesce((SELECT jsonb_agg(ano ORDER BY ano DESC) FROM (SELECT DISTINCT d.ano FROM public.despesas d JOIN public.coletas c ON c.id = d.coleta_id AND c.status = 'sucesso') a), '[]'::jsonb),
  'cobertura', coalesce((SELECT jsonb_agg(jsonb_build_object('casa', casa, 'ano', ano) ORDER BY casa, ano) FROM (SELECT DISTINCT d.casa, d.ano FROM public.despesas d JOIN public.coletas c ON c.id = d.coleta_id AND c.status = 'sucesso') c), '[]'::jsonb),
  'fontes', coalesce((SELECT jsonb_agg(to_jsonb(fs) ORDER BY "coletadoEm" DESC) FROM fs), '[]'::jsonb));
$function$;

REVOKE EXECUTE ON FUNCTION public.ranking_fornecedores(integer, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ranking_fornecedores(integer, text) TO service_role;

CREATE OR REPLACE FUNCTION public.dossie_fornecedor(p_documento text, p_ano integer DEFAULT 0, p_casa text DEFAULT '', p_pagina integer DEFAULT 1, p_ordem text DEFAULT 'recentes')
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
WITH base AS MATERIALIZED (
  SELECT d.* FROM public.despesas d
  JOIN public.coletas c ON c.id = d.coleta_id AND c.status = 'sucesso'
  WHERE regexp_replace(d.cnpj_cpf, '\D', '', 'g') = p_documento AND p_documento ~ '^[0-9]{14}$'
), filtradas AS MATERIALIZED (SELECT * FROM base WHERE (p_ano=0 OR ano=p_ano) AND (p_casa='' OR casa=p_casa)),
ps AS (SELECT d.casa, d.parlamentar_id AS id, coalesce(p.nome, 'Parlamentar '||d.parlamentar_id) AS nome, coalesce(p.partido,'') AS partido, coalesce(p.uf,'') AS uf, sum(d.valor) AS total, count(*) AS notas FROM filtradas d LEFT JOIN public.parlamentares p ON p.casa=d.casa AND p.id=d.parlamentar_id GROUP BY d.casa,d.parlamentar_id,p.nome,p.partido,p.uf),
cs AS (SELECT categoria AS nome,sum(valor) AS total,count(*) AS notas FROM filtradas GROUP BY categoria),
es AS (SELECT ano,sum(valor) AS total FROM filtradas GROUP BY ano),
ns AS (SELECT casa,parlamentar_id,ano,mes,data,categoria,fornecedor,valor,documento_url,linha_hash FROM filtradas ORDER BY CASE WHEN p_ordem='maior' THEN valor END DESC, data DESC,ano DESC,mes DESC,linha_hash LIMIT 20 OFFSET ((greatest(1,least(p_pagina,100000))-1)*20)),
fs AS (SELECT DISTINCT c.fonte AS orgao,c.url,c.concluido_em AS "coletadoEm" FROM filtradas d JOIN public.coletas c ON c.id=d.coleta_id WHERE c.concluido_em IS NOT NULL)
SELECT jsonb_build_object(
  'documento',p_documento,
  'nome',coalesce((SELECT fornecedor FROM base ORDER BY ano DESC,mes DESC,data DESC,linha_hash LIMIT 1),''),
  'total',coalesce((SELECT sum(valor) FROM filtradas),0),
  'estornos',coalesce((SELECT -sum(valor) FROM filtradas WHERE valor<0),0),
  'quantidade',(SELECT count(*) FROM filtradas),
  'anos',coalesce((SELECT jsonb_agg(ano ORDER BY ano DESC) FROM (SELECT DISTINCT ano FROM base) a),'[]'::jsonb),
  'parlamentares',coalesce((SELECT jsonb_agg(to_jsonb(ps) ORDER BY total DESC,casa,id) FROM ps),'[]'::jsonb),
  'categorias',coalesce((SELECT jsonb_agg(to_jsonb(cs) ORDER BY total DESC,nome) FROM cs),'[]'::jsonb),
  'evolucao',coalesce((SELECT jsonb_agg(to_jsonb(es) ORDER BY ano) FROM es),'[]'::jsonb),
  'notas',coalesce((SELECT jsonb_agg(to_jsonb(ns)) FROM ns),'[]'::jsonb),
  'fontes',coalesce((SELECT jsonb_agg(to_jsonb(fs) ORDER BY "coletadoEm" DESC) FROM fs),'[]'::jsonb),
  'cobertura',(SELECT jsonb_agg(jsonb_build_object('casa',casa,'ano',ano) ORDER BY casa,ano) FROM (SELECT DISTINCT d.casa,d.ano FROM public.despesas d JOIN public.coletas c ON c.id = d.coleta_id AND c.status = 'sucesso') c));
$function$;

REVOKE EXECUTE ON FUNCTION public.dossie_fornecedor(text, integer, text, integer, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.dossie_fornecedor(text, integer, text, integer, text) TO service_role;

REVOKE ALL ON public.emendas, public.proposicoes_camara FROM anon, authenticated;
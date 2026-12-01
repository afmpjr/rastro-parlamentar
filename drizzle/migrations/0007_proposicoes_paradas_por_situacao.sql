DROP FUNCTION IF EXISTS public.proposicoes_paradas(date, text, text, int, int, int, bigint[], int, int);
CREATE OR REPLACE FUNCTION public.proposicoes_paradas(
  p_corte date, p_q text, p_tipo text, p_numero int, p_ano int, p_tema int, p_grupo text, p_ids bigint[], p_offset int, p_limit int
) RETURNS jsonb LANGUAGE sql STABLE SET search_path = public AS $$
WITH sel AS (
  SELECT id, sigla_tipo, numero, ano, ementa, data_apresentacao, situacao, data_situacao
  FROM proposicoes_camara
  WHERE grupo NOT IN ('aprovada', 'arquivada', 'encerrada')
    AND data_situacao IS NOT NULL AND data_situacao < p_corte
    AND data_apresentacao >= DATE '2003-01-01'
    AND (p_q = '' OR busca LIKE '%' || lower(translate(p_q, 'ÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇáàâãäéèêëíìîïóòôõöúùûüç', 'AAAAAEEEEIIIIOOOOOUUUUCaaaaaeeeeiiiiooooouuuuc')) || '%')
    AND (p_tipo = '' OR sigla_tipo = p_tipo)
    AND (p_numero IS NULL OR numero = p_numero)
    AND (p_ano IS NULL OR ano = p_ano)
    AND (p_tema IS NULL OR temas @> ARRAY[p_tema])
    AND (p_grupo = '' OR grupo = p_grupo)
    AND (p_ids IS NULL OR id = ANY (p_ids))
)
SELECT jsonb_build_object(
  'total', (SELECT count(*) FROM sel),
  'atualizado', (SELECT max(atualizado_em) FROM proposicoes_camara),
  'itens', coalesce((SELECT jsonb_agg(to_jsonb(s) ORDER BY s.data_situacao, s.id)
    FROM (SELECT * FROM sel ORDER BY data_situacao, id OFFSET p_offset LIMIT p_limit) s), '[]'::jsonb)
);
$$;
REVOKE ALL ON FUNCTION public.proposicoes_paradas(date, text, text, int, int, int, text, bigint[], int, int) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.proposicoes_paradas(date, text, text, int, int, int, text, bigint[], int, int) TO service_role;
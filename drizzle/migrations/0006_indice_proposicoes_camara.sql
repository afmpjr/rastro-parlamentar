CREATE TABLE public.proposicoes_camara (
  id bigint PRIMARY KEY,
  sigla_tipo text NOT NULL,
  numero int NOT NULL,
  ano int NOT NULL,
  ementa text NOT NULL DEFAULT '',
  keywords text NOT NULL DEFAULT '',
  temas int[] NOT NULL DEFAULT '{}',
  data_apresentacao date,
  situacao text NOT NULL DEFAULT '',
  grupo text NOT NULL DEFAULT 'desconhecida',
  data_situacao date,
  busca text GENERATED ALWAYS AS (lower(translate(ementa || ' ' || keywords, 'ÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇáàâãäéèêëíìîïóòôõöúùûüç', 'AAAAAEEEEIIIIOOOOOUUUUCaaaaaeeeeiiiiooooouuuuc'))) STORED,
  coleta_id bigint,
  atualizado_em timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.proposicoes_camara TO service_role;
ALTER TABLE public.proposicoes_camara ENABLE ROW LEVEL SECURITY;
CREATE INDEX proposicoes_camara_parada_idx ON public.proposicoes_camara (grupo, data_situacao);
CREATE INDEX proposicoes_camara_tipo_idx ON public.proposicoes_camara (sigla_tipo, ano, numero);
CREATE INDEX proposicoes_camara_temas_idx ON public.proposicoes_camara USING gin (temas);

CREATE OR REPLACE FUNCTION public.proposicoes_paradas(
  p_corte date, p_q text, p_tipo text, p_numero int, p_ano int, p_tema int, p_ids bigint[], p_offset int, p_limit int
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
    AND (p_ids IS NULL OR id = ANY (p_ids))
)
SELECT jsonb_build_object(
  'total', (SELECT count(*) FROM sel),
  'atualizado', (SELECT max(atualizado_em) FROM proposicoes_camara),
  'itens', coalesce((SELECT jsonb_agg(to_jsonb(s) ORDER BY s.data_situacao, s.id)
    FROM (SELECT * FROM sel ORDER BY data_situacao, id OFFSET p_offset LIMIT p_limit) s), '[]'::jsonb)
);
$$;
REVOKE ALL ON FUNCTION public.proposicoes_paradas(date, text, text, int, int, int, bigint[], int, int) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.proposicoes_paradas(date, text, text, int, int, int, bigint[], int, int) TO service_role;
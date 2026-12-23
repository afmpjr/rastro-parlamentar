CREATE TABLE public.despesas_carga (LIKE public.despesas INCLUDING DEFAULTS INCLUDING CONSTRAINTS);
ALTER TABLE public.despesas_carga ADD PRIMARY KEY (coleta_id, casa, linha_hash);
GRANT ALL ON public.despesas_carga TO service_role;
REVOKE ALL ON public.despesas_carga FROM anon, authenticated;
ALTER TABLE public.despesas_carga ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.emendas_carga (coleta_id bigint NOT NULL, ano integer NOT NULL,tipo text NOT NULL,autor text NOT NULL,municipio text NOT NULL,uf text NOT NULL,funcao text NOT NULL,qtd integer NOT NULL,empenhado numeric NOT NULL,pago numeric NOT NULL);
CREATE INDEX emendas_carga_coleta_idx ON public.emendas_carga(coleta_id);
GRANT ALL ON public.emendas_carga TO service_role;
REVOKE ALL ON public.emendas_carga FROM anon, authenticated;
ALTER TABLE public.emendas_carga ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.publicar_despesas(p_coleta bigint, p_casa text, p_ano integer, p_hash text) RETURNS integer LANGUAGE plpgsql SET search_path = public AS $$
DECLARE n integer;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtext('despesas:' || p_casa || ':' || p_ano));
 IF p_casa NOT IN ('camara','senado') OR NOT EXISTS(SELECT 1 FROM coletas WHERE id=p_coleta AND status='executando') THEN RAISE EXCEPTION 'Coleta inválida'; END IF;
 SELECT count(*) INTO n FROM despesas_carga WHERE coleta_id=p_coleta AND casa=p_casa AND ano=p_ano;
 IF n=0 OR EXISTS(SELECT 1 FROM despesas_carga WHERE coleta_id=p_coleta AND (casa<>p_casa OR ano<>p_ano)) THEN RAISE EXCEPTION 'Carga inválida'; END IF;
 DELETE FROM despesas WHERE casa=p_casa AND ano=p_ano;
 INSERT INTO despesas SELECT casa,parlamentar_id,ano,mes,data,categoria,fornecedor,cnpj_cpf,valor,documento_url,linha_hash,coleta_id FROM despesas_carga WHERE coleta_id=p_coleta;
 UPDATE coletas SET status='sucesso',registros=n,hash_sha256=p_hash,concluido_em=now() WHERE id=p_coleta;
 DELETE FROM despesas_carga WHERE coleta_id=p_coleta;
 RETURN n;
END $$;
REVOKE ALL ON FUNCTION public.publicar_despesas(bigint,text,integer,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.publicar_despesas(bigint,text,integer,text) TO service_role;
CREATE FUNCTION public.publicar_emendas(p_coleta bigint,p_hash text) RETURNS integer LANGUAGE plpgsql SET search_path = public AS $$
DECLARE n integer;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtext('emendas'));
 IF NOT EXISTS(SELECT 1 FROM coletas WHERE id=p_coleta AND status='executando') THEN RAISE EXCEPTION 'Coleta inválida'; END IF;
 SELECT count(*) INTO n FROM emendas_carga WHERE coleta_id=p_coleta;
 IF n<1000 THEN RAISE EXCEPTION 'Carga incompleta'; END IF;
 DELETE FROM emendas WHERE id IS NOT NULL;
 INSERT INTO emendas(ano,tipo,autor,municipio,uf,funcao,qtd,empenhado,pago) SELECT ano,tipo,autor,municipio,uf,funcao,qtd,empenhado,pago FROM emendas_carga WHERE coleta_id=p_coleta;
 UPDATE coletas SET status='sucesso',registros=n,hash_sha256=p_hash,concluido_em=now() WHERE id=p_coleta;
 DELETE FROM emendas_carga WHERE coleta_id=p_coleta;
 RETURN n;
END $$;
REVOKE ALL ON FUNCTION public.publicar_emendas(bigint,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.publicar_emendas(bigint,text) TO service_role;
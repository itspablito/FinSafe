-- FinSafe en Supabase (FIN-35): las tablas del backend no deben quedar expuestas por la
-- API REST de Supabase (PostgREST), que se usa con las keys publishable/anon.
-- El backend se conecta como "postgres", que tiene BYPASSRLS: esto no lo afecta.
-- Corre en cada arranque (perfil supabase); todas las sentencias son idempotentes.
-- Separador de sentencias: ";;" (spring.sql.init.separator), por el bloque DO.

DO $$
DECLARE t record;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
  END LOOP;
END $$;;

REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;;

-- Tablas y secuencias que cree Hibernate en el futuro: tampoco para anon/authenticated
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated;;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon, authenticated;;

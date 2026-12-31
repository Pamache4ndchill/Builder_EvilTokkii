-- ============================================================================
-- ELIMINACIÓN DE TABLAS Y REGISTROS DE TIERLISTS
-- Ejecutar en el SQL Editor de:
--   1) hddzijixsigsqsmabtej (Web_y_Builder_Tokkoo)
--   2) przzwhwkiqjsjimfnmgy (Web Minijuegos / Auth) — si también existen allí
--
-- NOTA: NO borra public.minigames_content (esa tabla la usan los Minijuegos);
--       solo elimina las filas con game_type LIKE 'tierlist_%'.
-- ============================================================================

BEGIN;

DROP TABLE IF EXISTS public.community_tierlist_comments CASCADE;
DROP TABLE IF EXISTS public.community_tierlist_reactions CASCADE;
DROP TABLE IF EXISTS public.community_tierlists CASCADE;
DROP TABLE IF EXISTS public.banned_community_users CASCADE;

DO $$
BEGIN
  IF to_regclass('public.minigames_content') IS NOT NULL THEN
    DELETE FROM public.minigames_content
    WHERE game_type LIKE 'tierlist_%';
  END IF;
END $$;

COMMIT;

-- Verificación (debe devolver 0 filas):
SELECT tablename
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN (
    'banned_community_users',
    'community_tierlists',
    'community_tierlist_comments',
    'community_tierlist_reactions'
  );

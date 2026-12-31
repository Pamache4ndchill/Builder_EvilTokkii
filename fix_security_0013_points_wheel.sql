-- ============================================================================
-- MIGRACIÓN DE SEGURIDAD: Supabase hddzijixsigsqsmabtej (Web_y_Builder_Tokkoo)
-- Resuelve la alerta crítica: 0013 / rls_disabled_in_public
--
-- Hallazgo confirmado en el inventario del 2026-12-31:
--   - Única tabla en public SIN RLS: public.points_wheel_history
--   - Origen: creada en el commit 69fb0a1 ("Ruleta por puntos") y retirada
--     del frontend en el commit 048767b ("Eliminar casillas: ... Ruleta por Puntos").
--   - Actualmente tiene permisos ALL otorgados a anon y authenticated.
--
-- Este script es NO DESTRUCTIVO (no borra filas ni tablas).
-- Revisa y ejecuta en el SQL Editor de: hddzijixsigsqsmabtej
-- ============================================================================

BEGIN;

-- 1. CERRAR ALERTA 0013: Habilitar RLS y retirar exposición a API pública
ALTER TABLE public.points_wheel_history ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.points_wheel_history FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.points_wheel_history TO service_role;

-- Limpiar cualquier política previa si existiera
DO $$
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'points_wheel_history'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.points_wheel_history', pol.policyname);
  END LOOP;
END $$;

-- Tabla interna/huérfana (sin grants para anon/authenticated):
-- solo service_role y el Dashboard SQL Editor pueden acceder a ella.
-- (Si en el futuro quisieras que un superadmin la lea vía Data API, ejecuta:
--   GRANT SELECT ON TABLE public.points_wheel_history TO authenticated;
--   CREATE POLICY "points_wheel_history_superadmin_read"
--     ON public.points_wheel_history FOR SELECT TO authenticated
--     USING (is_builder_superadmin());
-- )

-- 2. ENDURECER GRANTS (defensa en profundidad)
-- Ningún rol de cliente necesita TRUNCATE, REFERENCES ni TRIGGER.
REVOKE TRUNCATE, REFERENCES, TRIGGER ON TABLE
  public.banned_community_users,
  public.chat_commands,
  public.community_tierlist_comments,
  public.community_tierlist_reactions,
  public.community_tierlists,
  public.monthly_leaderboards,
  public.most_streamed,
  public.song_requests,
  public.twitch_birthdays,
  public.twitch_redemptions,
  public.twitch_reward_configs,
  public.twitch_scheduled_messages,
  public.user_quiz_completions,
  public.whitelist
FROM PUBLIC, anon, authenticated;

-- Retirar permisos de escritura a anon en tablas que solo usa Builder autenticado
-- (o de solo lectura pública en Web).
REVOKE INSERT, UPDATE, DELETE ON TABLE
  public.chat_commands,
  public.monthly_leaderboards,
  public.most_streamed,
  public.song_requests,
  public.twitch_birthdays,
  public.twitch_redemptions,
  public.twitch_reward_configs,
  public.twitch_scheduled_messages,
  public.whitelist
FROM anon;

COMMIT;

-- ============================================================================
-- 3. VERIFICACIÓN POST-MIGRACIÓN (SOLO LECTURA)
-- ============================================================================
-- Debe devolver 0 filas:
SELECT schemaname, tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public' AND NOT rowsecurity;

-- Confirmar estado de points_wheel_history:
SELECT
  t.tablename,
  t.rowsecurity,
  COALESCE(string_agg(DISTINCT g.grantee || ':' || g.privilege_type, ', ' ORDER BY g.grantee || ':' || g.privilege_type), '(sin grants anon/authenticated)') AS grants
FROM pg_tables t
LEFT JOIN information_schema.role_table_grants g
  ON g.table_schema = t.schemaname
  AND g.table_name = t.tablename
  AND g.grantee IN ('anon', 'authenticated')
WHERE t.schemaname = 'public'
  AND t.tablename = 'points_wheel_history'
GROUP BY t.tablename, t.rowsecurity;

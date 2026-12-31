-- ============================================================================
-- LIMPIEZA DE WARNINGS DE SECURITY ADVISOR — hddzijixsigsqsmabtej
-- Resuelve:
--   - 6 warnings: 0011 / function_search_path_mutable
--   - 6 warnings: 0028 / anon_security_definer_function_executable
--   - 4 warnings: 0029 / authenticated_security_definer_function_executable
--
-- NOTA IMPORTANTE:
--   NO revoca EXECUTE a `authenticated` en is_approved_builder_user() ni en
--   is_builder_superadmin(), porque las políticas RLS del Builder dependen de
--   esas dos funciones cuando un usuario con sesión consulta sus tablas.
--   (Solo se les revoca EXECUTE a PUBLIC y anon.)
-- ============================================================================

BEGIN;

-- 1. FIJAR search_path EN LAS 6 FUNCIONES SEÑALADAS (sin alterar su lógica)
ALTER FUNCTION public.handle_new_user()
  SET search_path = public, auth, pg_temp;

ALTER FUNCTION public.handle_new_twitch_user()
  SET search_path = public, auth, pg_temp;

ALTER FUNCTION public.get_twitch_status()
  SET search_path = public, pg_temp;

ALTER FUNCTION public.check_and_update_expired_content()
  SET search_path = public, pg_temp;

ALTER FUNCTION public.cron_update_expired_content()
  SET search_path = public, pg_temp;

ALTER FUNCTION public.rotate_monthly_leaderboard(text)
  SET search_path = public, pg_temp;

-- 2. REVOCAR EXECUTE PÚBLICO (PUBLIC / anon / authenticated) EN FUNCIONES
--    QUE NO DEBEN SER INVOCABLES POR RPC DESDE EL CLIENTE
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_twitch_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.get_twitch_status() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.rotate_monthly_leaderboard(text) FROM PUBLIC, anon, authenticated;

-- Asegurar que service_role siga pudiendo ejecutarlas si se necesitan internamente
GRANT EXECUTE ON FUNCTION public.get_twitch_status() TO service_role;
GRANT EXECUTE ON FUNCTION public.rotate_monthly_leaderboard(text) TO service_role;

-- 3. HELPERS DE RLS: revocar solo a PUBLIC y anon, MANTENER authenticated
REVOKE EXECUTE ON FUNCTION public.is_approved_builder_user() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_approved_builder_user() TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.is_builder_superadmin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_builder_superadmin() TO authenticated, service_role;

COMMIT;

-- ============================================================================
-- 4. VERIFICACIÓN (SOLO LECTURA)
-- ============================================================================
SELECT
  p.proname AS function_name,
  pg_get_function_identity_arguments(p.oid) AS args,
  p.prosecdef AS is_security_definer,
  p.proconfig AS config,
  has_function_privilege('anon', p.oid, 'EXECUTE') AS anon_exec,
  has_function_privilege('authenticated', p.oid, 'EXECUTE') AS auth_exec
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname IN (
    'handle_new_user',
    'handle_new_twitch_user',
    'get_twitch_status',
    'check_and_update_expired_content',
    'cron_update_expired_content',
    'rotate_monthly_leaderboard',
    'is_approved_builder_user',
    'is_builder_superadmin'
  )
ORDER BY p.proname;


REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.is_oversight(uuid) FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.user_org(uuid) FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.can_view_site(uuid, uuid) FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon, authenticated, public;

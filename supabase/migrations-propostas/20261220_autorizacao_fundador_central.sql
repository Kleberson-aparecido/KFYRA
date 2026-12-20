-- KFYRA — autorização do fundador na Central de Comandos.
-- NÃO APLICAR sem backup e conferência da conta; depois aplicar no SQL Editor do projeto guiadodxikdvsfrhedls após backup.
-- O front também reconhece o e-mail do fundador; esta claim faz as
-- Edge Functions/RLS que exigem platform_role reconhecerem a mesma conta.
-- Depois de aplicar, o fundador deve sair e entrar novamente para o JWT
-- carregar app_metadata.platform_role = 'owner'.

update auth.users
set raw_app_meta_data =
  coalesce(raw_app_meta_data, '{}'::jsonb)
  || '{"platform_role":"owner"}'::jsonb
where lower(email) = 'souzakleber876@gmail.com';

-- Conferência (não expõe senha/segredo):
-- select email, raw_app_meta_data ->> 'platform_role' as platform_role
-- from auth.users
-- where lower(email) = 'souzakleber876@gmail.com';

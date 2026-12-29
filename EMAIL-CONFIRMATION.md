# KryptaMsg: confirmação por e-mail

## Fluxo atual

Cadastro e login usam `supabase.auth.signInWithOtp`. O Supabase Auth envia o e-mail de autenticação; o destinatário confirma pelo link ou código definido no template de e-mail do projeto.

O navegador não cria, consulta nem altera tokens na tabela `public.email_confirmations`. Essa tabela está com RLS habilitado, sem políticas para `anon` ou `authenticated`; somente o backend com `service_role` tem acesso. Não exponha a chave `service_role` no frontend.

O endpoint antigo `send-email` foi desativado. Ele não deve ser usado como relay público de e-mail.

## Enviar e-mails pelo Resend

Para que o Supabase Auth envie os OTPs usando Resend, configure um SMTP personalizado nas configurações de autenticação do projeto Supabase, usando as credenciais e um remetente verificado no Resend. Use uma chave Resend nova: a chave anteriormente compartilhada deve ser revogada.

Guarde credenciais somente nas configurações seguras do Supabase. Nunca coloque chaves API em `app.js`, arquivos `.env.example` ou documentação versionada.

## GitHub Pages: links de confirmação

O app usa a URL da pasta atual como `emailRedirectTo` e inclui `auth_action` para exibir a mensagem apropriada no retorno. No Supabase, em **Authentication > URL Configuration**, configure **Site URL** como `https://joaoyutyu.github.io/KryptaMsg/` e adicione em **Redirect URLs** `https://joaoyutyu.github.io/KryptaMsg/**`.

Após alterar `app.js`, publique a versão atualizada no GitHub Pages. Ao retornar de um link válido, o app agora cria a sessão local inicial; links expirados ou já utilizados mostram uma mensagem para solicitar um novo e-mail.

## Banco de dados

O arquivo `supabase_setup.sql` habilita RLS na tabela `email_confirmations`, remove as políticas públicas antigas, revoga acesso de `anon` e `authenticated` e concede acesso ao papel `service_role`.

No projeto Supabase conectado, essa proteção já foi aplicada e verificada. A tabela permanece sem políticas de cliente e não é usada diretamente pelo frontend.

## Teste

1. Crie uma conta no app e confirme que o Supabase Auth envia o e-mail configurado.
2. Use o link ou código do e-mail para concluir o cadastro.
3. Faça login e confirme o novo e-mail OTP.
4. Se configurou SMTP Resend, verifique o envio no painel do Resend e os logs de Auth do Supabase.

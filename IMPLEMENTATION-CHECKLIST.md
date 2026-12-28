#!/bin/bash
# Checklist de Implementação - Sistema de Confirmação de Email KryptaMsg

cat << 'EOF'

╔════════════════════════════════════════════════════════════════════════════╗
║                                                                            ║
║          ✅ CHECKLIST DE IMPLEMENTAÇÃO - EMAIL CONFIRMATION               ║
║                                                                            ║
╚════════════════════════════════════════════════════════════════════════════╝

FASE 1: DESENVOLVIMENTO LOCAL
═════════════════════════════════════════════════════════════════════════════

Arquivos do Projeto:
  ☐ app.js (modificado)
  ☐ supabase_setup.sql (modificado)
  ☐ email-service.js (novo)
  ☐ package.json (atualizado)
  ☐ .env.example (novo)
  ☐ .gitignore (atualizado)
  ☐ vercel.json (novo)
  ☐ supabase-send-email.ts (novo)

Documentação:
  ☐ EMAIL-CONFIRMATION.md
  ☐ DEPLOY-GUIDE.md
  ☐ RESEND-SETUP.md
  ☐ TESTING.md
  ☐ CHANGELOG.md
  ☐ README-EMAIL.md
  ☐ setup.sh

Configuração Local:
  ☐ Instalar Node.js (v18+)
  ☐ Instalar dependências: npm install
  ☐ Criar arquivo .env
  ☐ Configurar EMAIL_FROM no .env
  ☐ Escolher serviço de email (Resend/SendGrid/SMTP)
  ☐ Obter API Key / credenciais
  ☐ Adicionar credenciais no .env

Banco de Dados:
  ☐ Executar SQL do supabase_setup.sql no Supabase
  ☐ Verificar se tabela email_confirmations foi criada
  ☐ Verificar se índices foram criados
  ☐ Confirmar permissões de acesso

Teste Local:
  ☐ Iniciar email-service: npm start
  ☐ Abrir app em http://localhost/index.html
  ☐ Testar criação de conta (verificar email)
  ☐ Testar login (verificar email)
  ☐ Verificar tokens no banco de dados
  ☐ Testar expiração (opcional: reduzir timeout para teste)
  ☐ Testar fallback para OTP se email falhar

═════════════════════════════════════════════════════════════════════════════

FASE 2: ESCOLHER PLATAFORMA DE DEPLOY
═════════════════════════════════════════════════════════════════════════════

OPÇÃO A: Vercel + Resend ⭐⭐⭐⭐⭐ RECOMENDADO
─────────────────────────────────────────────
  ☐ Criar conta Resend (https://resend.com)
  ☐ Verificar email no Resend
  ☐ Obter API Key Resend (sk_live_...)
  ☐ Criar conta Vercel (https://vercel.com)
  ☐ Conectar GitHub
  ☐ Importar repositório KryptaMsg
  ☐ Configurar variáveis de ambiente:
    ☐ RESEND_API_KEY=sk_live_...
    ☐ EMAIL_FROM=noreply@kryptamsg.com
  ☐ Deploy automático
  ☐ Testar endpoint: curl seu-projeto.vercel.app/api/send-email
  ☐ Testar criação de conta em produção
  ☐ Verificar email recebido

OPÇÃO B: Supabase Edge Functions
─────────────────────────────────
  ☐ Instalar Supabase CLI: npm install -g supabase
  ☐ Autenticar: supabase login
  ☐ Criar função: mkdir -p supabase/functions/send-email
  ☐ Copiar código: supabase-send-email.ts
  ☐ Configurar variáveis no Supabase Dashboard
  ☐ Deploy: supabase functions deploy send-email
  ☐ Testar endpoint

OPÇÃO C: Railway
────────────────
  ☐ Criar conta Railway (https://railway.app)
  ☐ Conectar GitHub
  ☐ Criar novo projeto
  ☐ Selecionar repositório
  ☐ Configurar variáveis de ambiente
  ☐ Deploy automático
  ☐ Testar endpoint

OPÇÃO D: Heroku (Legado)
────────────────────────
  ☐ Criar conta Heroku
  ☐ Instalar CLI: heroku login
  ☐ Criar app: heroku create seu-app
  ☐ Configurar vars: heroku config:set RESEND_API_KEY=...
  ☐ Deploy: git push heroku main
  ☐ Testar endpoint

═════════════════════════════════════════════════════════════════════════════

FASE 3: CONFIGURAÇÃO EM PRODUÇÃO
═════════════════════════════════════════════════════════════════════════════

Variáveis de Ambiente:
  ☐ RESEND_API_KEY (ou SENDGRID_API_KEY)
  ☐ EMAIL_FROM
  ☐ SUPABASE_URL
  ☐ SUPABASE_ANON_KEY

Domínio Customizado (Opcional mas recomendado):
  ☐ Registrar domínio
  ☐ Configurar DNS em registrador
  ☐ Verificar domínio em Resend (se usando)
  ☐ Adicionar registros SPF/DKIM/DMARC (melhora entrega)
  ☐ Testar entrega (usar MXToolbox)

Monitoramento:
  ☐ Configurar logs do serviço
  ☐ Monitorar taxa de erro
  ☐ Verificar quota de emails (se houver limite)
  ☐ Configurar alertas se necessário

═════════════════════════════════════════════════════════════════════════════

FASE 4: TESTE EM PRODUÇÃO
═════════════════════════════════════════════════════════════════════════════

Teste de Fluxo Completo:
  ☐ Abrir app em produção
  ☐ Criar conta com email real
  ☐ Verificar email na caixa de entrada
  ☐ Verificar se link está correto
  ☐ Clicar no link de confirmação
  ☐ Verificar se foi redirecionado
  ☐ Fazer logout
  ☐ Fazer login
  ☐ Verificar se recebeu novo email
  ☐ Testar com múltiplos emails
  ☐ Testar com domínios diferentes

Teste de Edge Cases:
  ☐ Tentar confirmar token expirado
  ☐ Tentar confirmar token inválido
  ☐ Reenviar código e confirmar novo
  ☐ Testar com email com caracteres especiais
  ☐ Testar criação de conta simultânea
  ☐ Verificar taxa de entrega

Performance:
  ☐ Testar com múltiplas requisições
  ☐ Verificar tempo de resposta
  ☐ Monitorar uso de recursos
  ☐ Verificar logs de erro

═════════════════════════════════════════════════════════════════════════════

FASE 5: MANUTENÇÃO E LIMPEZA
═════════════════════════════════════════════════════════════════════════════

Limpeza de Dados:
  ☐ Criar job para limpar tokens expirados
  ☐ Executar SQL de limpeza periodicamente:
    DELETE FROM email_confirmations 
    WHERE expires_at < now() AND confirmed = true
    AND created_at < now() - interval '7 days';
  ☐ Monitorar crescimento da tabela

Monitoramento Contínuo:
  ☐ Verificar dashboard de emails
  ☐ Monitorar taxa de entrega
  ☐ Verificar bounces/complaints
  ☐ Revisar logs de erro semanalmente

Backups:
  ☐ Configurar backup do Supabase
  ☐ Testar restauração (opcional)
  ☐ Manter histórico de configs

═════════════════════════════════════════════════════════════════════════════

FASE 6: CUSTOMIZAÇÕES OPCIONAIS
═════════════════════════════════════════════════════════════════════════════

Melhorias sugeridas:
  ☐ Personalizar template de email
  ☐ Adicionar logos/branding
  ☐ Suporte multilíngue
  ☐ Dark mode no email
  ☐ Rate limiting
  ☐ 2FA com email
  ☐ Webhooks de rastreamento
  ☐ Dashboard de analytics
  ☐ Resend automático de código

═════════════════════════════════════════════════════════════════════════════

FASE 7: DOCUMENTAÇÃO
═════════════════════════════════════════════════════════════════════════════

  ☐ Revisar EMAIL-CONFIRMATION.md
  ☐ Revisar DEPLOY-GUIDE.md
  ☐ Revisar TESTING.md
  ☐ Documentar variáveis de ambiente
  ☐ Documentar procedimento de deploy
  ☐ Documentar procedimento de rollback
  ☐ Criar SOP (Standard Operating Procedure)
  ☐ Treinar equipe

═════════════════════════════════════════════════════════════════════════════

PHASE 8: SEGURANÇA
═════════════════════════════════════════════════════════════════════════════

  ☐ NUNCA commitir .env com credenciais
  ☐ SEMPRE usar variáveis de ambiente
  ☐ Verificar se tokens não aparecem em logs
  ☐ Verificar permissões de banco de dados
  ☐ Usar HTTPS em produção
  ☐ Configurar CORS adequadamente
  ☐ Rate limiting ativado
  ☐ Validação de entrada (emails)
  ☐ SQL injection prevention (Supabase cuida disso)
  ☐ Manter dependências atualizadas

═════════════════════════════════════════════════════════════════════════════

RESUMO DE STATUS
═════════════════════════════════════════════════════════════════════════════

Contagem de Arquivos:
  Total modificados: 2 (app.js, supabase_setup.sql)
  Total criados: 15 (código + docs)
  Total linhas de código: ~500
  Total linhas de documentação: ~1000

Funcionalidades:
  ✅ Email confirmation em signup
  ✅ Email confirmation em login
  ✅ Tokens com expiração
  ✅ Validação completa
  ✅ Fallback para OTP
  ✅ 3 opções de email service
  ✅ 6 plataformas de deploy
  ✅ Documentação completa

Tempo estimado:
  Local: 10 minutos
  Deploy: 10 minutos
  Total: 20 minutos

═════════════════════════════════════════════════════════════════════════════

PRÓXIMOS PASSOS
═════════════════════════════════════════════════════════════════════════════

1. Escolher plataforma de deploy (Vercel recomendado)
2. Seguir guia específico (DEPLOY-GUIDE.md ou RESEND-SETUP.md)
3. Configurar variáveis de ambiente
4. Executar SQL no Supabase
5. Deploy
6. Testar
7. Comemorar! 🎉

═════════════════════════════════════════════════════════════════════════════

Need help? Read:
  - EMAIL-CONFIRMATION.md (documentação técnica)
  - DEPLOY-GUIDE.md (deploy em produção)
  - TESTING.md (como testar)
  - Código comentado em app.js

Boa sorte! 🚀

EOF

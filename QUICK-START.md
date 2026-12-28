╔═══════════════════════════════════════════════════════════════════════════╗
║                     🚀 GUIA RÁPIDO DE INÍCIO                             ║
║                                                                           ║
║          KryptaMsg - Sistema de Confirmação de Email                     ║
╚═══════════════════════════════════════════════════════════════════════════╝


┌───────────────────────────────────────────────────────────────────────────┐
│ ⏱️  5 MINUTOS - Começar Localmente                                        │
└───────────────────────────────────────────────────────────────────────────┘

1️⃣  INSTALAR DEPENDÊNCIAS
   $ npm install

2️⃣  CRIAR ARQUIVO .env
   $ cp .env.example .env

3️⃣  EDITAR .env COM SUAS CREDENCIAIS
   # Opção A: Usar Resend (recomendado - gratuito)
   RESEND_API_KEY=sk_live_seu_chave_aqui
   EMAIL_FROM=noreply@kryptamsg.com
   
   # Opção B: Usar Gmail
   EMAIL_HOST=smtp.gmail.com
   EMAIL_PORT=587
   EMAIL_USER=seu-email@gmail.com
   EMAIL_PASSWORD=sua-app-password

4️⃣  EXECUTAR SQL NO SUPABASE
   Dashboard > SQL Editor > Copiar e colar supabase_setup.sql

5️⃣  INICIAR O SERVIÇO
   $ npm start

6️⃣  TESTAR
   Abra: http://localhost/index.html
   Crie uma conta
   Verifique o email


┌───────────────────────────────────────────────────────────────────────────┐
│ 🌍 10 MINUTOS - Deploy em Produção (Vercel)                              │
└───────────────────────────────────────────────────────────────────────────┘

1️⃣  IR PARA RESEND.COM
   https://resend.com
   Criar conta grátis
   Copiar API Key

2️⃣  IR PARA VERCEL.COM
   https://vercel.com
   Conectar GitHub
   Importar repositório KryptaMsg

3️⃣  CONFIGURAR VARIÁVEIS
   RESEND_API_KEY=sk_live_...
   EMAIL_FROM=noreply@kryptamsg.com

4️⃣  DEPLOY
   Vercel faz automaticamente!

5️⃣  TESTAR
   Usar URL fornecida por Vercel


┌───────────────────────────────────────────────────────────────────────────┐
│ 🗂️  MAPA DE ARQUIVOS                                                     │
└───────────────────────────────────────────────────────────────────────────┘

COMEÇAR AQUI:
  → README-EMAIL.md ...................... Visão geral (este arquivo)
  → EMAIL-CONFIRMATION.md ................ Documentação técnica
  → RESEND-SETUP.md ...................... Setup rápido Resend

DESENVOLVIMENTO:
  → app.js .............................. Código principal
  → email-service.js .................... Backend para enviar emails
  → package.json ........................ Dependências

BANCO DE DADOS:
  → supabase_setup.sql .................. SQL para executar

DEPLOY:
  → DEPLOY-GUIDE.md ..................... Guias de deploy (6 plataformas)
  → vercel.json ......................... Configuração Vercel
  → .env.example ........................ Template de variáveis

TESTES:
  → TESTING.md .......................... Instruções de teste

CONFIGURAÇÃO:
  → .env.example ........................ Variáveis de ambiente
  → .gitignore .......................... Arquivos ignorar no git


┌───────────────────────────────────────────────────────────────────────────┐
│ 🔧 ESCOLHER SERVIÇO DE EMAIL                                            │
└───────────────────────────────────────────────────────────────────────────┘

RESEND ⭐⭐⭐⭐⭐ RECOMENDADO
├─ Simplicidade: ⭐⭐⭐⭐⭐
├─ Custo: Gratuito até 100/dia
├─ Setup: 2 minutos
└─ Tutorial: RESEND-SETUP.md

GMAIL ⭐⭐⭐⭐
├─ Simplicidade: ⭐⭐⭐
├─ Custo: Gratuito
├─ Setup: 5 minutos
└─ Requer: App password

SENDGRID ⭐⭐⭐⭐
├─ Simplicidade: ⭐⭐⭐
├─ Custo: Gratuito até 100/dia
├─ Setup: 3 minutos
└─ Profissional: Sim

MAILGUN ⭐⭐⭐
├─ Simplicidade: ⭐⭐
├─ Custo: Gratuito até 100/mês
├─ Setup: 5 minutos
└─ Profissional: Sim

SMTP CUSTOMIZADO ⭐⭐⭐
├─ Simplicidade: ⭐
├─ Custo: Depende do seu servidor
├─ Setup: 10 minutos
└─ Flexível: Sim


┌───────────────────────────────────────────────────────────────────────────┐
│ 🚀 ESCOLHER PLATAFORMA DE DEPLOY                                         │
└───────────────────────────────────────────────────────────────────────────┘

VERCEL + RESEND ⭐⭐⭐⭐⭐ MELHOR
├─ Tempo: 5 minutos
├─ Custo: Gratuito
├─ Facilidade: Máxima
└─ Recomendado: Sim

SUPABASE EDGE FUNCTIONS ⭐⭐⭐⭐
├─ Tempo: 3 minutos
├─ Custo: Incluído
├─ Facilidade: Alta
└─ Integração: Perfeita

RAILWAY ⭐⭐⭐⭐
├─ Tempo: 10 minutos
├─ Custo: Pago (~$5/mês)
├─ Facilidade: Alta
└─ Confiável: Sim

HEROKU ⭐⭐⭐
├─ Tempo: 15 minutos
├─ Custo: Pago (~$7/mês)
├─ Facilidade: Média
└─ Legado: Sim

AWS LAMBDA ⭐⭐⭐
├─ Tempo: 30 minutos
├─ Custo: Pago (~$1/mês)
├─ Facilidade: Baixa
└─ Escalável: Muito

CLOUDFLARE WORKERS ⭐⭐⭐⭐
├─ Tempo: 10 minutos
├─ Custo: Gratuito/Pago
├─ Facilidade: Média
└─ Performance: Ultra


┌───────────────────────────────────────────────────────────────────────────┐
│ 🧪 TESTAR                                                                │
└───────────────────────────────────────────────────────────────────────────┘

TESTE SIMPLES (curl):
  curl -X POST http://localhost:3000/api/send-email \
    -H "Content-Type: application/json" \
    -d '{
      "to":"seu-email@example.com",
      "subject":"Teste",
      "html":"<p>Teste</p>"
    }'

TESTE DE FLUXO:
  1. npm start
  2. Abrir http://localhost/index.html
  3. Criar conta
  4. Verificar email
  5. Clicar link
  6. Fazer login
  7. Pronto!

TESTE COM POSTMAN:
  Importar: TESTING.md > Seção Postman


┌───────────────────────────────────────────────────────────────────────────┐
│ 🆘 HELP                                                                  │
└───────────────────────────────────────────────────────────────────────────┘

Encontrou um problema?

"Emails não chegam"
  → Ver TESTING.md > Troubleshooting
  → Verificar .env
  → Testar com curl

"Qual serviço de email usar?"
  → Resend é mais fácil (RESEND-SETUP.md)
  → Gmail é gratuito
  → Qual plataforma usar?
     → Vercel + Resend (recomendado)
     → Ou Supabase Functions (integrado)

"Como fazer deploy?"
  → DEPLOY-GUIDE.md tem 6 opções
  → Vercel é mais fácil
  → Supabase é mais integrado

"Preciso customizar?"
  → Código está comentado em app.js
  → Documentação em EMAIL-CONFIRMATION.md
  → Exemplos em RESEND-SETUP.md


┌───────────────────────────────────────────────────────────────────────────┐
│ ✨ O QUE FOI IMPLEMENTADO                                               │
└───────────────────────────────────────────────────────────────────────────┘

✅ Email de confirmação ao CRIAR CONTA
✅ Email de confirmação em CADA LOGIN
✅ Links com 24 horas de validade
✅ Tokens únicos e seguros
✅ Validação completa
✅ Integração com Supabase Auth
✅ Suporte a múltiplos provedores
✅ Fallback automático para OTP
✅ Documentação completa
✅ Exemplos funcionais
✅ Pronto para produção


┌───────────────────────────────────────────────────────────────────────────┐
│ 📚 LEITURA RECOMENDADA (NA ORDEM)                                       │
└───────────────────────────────────────────────────────────────────────────┘

1. Este arquivo (QUICK-START.md)
2. README-EMAIL.md (visão geral completa)
3. RESEND-SETUP.md (se usar Resend)
4. DEPLOY-GUIDE.md (para produção)
5. TESTING.md (para testar)
6. EMAIL-CONFIRMATION.md (detalhes técnicos)


┌───────────────────────────────────────────────────────────────────────────┐
│ 🎯 FLUXO DO USUÁRIO                                                     │
└───────────────────────────────────────────────────────────────────────────┘

CRIAR CONTA:
  1. Preenche nome e email
  2. Recebe OTP por email
  3. Recebe email com link de confirmação
  4. Insere código OTP
  5. Clica link no email
  6. Conta ativada ✅

LOGIN:
  1. Insere email
  2. Recebe OTP por email
  3. Recebe email com link de confirmação
  4. Insere código OTP
  5. Clica link (opcional, melhora segurança)
  6. Acessa app ✅


┌───────────────────────────────────────────────────────────────────────────┐
│ 🎉 PRÓXIMOS PASSOS                                                      │
└───────────────────────────────────────────────────────────────────────────┘

IMEDIATO (agora):
  [ ] Ler este arquivo
  [ ] Ler README-EMAIL.md
  [ ] Instalar dependências (npm install)
  [ ] Configurar .env

PRÓXIMA HORA:
  [ ] Executar SQL no Supabase
  [ ] Iniciar serviço (npm start)
  [ ] Testar localmente

HOJE (ou em breve):
  [ ] Escolher serviço de email
  [ ] Escolher plataforma de deploy
  [ ] Fazer deploy
  [ ] Testar em produção
  [ ] Celebrar! 🎉


╔═══════════════════════════════════════════════════════════════════════════╗
║                                                                           ║
║            Pronto? Comece lendo EMAIL-CONFIRMATION.md                    ║
║                                                                           ║
║                       Boa sorte! 🚀                                       ║
║                                                                           ║
╚═══════════════════════════════════════════════════════════════════════════╝

# KryptaMsg - Sistema de Confirmação de Email

## Visão Geral

Este sistema implementa confirmação de email em dois momentos:
1. **Ao criar conta**: Envia um link de confirmação
2. **Em cada login**: Envia um link de confirmação

## Como Funciona

### Fluxo de Criação de Conta
1. Usuário clica em "Criar conta" e preenche nome e email
2. Sistema envia código OTP (via Supabase Auth) + email de confirmação
3. Usuário insere o código OTP
4. Email de confirmação é armazenado como "pendente"
5. Usuário clica no link de confirmação recebido por email
6. Conta é ativada e perfil é criado

### Fluxo de Login
1. Usuário insere email
2. Sistema envia código OTP + email de confirmação de login
3. Usuário insere o código OTP
4. Se email foi confirmado, sessão é estabelecida
5. Email de confirmação de login também é enviado

## Arquivos Modificados e Criados

### Arquivos Modificados:

1. **supabase_setup.sql**
   - Adicionada tabela `email_confirmations` para rastrear confirmações de email
   - Índices para performance em buscas por token e expiração

2. **app.js**
   - Adicionada função `generateConfirmationToken()` para criar tokens únicos
   - Adicionada função `sendConfirmationEmail()` para enviar emails com link
   - Atualizada função `sendEmailCode()` para enviar email além do OTP
   - Adicionada função `handleEmailConfirmation()` para processar links de confirmação
   - Atualizada função `initialize()` para verificar confirmação ao carregar

### Arquivos Criados:

1. **email-service.js** (Node.js/Express)
   - Backend para enviar emails
   - Usa nodemailer
   - Rota POST /api/send-email

2. **supabase-send-email.ts** (Supabase Edge Function)
   - Alternativa usando Deno e Supabase
   - Integrado com Resend ou SendGrid
   - Deploy com `supabase functions deploy send-email`

3. **package.json**
   - Dependências para o email-service

## Setup e Instalação

### Opção 1: Usando Email Service (Node.js)

#### 1. Configurar o Supabase
```sql
-- Execute em seu Supabase SQL Editor
-- Ver conteúdo de supabase_setup.sql
```

#### 2. Instalar dependências
```bash
npm install
```

#### 3. Configurar variáveis de ambiente
Crie um arquivo `.env`:
```env
EMAIL_HOST=smtp.seuProvedor.com
EMAIL_PORT=587
EMAIL_USER=seu-email@seudominio.com
EMAIL_PASSWORD=sua-senha-de-app
EMAIL_FROM=noreply@kryptamsg.com
PORT=3000
```

#### 4. Iniciar o serviço de email
```bash
npm start
# ou para desenvolvimento com live reload
npm run dev
```

#### 5. Atualizar app.js
Certifique-se de que a URL do endpoint está correta:
```javascript
const response = await fetch('/api/send-email', {
  // ou
  // const response = await fetch('http://localhost:3000/api/send-email', {
```

### Opção 2: Usando Supabase Edge Functions

#### 1. Setup do Supabase CLI
```bash
npm install -g supabase
supabase init
```

#### 2. Criar a função
```bash
mkdir -p supabase/functions/send-email
cp supabase-send-email.ts supabase/functions/send-email/index.ts
```

#### 3. Configurar variáveis de ambiente no Supabase
No painel do Supabase:
- Settings > Edge Functions
- Adicione:
  - `SENDGRID_API_KEY` ou `RESEND_API_KEY`
  - `EMAIL_FROM`

#### 4. Deploy
```bash
supabase functions deploy send-email
```

#### 5. Atualizar app.js
```javascript
const response = await fetch(
  `${SUPABASE_URL}/functions/v1/send-email`,
  {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${supabaseClient.auth.session()?.access_token}`
    },
    body: JSON.stringify(emailData)
  }
);
```

### Opção 3: Usar Resend (Recomendado)

Resend é um serviço especialmente feito para enviar emails com NodeJS/Edge Functions.

```bash
npm install resend
```

Atualizar `email-service.js`:
```javascript
const { Resend } = require('resend');
const resend = new Resend(process.env.RESEND_API_KEY);

app.post('/api/send-email', async (req, res) => {
  try {
    const { to, subject, html } = req.body;
    
    const result = await resend.emails.send({
      from: process.env.EMAIL_FROM || 'noreply@kryptamsg.com',
      to,
      subject,
      html,
    });
    
    res.json({ success: true, messageId: result.data.id });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
```

## Variáveis de Ambiente

| Variável | Descrição | Obrigatória |
|----------|-----------|-----------|
| `EMAIL_HOST` | Host SMTP | Sim (se usar nodemailer) |
| `EMAIL_PORT` | Porta SMTP | Sim (se usar nodemailer) |
| `EMAIL_USER` | Usuário SMTP | Sim (se usar nodemailer) |
| `EMAIL_PASSWORD` | Senha SMTP/API Key | Sim |
| `EMAIL_FROM` | Email de origem | Sim |
| `SUPABASE_URL` | URL do projeto Supabase | Sim |
| `SUPABASE_ANON_KEY` | Chave pública do Supabase | Sim |
| `SENDGRID_API_KEY` ou `RESEND_API_KEY` | API Key do serviço de email | Sim (Edge Functions) |

## Personalização de Emails

Os emails são personalizados no app.js, função `sendConfirmationEmail()`:

```javascript
const emailData = {
  to: email,
  subject: purpose === 'signup' ? 'Confirme seu e-mail - KryptaMsg' : 'Confirme seu login - KryptaMsg',
  html: `<!-- HTML aqui -->` // Customize o template aqui
};
```

Você pode modificar:
- Assunto do email
- Corpo do HTML
- Estilo do email
- Tempo de expiração (EMAIL_CONFIRMATION_TIMEOUT)

## Tempo de Expiração

O padrão é 24 horas, definido em `app.js`:

```javascript
const EMAIL_CONFIRMATION_TIMEOUT = 24 * 60 * 60 * 1000; // 24 horas
```

Para mudar, altere o valor em milissegundos.

## Troubleshooting

### "Email service unavailable"
- Verifique se o serviço de email está rodando
- Verifique conectividade com o servidor SMTP
- Revise os logs do email-service

### Emails não recebidos
- Verifique pasta de spam/lixo
- Confirme credenciais SMTP
- Verifique se o email foi registrado na tabela `email_confirmations`

### Token inválido ou expirado
- O token tem 24 horas de validade
- O usuário pode solicitar novo código para receber novo email
- Os tokens são únicos por email

### Erro de CORS
- Se usar endpoint externo, configure CORS adequadamente
- Para Edge Functions do Supabase, isso é automático

## Segurança

- Tokens são gerados com 32 caracteres aleatórios
- Links têm validade de 24 horas
- Tokens são únicos por email/propósito
- Confirmação é armazenada no banco de dados
- Senhas SMTP/API Keys devem estar em variáveis de ambiente
- Nunca commitir credenciais no git

## Testing

Para testar localmente:

```bash
# 1. Iniciar o serviço de email
npm start

# 2. Iniciar o app KryptaMsg localmente
# (abrir index.html no navegador)

# 3. Verificar os emails gerados
# - Consultar tabela email_confirmations no Supabase
# - Verificar logs do email-service

# 4. Usar um serviço como MailHog para desenvolver
# - npm install -g mailhog
# - Configure EMAIL_HOST=localhost, EMAIL_PORT=1025
```

## Próximas Implementações Sugeridas

1. **Email em HTML templates**: Usar template engines como EJS ou Handlebars
2. **Rate limiting**: Limitar quantidade de emails por IP/email
3. **Resend de códigos**: Permitir reenvio de emails com limite
4. **Webhooks**: Rastrear bounces e reclamações de spam
5. **Analytics**: Monitorar taxa de confirmação de emails
6. **Multilíngue**: Suporte para múltiplos idiomas nos emails
7. **Dark mode emails**: Versão do template para dark mode

## Suporte

Para dúvidas ou problemas, consulte:
- Documentação do Supabase: https://supabase.com/docs
- Resend: https://resend.com/docs
- Nodemailer: https://nodemailer.com/

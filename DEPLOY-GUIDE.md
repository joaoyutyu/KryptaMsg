# Guia de Deploy - Sistema de Confirmação de Email KryptaMsg

## Opções de Deploy

### 1. **Vercel + Resend** (Recomendado - Mais Fácil)

Vercel é otimizado para funções serverless e Resend é o melhor para enviar emails.

#### Passos:

1. **Criar conta no Vercel**
   - Acessar https://vercel.com
   - Fazer login com GitHub/GitLab/Bitbucket

2. **Criar conta no Resend**
   - Acessar https://resend.com
   - Obter API Key

3. **Fazer fork/push do repositório para GitHub**
   ```bash
   git init
   git add .
   git commit -m "Add email confirmation system"
   git remote add origin https://github.com/seu-usuario/KryptaMsg.git
   git push -u origin main
   ```

4. **Criar arquivo `api/send-email.js` para Vercel**
   ```javascript
   import { Resend } from 'resend';

   const resend = new Resend(process.env.RESEND_API_KEY);

   export default async function handler(req, res) {
     if (req.method !== 'POST') {
       return res.status(405).json({ error: 'Method not allowed' });
     }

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
   }
   ```

5. **Atualizar `app.js`**
   ```javascript
   const EMAIL_API_URL = process.env.NODE_ENV === 'production' 
     ? 'https://seu-domain.vercel.app/api/send-email'
     : '/api/send-email';

   // Usar EMAIL_API_URL em sendConfirmationEmail()
   const response = await fetch(EMAIL_API_URL, {
     method: 'POST',
     headers: { 'Content-Type': 'application/json' },
     body: JSON.stringify(emailData)
   });
   ```

6. **Deploy no Vercel**
   ```bash
   npm install -g vercel
   vercel
   # Responder às perguntas
   # Adicionar variáveis de ambiente:
   # - RESEND_API_KEY
   # - EMAIL_FROM
   ```

---

### 2. **Supabase Edge Functions** (Integrado)

A forma mais integrada com seu projeto Supabase.

#### Passos:

1. **Instalar CLI do Supabase**
   ```bash
   npm install -g supabase
   cd seu-projeto
   supabase init
   ```

2. **Criar função Edge**
   ```bash
   mkdir -p supabase/functions/send-email
   touch supabase/functions/send-email/index.ts
   ```

3. **Copiar código da função**
   - Usar conteúdo de `supabase-send-email.ts`
   - Ou criar novo com seu serviço de email

4. **Configurar variáveis de ambiente no Supabase**
   - Ir para: Project Settings > Edge Functions > Environment
   - Adicionar:
     ```
     RESEND_API_KEY=sk_live_xxxxx
     EMAIL_FROM=noreply@kryptamsg.com
     ```

5. **Deploy**
   ```bash
   supabase functions deploy send-email
   ```

6. **Atualizar `app.js`**
   ```javascript
   async function sendConfirmationEmail(email, purpose, name = null) {
     // ... geração de token ...
     
     const emailData = {
       to: email,
       subject: purpose === 'signup' ? 'Confirme seu e-mail - KryptaMsg' : 'Confirme seu login - KryptaMsg',
       html: `<!-- template aqui -->`
     };
     
     try {
       const session = await supabaseClient.auth.getSession();
       const response = await fetch(
         `${SUPABASE_URL}/functions/v1/send-email`,
         {
           method: 'POST',
           headers: {
             'Content-Type': 'application/json',
             'Authorization': `Bearer ${session.data.session?.access_token || 'anon'}`
           },
           body: JSON.stringify(emailData)
         }
       );
       
       if (!response.ok) {
         throw new Error('Email service error');
       }
     } catch (error) {
       console.warn('Could not send confirmation email:', error.message);
     }
   }
   ```

---

### 3. **Railway** (Simples + Fácil)

Railway é excelente para aplicações Node.js.

#### Passos:

1. **Criar conta no Railway**
   - Acessar https://railway.app
   - Fazer login com GitHub

2. **Fazer fork do repositório**

3. **Criar novo projeto no Railway**
   - Conectar GitHub
   - Selecionar repositório
   - Configurar variáveis de ambiente

4. **Adicionar serviço de email**
   - Option A: Resend (recomendado)
     - `RESEND_API_KEY`
     - `EMAIL_FROM`
   - Option B: SendGrid
     - `SENDGRID_API_KEY`
   - Option C: SMTP genérico
     - `EMAIL_HOST`
     - `EMAIL_PORT`
     - `EMAIL_USER`
     - `EMAIL_PASSWORD`

5. **Configurar variáveis de ambiente**
   ```
   NODE_ENV=production
   RESEND_API_KEY=sk_live_xxxxx
   EMAIL_FROM=noreply@kryptamsg.com
   ```

6. **Railway fará deploy automaticamente**
   - A cada push para main, deploya automaticamente

7. **Obter URL do seu app**
   - Será fornecida por Railway
   - Usar em `app.js` para o endpoint

---

### 4. **Heroku** (Clássico)

Heroku ainda funciona, mas cobrado agora.

#### Passos:

1. **Instalar Heroku CLI**
   ```bash
   curl https://cli-assets.heroku.com/install.sh | sh
   ```

2. **Login e criar app**
   ```bash
   heroku login
   heroku create seu-app-name
   ```

3. **Adicionar variáveis de ambiente**
   ```bash
   heroku config:set RESEND_API_KEY=sk_live_xxxxx
   heroku config:set EMAIL_FROM=noreply@kryptamsg.com
   ```

4. **Deploy**
   ```bash
   git push heroku main
   ```

5. **Ver logs**
   ```bash
   heroku logs --tail
   ```

---

### 5. **AWS Lambda + SES** (Enterprise)

Para aplicações de grande escala.

#### Passos:

1. **Criar função Lambda**
   - AWS Console > Lambda > Create Function
   - Runtime: Node.js 18.x
   - Handler: `index.handler`

2. **Adicionar código**
   ```javascript
   const AWS = require('aws-sdk');
   const ses = new AWS.SES({ region: 'us-east-1' });

   exports.handler = async (event) => {
     const { to, subject, html } = JSON.parse(event.body);

     const params = {
       Source: process.env.EMAIL_FROM,
       Destination: { ToAddresses: [to] },
       Message: {
         Subject: { Data: subject },
         Body: { Html: { Data: html } }
       }
     };

     try {
       await ses.sendEmail(params).promise();
       return {
         statusCode: 200,
         body: JSON.stringify({ success: true })
       };
     } catch (error) {
       return {
         statusCode: 500,
         body: JSON.stringify({ error: error.message })
       };
     }
   };
   ```

3. **Configurar API Gateway**
   - Criar endpoint HTTP POST
   - Integrar com Lambda

4. **Configurar SES**
   - Verificar domínio
   - Aumentar quota de envio

---

### 6. **Cloudflare Workers** (Muito Rápido)

Deploy ultra-rápido em edge global.

#### Passos:

1. **Instalar Wrangler**
   ```bash
   npm install -g wrangler
   wrangler login
   ```

2. **Criar worker**
   ```bash
   wrangler generate send-email-worker
   cd send-email-worker
   ```

3. **Adicionar código em `index.ts`**
   ```typescript
   import { Resend } from 'npm:resend@latest';

   export interface Env {
     RESEND_API_KEY: string;
     EMAIL_FROM: string;
   }

   export default {
     async fetch(request: Request, env: Env) {
       if (request.method !== 'POST') {
         return new Response('Method not allowed', { status: 405 });
       }

       const { to, subject, html } = await request.json();

       const resend = new Resend(env.RESEND_API_KEY);

       const result = await resend.emails.send({
         from: env.EMAIL_FROM,
         to,
         subject,
         html,
       });

       return new Response(JSON.stringify({ success: true, id: result.data?.id }), {
         headers: { 'Content-Type': 'application/json' }
       });
     },
   };
   ```

4. **Deploy**
   ```bash
   wrangler publish
   ```

---

## Comparação de Plataformas

| Plataforma | Facilidade | Custo | Escalabilidade | Recomendado Para |
|-----------|----------|-------|--------------|-----------------|
| **Vercel** | ⭐⭐⭐⭐⭐ | Gratuito/Pago | ⭐⭐⭐⭐⭐ | **Iniciantes** |
| **Supabase Functions** | ⭐⭐⭐⭐ | Incluído | ⭐⭐⭐⭐ | **Integração máxima** |
| **Railway** | ⭐⭐⭐⭐ | Pago | ⭐⭐⭐⭐ | **Developers** |
| **Heroku** | ⭐⭐⭐ | Pago | ⭐⭐⭐⭐ | **Legado** |
| **AWS Lambda** | ⭐⭐⭐ | Pago | ⭐⭐⭐⭐⭐ | **Enterprise** |
| **Cloudflare** | ⭐⭐⭐⭐ | Gratuito/Pago | ⭐⭐⭐⭐⭐ | **Performance** |

## Checklist de Deploy

- [ ] Criar conta no serviço de email (Resend, SendGrid, etc)
- [ ] Obter API Key
- [ ] Escolher plataforma de deploy
- [ ] Configurar variáveis de ambiente
- [ ] Atualizar URL do endpoint em app.js
- [ ] Testar localmente com curl/Postman
- [ ] Deploy
- [ ] Verificar logs
- [ ] Testar fluxo completo (signup/login)
- [ ] Configurar domain customizado (opcional)

## Debug

Se emails não estão sendo enviados:

1. **Verificar logs** da plataforma
2. **Verificar banco de dados** `email_confirmations`
3. **Verificar API Key** não expirou
4. **Testar endpoint** com Postman/curl
5. **Verificar CORS** headers
6. **Verificar quota** de emails (alguns serviços têm limite)

## Próximos Passos

Após deploy:
1. Configurar domínio customizado
2. Adicionar SPF/DKIM/DMARC records
3. Monitorar taxa de entrega
4. Configurar webhooks para bounces
5. Personalizar templates de email

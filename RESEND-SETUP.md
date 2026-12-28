/**
 * Exemplo: Usando Resend como serviço de email
 * 
 * Resend é o mais fácil de usar - recomendado!
 * https://resend.com
 */

// ==========================================
// PASSO 1: Instalar Resend
// ==========================================

/*
npm install resend
*/

// ==========================================
// PASSO 2: Atualizar email-service.js
// ==========================================

const { Resend } = require('resend');
const express = require('express');

const app = express();
app.use(express.json());

const resend = new Resend(process.env.RESEND_API_KEY);

app.post('/api/send-email', async (req, res) => {
  try {
    const { to, subject, html } = req.body;

    if (!to || !subject || !html) {
      return res.status(400).json({
        error: 'Campos obrigatórios faltando: to, subject, html'
      });
    }

    // Validação básica de email
    if (!to.includes('@')) {
      return res.status(400).json({ error: 'Email inválido' });
    }

    // Enviar email com Resend
    const result = await resend.emails.send({
      from: process.env.EMAIL_FROM || 'onboarding@resend.dev',
      to,
      subject,
      html,
    });

    if (result.error) {
      throw new Error(result.error.message);
    }

    console.log(`Email enviado para ${to}: ${result.data.id}`);

    res.json({
      success: true,
      messageId: result.data.id,
    });
  } catch (error) {
    console.error('Erro ao enviar email:', error);
    res.status(500).json({
      error: 'Falha ao enviar email',
      details: error.message
    });
  }
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'resend' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`📧 Email service rodando na porta ${PORT} com Resend`);
});

// ==========================================
// PASSO 3: Configurar variáveis de ambiente
// ==========================================

/*
Criar arquivo .env:

RESEND_API_KEY=sk_live_seu_api_key_aqui
EMAIL_FROM=noreply@seudominio.com
PORT=3000
*/

// ==========================================
// PASSO 4: Obter API Key do Resend
// ==========================================

/*
1. Ir para https://resend.com
2. Criar conta (gratuito)
3. Ir para: Dashboard > API Keys
4. Copiar sua chave (começa com sk_live_ ou sk_test_)
5. Colar no .env como RESEND_API_KEY

Primeira vez:
- Versão de teste: sk_test_... (máx 100 emails/dia)
- Versão produção: sk_live_... (após verificar domínio)
*/

// ==========================================
// PASSO 5: Testar localmente
// ==========================================

/*
Terminal 1 - Iniciar serviço:
npm start

Terminal 2 - Testar com curl:
curl -X POST http://localhost:3000/api/send-email \
  -H "Content-Type: application/json" \
  -d '{
    "to": "seu-email@example.com",
    "subject": "Teste Resend",
    "html": "<h1>Olá!</h1><p>Este é um email de teste com Resend.</p>"
  }'

Resposta esperada:
{
  "success": true,
  "messageId": "12345-67890-abcde"
}
*/

// ==========================================
// PASSO 6: Deploy em Vercel (Recomendado)
// ==========================================

/*
Resend + Vercel = Combinação perfeita

1. Fazer push do código para GitHub

2. Ir para https://vercel.com
3. Importar repositório
4. Configurar variáveis de ambiente:
   - RESEND_API_KEY=sk_live_...
   - EMAIL_FROM=noreply@seudominio.com

5. Deploy automático

6. Vercel fornecerá URL tipo:
   https://seu-projeto.vercel.app

7. Atualizar em app.js:
   const EMAIL_API_URL = 'https://seu-projeto.vercel.app/api/send-email';
*/

// ==========================================
// PASSO 7: Criar rota em Vercel
// ==========================================

/*
Para Vercel, criar arquivo: api/send-email.js

```javascript
const { Resend } = require('resend');

const resend = new Resend(process.env.RESEND_API_KEY);

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { to, subject, html } = req.body;

    if (!to || !subject || !html) {
      return res.status(400).json({
        error: 'Missing required fields'
      });
    }

    const result = await resend.emails.send({
      from: process.env.EMAIL_FROM,
      to,
      subject,
      html,
    });

    res.json({
      success: true,
      messageId: result.data.id,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}
```

Vercel detectará automaticamente!
*/

// ==========================================
// PASSO 8: Variáveis de Ambiente em Vercel
// ==========================================

/*
No painel do Vercel:
1. Project Settings > Environment Variables
2. Adicionar:
   RESEND_API_KEY=sk_live_seu_chave
   EMAIL_FROM=noreply@seudominio.com
3. Redeploy

Ou via CLI:
vercel env add RESEND_API_KEY
vercel env add EMAIL_FROM
vercel redeploy --prod
*/

// ==========================================
// PASSO 9: Usar domínio customizado com Resend
// ==========================================

/*
Para melhor entrega (recomendado):

1. No Vercel, adicionar seu domínio
2. No Resend, ir para Domains
3. Adicionar seu domínio
4. Seguir instruções para adicionar registros DNS
5. Verificar DNS
6. Usar seu domínio em EMAIL_FROM

Exemplo:
EMAIL_FROM=noreply@kryptamsg.com (ao invés de Resend default)

Isso melhora a taxa de entrega!
*/

// ==========================================
// TEMPLATE DE EMAIL PERSONALIZADO COM RESEND
// ==========================================

/*
Resend oferece um editor visual, mas também permite HTML custom.

Exemplo de email bonito:
*/

const emailTemplate = (confirmationLink, name) => `
  <!DOCTYPE html>
  <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; }
        .container { max-width: 600px; margin: 0 auto; }
        .header { background: #09070F; color: white; padding: 20px; text-align: center; }
        .content { padding: 20px; background: #f5f5f5; }
        .button { background: #09070F; color: white; padding: 12px 24px; text-decoration: none; display: inline-block; border-radius: 5px; }
        .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>🔒 KryptaMsg</h1>
        </div>
        <div class="content">
          <p>Olá${name ? ' ' + name : ''},</p>
          <p>Bem-vindo ao KryptaMsg! Clique no botão abaixo para confirmar seu e-mail:</p>
          <p>
            <a href="${confirmationLink}" class="button">Confirmar E-mail</a>
          </p>
          <p>Ou copie e cole este link no navegador:</p>
          <p style="word-break: break-all; color: #666;">${confirmationLink}</p>
          <p>Este link expira em 24 horas.</p>
          <p>Se você não criou esta conta, ignore este e-mail.</p>
        </div>
        <div class="footer">
          <p>KryptaMsg &copy; 2024 - Criptografia ponta a ponta</p>
        </div>
      </div>
    </body>
  </html>
`;

// ==========================================
// USAR NO APP.JS
// ==========================================

/*
Atualizar sendConfirmationEmail() em app.js:

async function sendConfirmationEmail(email, purpose, name = null) {
  const token = generateConfirmationToken();
  const expiresAt = new Date(Date.now() + EMAIL_CONFIRMATION_TIMEOUT).toISOString();
  
  const confirmationLink = new URL(window.location.href);
  confirmationLink.searchParams.set('confirmEmail', token);
  confirmationLink.searchParams.set('purpose', purpose);
  
  const { error } = await supabaseClient
    .from('email_confirmations')
    .insert({
      email,
      token,
      purpose,
      expires_at: expiresAt,
      confirmed: false
    });
  
  if (error) throw new Error('Erro ao registrar confirmação.');
  
  const html = purpose === 'signup' 
    ? emailTemplate(confirmationLink.href, name)
    : emailTemplate(confirmationLink.href, '');
  
  const emailData = {
    to: email,
    subject: purpose === 'signup' ? 'Confirme seu e-mail - KryptaMsg' : 'Confirme seu login - KryptaMsg',
    html
  };
  
  try {
    const response = await fetch('/api/send-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(emailData)
    });
    
    if (!response.ok) {
      throw new Error('Serviço de email indisponível');
    }
  } catch (error) {
    console.warn('Could not send email:', error.message);
  }
}
*/

// ==========================================
// TROUBLESHOOTING RESEND
// ==========================================

/*
Problema: "Invalid API key"
Solução:
- Verificar se a chave está correta
- Usar sk_live_ para produção, sk_test_ para testes
- Regenerar chave se necessário

Problema: "Invalid sender"
Solução:
- Usar domínio verificado (ou onboarding@resend.dev para teste)
- Verificar EMAIL_FROM no .env
- Adicionar domínio customizado em Resend

Problema: Email não recebido
Solução:
- Verificar pasta spam
- Verificar se domínio tem SPF/DKIM (melhor entrega)
- Usar domínio verificado (não Resend default)

Problema: "Free plan limit exceeded"
Solução:
- Resend oferece limite gratuito
- Upgrade para plano pago
- Ou usar sendgrid/mailgun alternativa
*/

// ==========================================
// MONITORAMENTO E LOGS
// ==========================================

/*
Resend oferece:
- Dashboard com histórico de emails
- Analytics (entregue, aberto, clicado)
- Webhooks para eventos

Ver em: https://resend.com/emails

Configurar webhook em app.js:
- Email entregue
- Email clicado (pode usar para analytics)
- Bounce/Complaint
*/

console.log('Para mais informações, veja README.md e documentação Resend');

/**
 * Testes para o Sistema de Confirmação de Email
 * 
 * Executar com: npm test
 * Ou manualmente usando curl/Postman
 */

// ==========================================
// Testes Manuais com cURL
// ==========================================

/*
1. TESTE DE ENVIO DE EMAIL
   curl -X POST http://localhost:3000/api/send-email \
   -H "Content-Type: application/json" \
   -d '{
     "to": "seu-email@example.com",
     "subject": "Teste - Confirmação de Email",
     "html": "<h1>Teste</h1><p>Este é um email de teste.</p>"
   }'

   Resposta esperada:
   {
     "success": true,
     "messageId": "algum-id-aqui"
   }

2. TESTE DE HEALTH CHECK
   curl http://localhost:3000/health

   Resposta esperada:
   {
     "status": "ok"
   }

3. TESTE DE ERRO (sem campos obrigatórios)
   curl -X POST http://localhost:3000/api/send-email \
   -H "Content-Type: application/json" \
   -d '{}'

   Resposta esperada:
   {
     "error": "Campos obrigatórios faltando: to, subject, html"
   }
*/

// ==========================================
// Testes Automáticos (usando Jest)
// ==========================================

/*
Instalar:
npm install --save-dev jest supertest

Criar arquivo: __tests__/email-service.test.js

```javascript
const request = require('supertest');
const app = require('../email-service');

describe('Email Service API', () => {
  
  test('GET /health retorna status ok', async () => {
    const response = await request(app).get('/health');
    expect(response.status).toBe(200);
    expect(response.body.status).toBe('ok');
  });

  test('POST /api/send-email com dados válidos', async () => {
    const emailData = {
      to: 'test@example.com',
      subject: 'Test Email',
      html: '<h1>Test</h1>'
    };
    
    const response = await request(app)
      .post('/api/send-email')
      .send(emailData);
    
    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });

  test('POST /api/send-email sem campos obrigatórios', async () => {
    const response = await request(app)
      .post('/api/send-email')
      .send({});
    
    expect(response.status).toBe(400);
    expect(response.body.error).toBeDefined();
  });

  test('POST /api/send-email com email inválido', async () => {
    const response = await request(app)
      .post('/api/send-email')
      .send({
        to: 'invalid-email',
        subject: 'Test',
        html: '<p>Test</p>'
      });
    
    // Pode variar dependendo da validação
    expect(response.status).toBeGreaterThanOrEqual(400);
  });

});
```

Executar testes:
npm test
*/

// ==========================================
// Teste de Fluxo Completo
// ==========================================

/*
Checklist para testar o fluxo completo:

1. CRIAR CONTA
   [ ] Abrir http://localhost/index.html
   [ ] Clicar em "Criar conta"
   [ ] Preencher nome e email
   [ ] Verificar se recebeu email de confirmação
   [ ] Verificar se recebeu código OTP
   [ ] Inserir código OTP
   [ ] Clicar no link de confirmação no email
   [ ] Verificar se foi redirecionado
   [ ] Verificar se a conta foi criada

2. LOGIN
   [ ] Fazer logout
   [ ] Clicar em "Entrar"
   [ ] Inserir email
   [ ] Verificar se recebeu email de confirmação de login
   [ ] Verificar se recebeu código OTP
   [ ] Inserir código OTP
   [ ] Verificar se conseguiu acessar a conta

3. VERIFICAR BANCO DE DADOS
   [ ] Abrir Supabase Console
   [ ] Ir para: SQL Editor
   [ ] Executar:
       SELECT * FROM email_confirmations;
   [ ] Verificar se os registros aparecem com:
       - token (preenchido)
       - email (correto)
       - purpose (signup ou login)
       - confirmed (true após confirmar)
       - expires_at (24h no futuro)

4. VERIFICAR LOGS
   [ ] Verificar console do navegador (F12 > Console)
   [ ] Verificar logs do email-service (npm start)
   [ ] Procurar por erros ou avisos
*/

// ==========================================
// Teste com Postman
// ==========================================

/*
Collection Postman para testar:

{
  "info": {
    "name": "KryptaMsg Email Service",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "item": [
    {
      "name": "Health Check",
      "request": {
        "method": "GET",
        "url": "{{base_url}}/health"
      }
    },
    {
      "name": "Send Email",
      "request": {
        "method": "POST",
        "url": "{{base_url}}/api/send-email",
        "header": [
          {
            "key": "Content-Type",
            "value": "application/json"
          }
        ],
        "body": {
          "mode": "raw",
          "raw": "{
            \"to\": \"{{test_email}}\",
            \"subject\": \"Test Email\",
            \"html\": \"<h1>Test</h1><p>This is a test email</p>\"
          }"
        }
      }
    }
  ],
  "variable": [
    {
      "key": "base_url",
      "value": "http://localhost:3000"
    },
    {
      "key": "test_email",
      "value": "seu-email@example.com"
    }
  ]
}

Importar em: Postman > Import > Paste JSON
*/

// ==========================================
// Teste de Performance
// ==========================================

/*
Para testar performance de envio de múltiplos emails:

```bash
# Usando Apache Bench
ab -n 100 -c 10 -p email-data.json -T application/json http://localhost:3000/api/send-email

# Usando autocannon (mais detalhado)
npm install -g autocannon
autocannon -c 10 -d 30 http://localhost:3000/health
```
*/

// ==========================================
// Teste de Integração com Supabase
// ==========================================

/*
Para verificar se a integração com Supabase está funcionando:

1. Executar no Supabase SQL Editor:

   -- Ver todas as confirmações pendentes
   SELECT * FROM email_confirmations WHERE confirmed = false;

   -- Ver confirmações completadas
   SELECT * FROM email_confirmations WHERE confirmed = true;

   -- Ver confirmações expiradas
   SELECT * FROM email_confirmations WHERE expires_at < now();

   -- Limpar confirmações antigas (executar periodicamente)
   DELETE FROM email_confirmations 
   WHERE expires_at < now() OR confirmed = true AND created_at < now() - interval '7 days';

2. Verificar se emails estão sendo registrados:
   - Criar uma conta
   - Verificar se aparece em email_confirmations
   - Confirmar email
   - Verificar se confirmed = true
*/

// ==========================================
// Troubleshooting
// ==========================================

/*
Problema: Emails não estão sendo enviados
Solução:
1. Verificar se o serviço está rodando: npm start
2. Verificar logs do servidor
3. Verificar credenciais SMTP/API no .env
4. Verificar se o email está no formato correto
5. Testar com curl: curl -X POST http://localhost:3000/api/send-email ...

Problema: Erro "Invalid credentials"
Solução:
1. Verificar API Key do Resend/SendGrid
2. Verificar senha/app-password do SMTP
3. Para Gmail, gerar app-password em: https://myaccount.google.com/apppasswords
4. Verificar se o serviço está ativo/habilitado

Problema: Erro "Method not allowed"
Solução:
1. Usar POST ao invés de GET
2. Configurar headers corretos (Content-Type: application/json)
3. Verificar URL do endpoint

Problema: Tokens expirados
Solução:
1. Tokens têm 24 horas de validade
2. Usuário pode solicitar novo código para novo email
3. Para testar, pode aumentar EMAIL_CONFIRMATION_TIMEOUT em .env

Problema: CORS errors
Solução:
1. Se endpoint externo, adicionar headers CORS
2. Para Supabase Edge Functions, CORS é automático
3. Para Vercel, configurar em vercel.json
*/

console.log('Para executar os testes, veja as instruções neste arquivo.');

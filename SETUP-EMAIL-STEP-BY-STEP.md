# 🚀 Guia Passo-a-Passo: Configurar Email Confirmations

## Seu projeto KryptaMsg está 95% pronto! 🎉

Sua **tabela de banco de dados** está configurada. Agora você só precisa:
1. Escolher um serviço de email
2. Adicionar credenciais
3. Testar e fazer deploy

---

## ⏱️ Tempo Estimado: 5 minutos (com Resend)

---

## PASSO 1️⃣: Escolher Serviço de Email

### Opção A: **Resend** ⭐ (Recomendado - MAIS FÁCIL)
**Vantagens:**
- ✅ Gratuito até 100 emails/dia
- ✅ Sem configuração de domínio (usa resend.com)
- ✅ Integração super simples
- ✅ Dashboard bonito
- ✅ Excelente deliverability

**Desvantagens:**
- ❌ Apenas para transactional emails
- ❌ Domínio compartilhado (não é seu email)

**Tempo: 5 minutos**

### Opção B: Supabase Edge Functions
**Vantagens:**
- ✅ Totalmente integrado
- ✅ Funciona com Resend ou SendGrid
- ✅ Sem servidor extra para configurar
- ✅ Escala automaticamente

**Desvantagens:**
- ❌ Requer Resend/SendGrid ainda assim
- ❌ Um pouco mais complexo

**Tempo: 3 minutos**

### Opção C: SMTP (Gmail, Outlook, etc)
**Vantagens:**
- ✅ Usa email que você já tem
- ✅ Sem custos adicionais
- ✅ Funciona com qualquer provedor

**Desvantagens:**
- ❌ Mais configuração
- ❌ Pode ter problemas com autenticação 2FA
- ❌ Pior deliverability

**Tempo: 15 minutos**

---

## 🎯 OPÇÃO A: Resend (Recomendado)

### PASSO 2️⃣: Criar Conta Resend

1. Vá para: https://resend.com
2. Clique em **"Sign Up"**
3. Use seu email
4. Confirme email
5. Escolha um nome para sua organização (ex: "KryptaMsg")

### PASSO 3️⃣: Obter API Key

1. No dashboard Resend, vá para **"API Keys"**
2. Clique em **"Create API Key"**
3. Nome: "KryptaMsg Email Confirmation"
4. Copie a chave (começa com `re_`)
5. **Guarde em lugar seguro!**

### PASSO 4️⃣: Configurar no seu app

**Opção A1: Se vai usar Express Backend**

1. Abra `.env.example` em seu projeto
2. Copie para `.env` (na mesma pasta)
3. Procure por:
```env
# Resend Configuration
RESEND_API_KEY=your_resend_api_key_here
EMAIL_FROM=noreply@seuemail.com
EMAIL_SERVICE=resend
```

4. Substitua:
```env
RESEND_API_KEY=REMOVED_RESEND_KEY
EMAIL_FROM=onboarding@resend.dev  # (use este inicialmente)
EMAIL_SERVICE=resend
```

5. Salve `.env`

6. Execute:
```bash
npm install
npm start
```

7. Seu servidor estará em `http://localhost:3000`

**Opção A2: Se vai usar Supabase Edge Functions**

1. Vá para seu projeto em https://app.supabase.com
2. Na barra lateral: **Edge Functions**
3. Clique em **"Create a new function"**
4. Nome: `send-email`
5. Cole o conteúdo de `supabase-send-email.ts`
6. Substitua `your_resend_api_key_here` pela sua chave
7. Clique em **"Deploy"**
8. Copie a URL da função

### PASSO 5️⃣: Atualizar app.js

Abra `app.js` e procure pela função `sendConfirmationEmail`:

**Se vai usar Express Backend:**
```javascript
async function sendConfirmationEmail(email, purpose, name = null) {
    // Já deve estar configurado para chamar /api/send-email
    const response = await fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            to: email,
            purpose: purpose,
            name: name
        })
    });
    // ... resto do código
}
```

**Se vai usar Supabase Edge Function:**
```javascript
async function sendConfirmationEmail(email, purpose, name = null) {
    const response = await fetch('https://seu-projeto.supabase.co/functions/v1/send-email', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + supabaseClient.auth.session()?.access_token
        },
        body: JSON.stringify({
            to: email,
            purpose: purpose,
            name: name
        })
    });
    // ... resto do código
}
```

---

## ✅ PASSO 6️⃣: Testar Localmente

1. Abra seu app: `http://localhost:5500` (ou seu servidor local)
2. Clique em **"Criar Conta"**
3. Use um email real de teste
4. Digite uma senha
5. Clique em **"Criar Conta"**
6. **Verifique seu email em 30 segundos**
7. Você deve receber um email de confirmação
8. Clique no link
9. Deve retornar ao app com mensagem de sucesso

### Se não recebeu o email:

**Checklist:**
- [ ] API Key está correta?
- [ ] Email está escrito certo?
- [ ] Verificou spam/lixo eletrônico?
- [ ] Esperou pelo menos 30 segundos?
- [ ] Console.log do navegador mostra algum erro?

**Se ainda não funcionar:**
- Veja `TESTING.md` para debug detalhado

---

## 🌐 PASSO 7️⃣: Fazer Deploy

### Deploy Rápido: Vercel + Resend ⚡ (5 minutos)

1. Push seu código para GitHub:
```bash
git add .
git commit -m "Add email confirmation system"
git push
```

2. Vá para: https://vercel.com
3. Clique em **"New Project"**
4. Selecione seu repositório KryptaMsg
5. Em **Environment Variables**, adicione:
```
RESEND_API_KEY=re_sua_chave_aqui
EMAIL_FROM=onboarding@resend.dev
EMAIL_SERVICE=resend
```

6. Clique em **"Deploy"**
7. Aguarde (2-3 minutos)
8. Seu app está live! 🎉

**URL será algo como:** `https://kryptamsg-seu-username.vercel.app`

### Deploy Supabase Edge Functions:

1. Vá para seu projeto Supabase
2. **Edge Functions** na barra lateral
3. Deploy `supabase-send-email.ts`
4. Configure no dashboard

Veja `DEPLOY-GUIDE.md` para outras plataformas (Railway, Heroku, AWS, etc)

---

## 📧 PASSO 8️⃣: Testar em Produção

1. Acesse sua URL no Vercel
2. Crie nova conta
3. Receba email
4. Clique no link
5. Deve funcionar igual ao local

---

## 🎁 Bônus: Usar Domínio Próprio

Se quer que o email venha de `noreply@seudominio.com`:

1. Vá para Resend Dashboard
2. **Domains** na barra lateral
3. Adicione seu domínio
4. Siga instruções de DNS
5. Espere ~24h para propagação DNS
6. Mude `EMAIL_FROM` para seu domínio

---

## 🆘 Troubleshooting Rápido

| Problema | Solução |
|----------|---------|
| Email não chega | Verificar spam, aguardar 60s, revisar console logs |
| Erro de API | Verificar se API key está correta e .env está carregado |
| Token inválido | Certificar que link tem `token=` parameter correto |
| Supabase rejeitando | Certificar que RLS policies estão certas |

---

## ✨ Resultado Final

Depois de fazer esses passos, você terá:

✅ Usuários recebem email ao criar conta  
✅ Usuários recebem email em cada login  
✅ Link de confirmação funciona  
✅ Tokens expirão em 24 horas  
✅ Sistema funciona em produção  
✅ Falha gracefully se email cair (volta para OTP)  

---

## 📚 Documentação de Referência

- **QUICK-START.md** - Overview geral
- **EMAIL-CONFIRMATION.md** - Documentação técnica
- **DEPLOY-GUIDE.md** - Deploy em 6 plataformas
- **TESTING.md** - Debug e troubleshooting
- **RESEND-SETUP.md** - Setup Resend em detalhes

---

## 🎯 Próximo Passo

**Escolha uma das opções acima e comece!** 

A mais rápida é **Resend + Vercel = 5 minutos total** ⚡

Qualquer dúvida, consulte os arquivos de documentação ou revise os arquivos criados.

**Seu projeto está 95% pronto. Vamos acabar com isso! 🚀**

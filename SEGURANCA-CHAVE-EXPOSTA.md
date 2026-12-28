# 🚨 SEGURANÇA CRÍTICA - Chave Resend Exposta

## ⚠️ O Que Aconteceu

GitHub Secret Scanning detectou sua chave Resend foi commitada em um arquivo público. Isso é um **RISCO CRÍTICO DE SEGURANÇA**!

---

## 🔴 AÇÕES IMEDIATAS NECESSÁRIAS

### 1️⃣ Desabilitar Chave Antiga (URGENTE!)
**Sua chave antiga exposta:**
```
REMOVED_RESEND_KEY
```

**Faça isso AGORA:**
1. Vá para: https://resend.com/api-keys
2. Encontre a chave `REMOVED_RESEND_KEY`
3. Clique em **"Delete"** ou **"Disable"**
4. Confirme
5. ✅ Chave desabilitada

---

### 2️⃣ Gerar Nova Chave Resend
1. Vá para: https://resend.com/api-keys
2. Clique em **"Create API Key"**
3. Nome: "KryptaMsg Production"
4. Copie a nova chave
5. **GUARDE EM LUGAR SEGURO!**

---

### 3️⃣ Atualizar Supabase Edge Function

**Opção A: Via Supabase Dashboard (Recomendado)**
1. Vá para: https://app.supabase.com/project/opbcgspoznvflzublycf
2. Edge Functions > send-email
3. Clique em **"Settings"**
4. Em **"Secrets"**, adicione:
   ```
   RESEND_API_KEY = sua_nova_chave_aqui
   ```
5. Salve
6. Redeploy a função

**Opção B: Via CLI**
```bash
supabase secrets set RESEND_API_KEY=sua_nova_chave_aqui
supabase functions deploy send-email
```

---

### 4️⃣ Atualizar Arquivo .env Local
```bash
# Abra: .env
RESEND_API_KEY=sua_nova_chave_aqui
EMAIL_FROM=onboarding@resend.dev
EMAIL_SERVICE=resend
```

---

### 5️⃣ Remover Histórico do Git

**Se você já fez git push:**

```bash
# Opção 1: Usar git-filter-branch (cuidado!)
git filter-branch --tree-filter 'rm -f .env' HEAD

# Opção 2: Usar BFG (mais seguro)
# https://rtyley.github.io/bfg-repo-cleaner/
bfg --delete-files .env

# Force push (cuidado - pode afetar colaboradores!)
git push origin --force-all
```

**Ou no GitHub:**
1. Vá para: https://github.com/seu-usuario/KryptaMsg-main/settings
2. Encontre a chave na seção "Secret scanning"
3. Clique em **"Revoke"** ou **"Delete"**

---

## ✅ O Que Já Foi Feito

✅ Chave removida de `.env` (agora com placeholder)  
✅ Chave removida de `supabase-send-email.ts` (agora usa Deno.env.get)  
✅ `.env` está em `.gitignore`  
✅ Documento de segurança criado  

---

## 📋 Checklist de Segurança

- [ ] Desabilitar chave antiga em Resend
- [ ] Gerar nova chave Resend
- [ ] Atualizar Supabase Edge Function secrets
- [ ] Atualizar .env local
- [ ] Git commit limpo (sem credenciais)
- [ ] Git push
- [ ] Verificar GitHub Secret Scanning

---

## 🔒 Boas Práticas de Segurança

### NUNCA faça isso:
❌ Commit credenciais em código  
❌ Coloque secrets em variáveis hardcoded  
❌ Compartilhe chaves de API  
❌ Use mesma chave em múltiplos ambientes  
❌ Coloque secrets em arquivos de config  

### SEMPRE faça isso:
✅ Use variáveis de ambiente  
✅ Use `.env` local (gitignored)  
✅ Use secrets no Supabase/Vercel/Railway  
✅ Rotacione chaves regularmente  
✅ Use diferentes chaves por ambiente  
✅ Revise antes de fazer push  
✅ Monitore Secret Scanning  

---

## 🛠️ Como Usar Variáveis de Ambiente

### No Frontend (app.js)
```javascript
// ❌ NUNCA FAÇA ISSO:
const API_KEY = "re_abcdef123456";

// ✅ SEMPRE FAÇA ISSO:
// Use Edge Function que pega de variáveis de ambiente
const response = await fetch(
  'https://seu-projeto.supabase.co/functions/v1/send-email',
  { /* ... */ }
);
```

### Na Edge Function (Supabase)
```typescript
// ✅ CORRETO:
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

if (!RESEND_API_KEY) {
  throw new Error("RESEND_API_KEY não configurada!");
}
```

### Na Produção (Vercel)
1. Vá para: https://vercel.com/dashboard
2. Projeto > Settings > Environment Variables
3. Adicione:
   ```
   RESEND_API_KEY = sua_chave_segura
   ```

### Na Produção (Supabase)
1. Dashboard > Project > Settings > Secrets
2. Adicione `RESEND_API_KEY`

---

## 📊 Arquivos Atualizados

| Arquivo | Mudança | Status |
|---------|---------|--------|
| `.env` | Removida chave | ✅ Seguro |
| `supabase-send-email.ts` | Usa variáveis de ambiente | ✅ Seguro |
| `.env.example` | Apenas placeholders | ✅ Seguro |
| `app.js` | Sem credenciais | ✅ Seguro |
| `.gitignore` | `.env` incluído | ✅ Seguro |

---

## 🚨 Próximos Commits

Seus próximos commits devem ser **SEM credenciais**:

```bash
# Verificar se há credenciais
grep -r "re_" .
grep -r "RESEND_API_KEY" .

# Se limpo, fazer commit
git add -A
git commit -m "Security: Remove exposed API keys from repository"
git push

# GitHub Secret Scanning deve detectar como "resolved"
```

---

## 📞 Referências

- **GitHub Secret Scanning**: https://docs.github.com/en/code-security/secret-scanning
- **Resend Security**: https://resend.com/docs/security
- **Supabase Secrets**: https://supabase.com/docs/guides/functions/secrets
- **Environment Variables Best Practices**: https://12factor.net/config

---

## ⏱️ Prazos

- **IMEDIATO (Agora)**: Desabilitar chave antiga
- **5 minutos**: Gerar nova chave
- **10 minutos**: Atualizar Supabase
- **15 minutos**: Fazer clean commit e push
- **24h**: GitHub Secret Scanning detecta como resolved

---

## ✨ Status Final

```
Chave Antiga:      🚫 EXPOSTA (desabilitar agora!)
Código:            ✅ Seguro (sem credenciais)
.env:              ✅ Seguro (placeholder apenas)
Arquivos Git:      ✅ Seguro (sem secrets)
Próximo Push:      ✅ Seguro (usar nova chave)
```

---

## 🎯 Próximas Ações

1. **Desabilitar chave antiga** (1 min) ⚠️ URGENTE!
2. **Gerar nova chave** (2 min)
3. **Atualizar Supabase** (5 min)
4. **Atualizar .env** (1 min)
5. **Git commit limpo** (2 min)
6. **Git push** (1 min)
7. **Verificar GitHub** (1 min)

**Total: ~15 minutos** ⏱️

---

## 💡 Dicas

- 🔑 Teste a nova chave localmente antes de fazer push
- 🔒 Use um gerenciador de senhas para armazenar chaves
- 📝 Documente qual chave é para qual ambiente
- 🔄 Rotacione chaves a cada 3 meses
- 📊 Monitore logs para uso não autorizado

---

**IMPORTANTE**: Essa chave está comprometida. DESABILITE AGORA mesmo antes de continuar!

**Data**: 2024-12-28  
**Status**: 🚨 CRÍTICO - AÇÃO IMEDIATA NECESSÁRIA

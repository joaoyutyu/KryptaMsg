#!/bin/bash
# Script de setup rápido para sistema de confirmação de email do KryptaMsg

echo "====================================="
echo "KryptaMsg Email Confirmation Setup"
echo "====================================="
echo ""

# Verificar Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js não está instalado"
    echo "   Instale de: https://nodejs.org"
    exit 1
fi

echo "✅ Node.js encontrado: $(node --version)"

# Instalar dependências
echo ""
echo "📦 Instalando dependências..."
npm install

# Verificar Supabase CLI (opcional)
if ! command -v supabase &> /dev/null; then
    echo ""
    echo "⚠️  Supabase CLI não encontrado"
    echo "   Para usar Edge Functions, instale:"
    echo "   npm install -g supabase"
fi

# Criar arquivo .env
echo ""
echo "⚙️  Criando arquivo .env..."
if [ ! -f .env ]; then
    cat > .env << EOF
# Email Configuration
# Escolha uma opção:

# Option 1: Resend (Recomendado)
RESEND_API_KEY=sk_live_seu_api_key_aqui
EMAIL_FROM=noreply@kryptamsg.com

# Option 2: SMTP Genérico
# EMAIL_HOST=smtp.seuProvedor.com
# EMAIL_PORT=587
# EMAIL_USER=seu-email@seudominio.com
# EMAIL_PASSWORD=sua-senha

# Option 3: SendGrid
# SENDGRID_API_KEY=SG.seu_api_key_aqui

# Server
PORT=3000
NODE_ENV=development
EOF
    echo "✅ Arquivo .env criado (configure com suas credenciais)"
else
    echo "ℹ️  Arquivo .env já existe (pulando)"
fi

# Instruções
echo ""
echo "====================================="
echo "🎉 Setup Concluído!"
echo "====================================="
echo ""
echo "Próximos passos:"
echo ""
echo "1. Configure o arquivo .env com suas credenciais:"
echo "   - Resend: https://resend.com"
echo "   - SendGrid: https://sendgrid.com"
echo "   - Ou SMTP customizado"
echo ""
echo "2. Iniciar o serviço de email:"
echo "   npm start"
echo ""
echo "3. Para desenvolvimento com hot reload:"
echo "   npm run dev"
echo ""
echo "4. Atualizar SQL no Supabase:"
echo "   - Executar conteúdo de supabase_setup.sql"
echo "   - Editor SQL > Copiar e colar > Executar"
echo ""
echo "5. Testar localmente:"
echo "   - Abrir http://localhost/index.html"
echo "   - Criar conta"
echo "   - Verificar email"
echo ""
echo "📚 Documentação:"
echo "   - EMAIL-CONFIRMATION.md - Detalhes completos"
echo "   - DEPLOY-GUIDE.md - Deploy em produção"
echo ""
echo "====================================="

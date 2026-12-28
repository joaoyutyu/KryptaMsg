/**
 * Email Service para KryptaMsg
 * Envia e-mails de confirmação de conta e login
 * 
 * Este arquivo pode ser utilizado com:
 * 1. Node.js/Express como um servidor backend
 * 2. Supabase Edge Functions
 * 3. Cloudflare Workers
 * 4. AWS Lambda
 */

const nodemailer = require('nodemailer');
const express = require('express');

const app = express();
app.use(express.json());

// Configuração de variáveis de ambiente
const EMAIL_HOST = process.env.EMAIL_HOST || 'smtp.seuProvedor.com';
const EMAIL_PORT = parseInt(process.env.EMAIL_PORT || '587');
const EMAIL_USER = process.env.EMAIL_USER || 'seu-email@example.com';
const EMAIL_PASSWORD = process.env.EMAIL_PASSWORD || 'sua-senha';
const EMAIL_FROM = process.env.EMAIL_FROM || 'noreply@kryptamsg.com';

// Configurar transportador de email
const transporter = nodemailer.createTransport({
  host: EMAIL_HOST,
  port: EMAIL_PORT,
  secure: EMAIL_PORT === 465,
  auth: {
    user: EMAIL_USER,
    pass: EMAIL_PASSWORD,
  },
});

// Rota para enviar e-mail
app.post('/api/send-email', async (req, res) => {
  try {
    const { to, subject, html } = req.body;

    if (!to || !subject || !html) {
      return res.status(400).json({ error: 'Campos obrigatórios faltando: to, subject, html' });
    }

    const mailOptions = {
      from: EMAIL_FROM,
      to,
      subject,
      html,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('E-mail enviado:', info.messageId);

    res.json({ success: true, messageId: info.messageId });
  } catch (error) {
    console.error('Erro ao enviar e-mail:', error);
    res.status(500).json({ error: 'Falha ao enviar e-mail' });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Email service rodando na porta ${PORT}`);
});

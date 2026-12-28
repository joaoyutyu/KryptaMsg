import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY") || "REMOVED_RESEND_KEY";
const EMAIL_FROM = "onboarding@resend.dev";

serve(async (req) => {
  // Handle CORS
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
      },
    });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" },
    });
  }

  try {
    const body = await req.json();
    const { to, purpose, name, token, confirmationLink } = body;

    if (!to || !purpose) {
      return new Response(
        JSON.stringify({ error: "Missing required fields: to, purpose" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    // Prepare email content based on purpose
    let subject = "";
    let html = "";

    if (purpose === "signup") {
      subject = "🔐 Confirme seu Email - KryptaMsg";
      html = `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="UTF-8">
            <style>
              body { font-family: Arial, sans-serif; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background: #2563eb; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
              .content { background: #f9fafb; padding: 20px; }
              .button { background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; margin: 20px 0; }
              .footer { text-align: center; color: #666; font-size: 12px; padding: 20px; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>Bem-vindo ao KryptaMsg! 🎉</h1>
              </div>
              <div class="content">
                <p>Olá${name ? ", " + name : ""}!</p>
                <p>Obrigado por se cadastrar no KryptaMsg, o sistema seguro de mensagens.</p>
                <p>Clique no botão abaixo para confirmar seu email e ativar sua conta:</p>
                <p><a href="${confirmationLink || `https://seu-dominio.com?confirmToken=${token}`}" class="button">Confirmar Email</a></p>
                <p><strong>Ou copie este link:</strong></p>
                <p>${confirmationLink || `https://seu-dominio.com?confirmToken=${token}`}</p>
                <p>Este link expira em 24 horas.</p>
                <p>Se você não criou esta conta, ignore este email.</p>
              </div>
              <div class="footer">
                <p>&copy; 2024 KryptaMsg - Mensagens Seguras</p>
              </div>
            </div>
          </body>
        </html>
      `;
    } else if (purpose === "login") {
      subject = "🔐 Confirme seu Login - KryptaMsg";
      html = `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="UTF-8">
            <style>
              body { font-family: Arial, sans-serif; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background: #2563eb; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
              .content { background: #f9fafb; padding: 20px; }
              .button { background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; margin: 20px 0; }
              .footer { text-align: center; color: #666; font-size: 12px; padding: 20px; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>Confirme seu Login 🔒</h1>
              </div>
              <div class="content">
                <p>Olá${name ? ", " + name : ""}!</p>
                <p>Detectamos um login na sua conta KryptaMsg.</p>
                <p>Clique no botão abaixo para confirmar este login:</p>
                <p><a href="${confirmationLink || `https://seu-dominio.com?confirmToken=${token}`}" class="button">Confirmar Login</a></p>
                <p><strong>Ou copie este link:</strong></p>
                <p>${confirmationLink || `https://seu-dominio.com?confirmToken=${token}`}</p>
                <p>Este link expira em 24 horas.</p>
                <p>Se você não tentou fazer login, sua conta pode estar comprometida. Entre em contato conosco.</p>
              </div>
              <div class="footer">
                <p>&copy; 2024 KryptaMsg - Mensagens Seguras</p>
              </div>
            </div>
          </body>
        </html>
      `;
    } else {
      return new Response(
        JSON.stringify({ error: "Invalid purpose. Use 'signup' or 'login'" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    // Send email via Resend
    const resendResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: EMAIL_FROM,
        to: to,
        subject: subject,
        html: html,
      }),
    });

    if (!resendResponse.ok) {
      const error = await resendResponse.text();
      console.error("Resend API Error:", error);
      return new Response(
        JSON.stringify({ error: "Failed to send email", details: error }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }

    const result = await resendResponse.json();
    return new Response(JSON.stringify({ success: true, messageId: result.id }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
      },
    });
  } catch (error) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error", details: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
});

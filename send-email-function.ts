Deno.serve(() => new Response(
  JSON.stringify({ error: "Email endpoint disabled. Use Supabase Auth email OTP." }),
  { status: 410, headers: { "Content-Type": "application/json" } }
));

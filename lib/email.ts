export async function sendAssignmentEmail(params: {
  to: string;
  giver: string;
  receiver: string;
}): Promise<{ sent: boolean; devReceiver?: string }> {
  const key = process.env.BREVO_API_KEY;
  const fromEmail = process.env.EMAIL_FROM;
  const fromName = process.env.EMAIL_FROM_NAME || "Amigo Oculto";

  if (!key || !fromEmail) {
    if (process.env.NODE_ENV !== "production") {
      console.log(`[DEV][AmigoOculto] ${params.giver} <${params.to}> -> ${params.receiver}`);
      return { sent: false, devReceiver: params.receiver };
    }
    throw new Error(!key ? "BREVO_API_KEY não configurada." : "EMAIL_FROM não configurado.");
  }

  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": key,
      "Content-Type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify({
      sender: { name: fromName, email: fromEmail },
      to: [{ email: params.to, name: params.giver }],
      subject: "Seu amigo oculto - Casa da Vovó",
      htmlContent: `
      <div style="font-family:Arial,sans-serif;line-height:1.5;color:#2d1b12;max-width:560px;margin:0 auto;padding:24px">
        <p style="margin:0 0 8px;color:#166534;font-weight:700;letter-spacing:1px">CASA DA VOVÓ</p>
        <h1 style="margin:0 0 16px;font-size:28px">Amigo Oculto da Família</h1>
        <p>Olá, <strong>${escapeHtml(params.giver)}</strong>!</p>
        <p>Você tirou:</p>
        <p style="font-size:32px;font-weight:700;color:#166534;margin:24px 0">${escapeHtml(params.receiver)}</p>
        <p>Guarde segredo até a hora da troca na casa da vovó!</p>
      </div>
    `,
    }),
  });

  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { message?: string };
    throw new Error(data.message || "Falha ao enviar email pelo Brevo.");
  }
  return { sent: true };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

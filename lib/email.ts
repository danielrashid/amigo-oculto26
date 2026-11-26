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

  const htmlContent = `
  <div style="margin:0;padding:24px;background:#fdfbf7;font-family:Arial,sans-serif;color:#292524;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #efe5d5;border-radius:24px;overflow:hidden;">
      <div style="height:8px;background:linear-gradient(90deg,#c85a32,#f59e0b,#4a6b53);"></div>
      <div style="padding:32px 28px;text-align:center;">
        <p style="margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:2px;color:#4a6b53;text-transform:uppercase;">Casa da Vovó</p>
        <h1 style="margin:0;font-size:32px;line-height:1.2;color:#292524;font-family:Georgia,serif;">Seu Amigo Oculto chegou! 🎁</h1>
        <p style="margin:16px 0 0;font-size:16px;color:#57534e;">Olá, <strong style="color:#292524;">${escapeHtml(params.giver)}</strong>! O sorteio foi feito e temos uma missão secreta pra você.</p>
        <div style="margin:28px 0;padding:28px 20px;background:#f7f2e9;border:2px dashed #e7c9b7;border-radius:20px;">
          <p style="margin:0 0 8px;font-size:13px;color:#78716c;text-transform:uppercase;letter-spacing:1px;">Você tirou</p>
          <p style="margin:0;font-size:38px;line-height:1.1;font-weight:700;color:#c85a32;font-family:Georgia,serif;">${escapeHtml(params.receiver)}</p>
        </div>
        <p style="margin:0;font-size:15px;color:#57534e;">🤫 Guarde segredo até a hora da troca na casa da vovó!</p>
        <div style="margin-top:28px;padding:16px;background:#f2f6f3;border-radius:14px;font-size:13px;color:#3a5542;">
          Dica: pense com carinho no presente e prepare a surpresa.
        </div>
      </div>
    </div>
  </div>`;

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
      subject: "🎁 Seu amigo oculto chegou! - Casa da Vovó",
      htmlContent,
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

type SendOtpInput = {
  phone: string;
  code: string;
};

export type OtpDeliveryResult = {
  provider: "mock" | "meta";
  messageId?: string;
};

export async function sendOtp(input: SendOtpInput): Promise<OtpDeliveryResult> {
  const provider = process.env.WHATSAPP_OTP_PROVIDER ?? "mock";

  if (provider === "mock") {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Mock OTP provider tidak diizinkan di production");
    }
    return { provider: "mock" };
  }

  if (provider !== "meta") {
    throw new Error("WHATSAPP_OTP_PROVIDER tidak didukung");
  }

  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const templateName = process.env.WHATSAPP_OTP_TEMPLATE_NAME;
  const language = process.env.WHATSAPP_OTP_LANGUAGE ?? "id";
  const apiVersion = process.env.WHATSAPP_API_VERSION;
  if (!accessToken || !phoneNumberId || !templateName || !apiVersion) {
    throw new Error("Konfigurasi WhatsApp Business Platform belum lengkap");
  }

  const response = await fetch(
    `https://graph.facebook.com/${encodeURIComponent(apiVersion)}/${encodeURIComponent(phoneNumberId)}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: input.phone,
        type: "template",
        template: {
          name: templateName,
          language: { code: language },
          components: [
            {
              type: "body",
              parameters: [{ type: "text", text: input.code }],
            },
          ],
        },
      }),
      signal: AbortSignal.timeout(10000),
    },
  );

  const result = (await response.json().catch(() => null)) as
    | { messages?: Array<{ id?: string }>; error?: { message?: string } }
    | null;
  if (!response.ok) {
    throw new Error(result?.error?.message ?? `WhatsApp provider gagal: ${response.status}`);
  }
  return { provider: "meta", messageId: result?.messages?.[0]?.id };
}

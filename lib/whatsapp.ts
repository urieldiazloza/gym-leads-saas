import { getWhatsAppConfig } from "@/lib/follow-up-config";

export type WhatsAppSendResult = {
  success: boolean;
  providerMessageId?: string;
  errorMessage?: string;
};

function normalizePhoneNumber(phone: string, defaultCountryCode: string) {
  const digits = phone.replace(/\D/g, "");

  if (!digits) {
    return "";
  }

  if (digits.length <= 10 && defaultCountryCode) {
    return `${defaultCountryCode}${digits}`;
  }

  return digits;
}

function getErrorMessage(data: unknown) {
  if (data && typeof data === "object") {
    const record = data as Record<string, unknown>;

    if (record.error && typeof record.error === "object") {
      const errorRecord = record.error as Record<string, unknown>;
      if (typeof errorRecord.message === "string") {
        return errorRecord.message;
      }
    }

    if (typeof record.message === "string") {
      return record.message;
    }
  }

  return "No se pudo enviar el template de WhatsApp.";
}

export async function sendWhatsAppTemplateMessage(input: {
  to: string;
  templateName: string;
  languageCode: string;
  bodyParameters: string[];
}): Promise<WhatsAppSendResult> {
  const config = getWhatsAppConfig();
  const to = normalizePhoneNumber(input.to, config.defaultCountryCode);

  if (!config.apiUrl || !config.apiToken || !config.phoneNumberId) {
    return {
      success: false,
      errorMessage: "Falta configuracion de WhatsApp para modo live.",
    };
  }

  if (!to) {
    return {
      success: false,
      errorMessage: "El telefono del lead no es valido para WhatsApp.",
    };
  }

  if (!input.templateName) {
    return {
      success: false,
      errorMessage: "Falta el nombre del template de WhatsApp para este step.",
    };
  }

  const endpoint = `${config.apiUrl.replace(/\/$/, "")}/${config.phoneNumberId}/messages`;
  const components = input.bodyParameters.length
    ? [
        {
          type: "body",
          parameters: input.bodyParameters.map((parameter) => ({
            type: "text",
            text: parameter,
          })),
        },
      ]
    : undefined;

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to,
        type: "template",
        template: {
          name: input.templateName,
          language: {
            code: input.languageCode,
          },
          ...(components ? { components } : {}),
        },
      }),
    });

    const data = (await response.json().catch(() => null)) as
      | Record<string, unknown>
      | null;

    if (!response.ok) {
      return {
        success: false,
        errorMessage: getErrorMessage(data),
      };
    }

    const providerMessageId = Array.isArray(data?.messages)
      ? ((data.messages[0] as Record<string, unknown> | undefined)?.id as
          | string
          | undefined)
      : undefined;

    return {
      success: true,
      providerMessageId,
    };
  } catch {
    return {
      success: false,
      errorMessage: "No se pudo conectar con el proveedor de WhatsApp.",
    };
  }
}

import type { FollowUpTemplateKey } from "@/lib/follow-up-templates";

function getStringEnv(name: string) {
  const value = process.env[name];
  return typeof value === "string" ? value.trim() : "";
}

export function getFollowUpDeliveryMode(): "simulated" | "live" {
  const mode = getStringEnv("FOLLOW_UP_DELIVERY_MODE").toLowerCase();
  return mode === "live" ? "live" : "simulated";
}

export function getWhatsAppConfig() {
  return {
    apiUrl: getStringEnv("WHATSAPP_API_URL"),
    apiToken: getStringEnv("WHATSAPP_API_TOKEN"),
    phoneNumberId: getStringEnv("WHATSAPP_PHONE_NUMBER_ID"),
    defaultCountryCode: getStringEnv("WHATSAPP_DEFAULT_COUNTRY_CODE"),
    templateLanguageCode:
      getStringEnv("WHATSAPP_TEMPLATE_LANGUAGE_CODE") || "es_MX",
    templateNames: {
      day_0: getStringEnv("WHATSAPP_TEMPLATE_DAY_0") || "day_0",
      day_1: getStringEnv("WHATSAPP_TEMPLATE_DAY_1") || "day_1",
      day_3: getStringEnv("WHATSAPP_TEMPLATE_DAY_3") || "day_3",
    } satisfies Record<FollowUpTemplateKey, string>,
  };
}

export function hasWhatsAppLiveConfig() {
  const config = getWhatsAppConfig();

  return Boolean(
    config.apiUrl &&
      config.apiToken &&
      config.phoneNumberId &&
      config.templateLanguageCode,
  );
}

export function getWhatsAppTemplateName(templateKey: FollowUpTemplateKey) {
  const config = getWhatsAppConfig();
  return config.templateNames[templateKey] || templateKey;
}

export function getWhatsAppTemplateLanguageCode() {
  return getWhatsAppConfig().templateLanguageCode;
}

export function getFollowUpSchedulerSecret() {
  return getStringEnv("FOLLOW_UP_SCHEDULER_SECRET");
}

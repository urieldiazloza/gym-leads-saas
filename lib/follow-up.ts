import {
  getFollowUpDeliveryMode,
  getWhatsAppTemplateLanguageCode,
  getWhatsAppTemplateName,
  hasWhatsAppLiveConfig,
} from "@/lib/follow-up-config";
import {
  buildFollowUpTemplate,
  type FollowUpTemplateKey,
} from "@/lib/follow-up-templates";
import { sendWhatsAppTemplateMessage } from "@/lib/whatsapp";

export const followUpChannels = ["whatsapp"] as const;
export const followUpDeliveryModes = ["simulated", "live"] as const;
export const followUpEventTypes = [
  "simulated_follow_up_sent",
  "whatsapp_message_sent",
  "whatsapp_message_failed",
] as const;

export type FollowUpChannel = (typeof followUpChannels)[number];
export type FollowUpDeliveryMode = (typeof followUpDeliveryModes)[number];
export type FollowUpEventType = (typeof followUpEventTypes)[number];

export type PreparedFollowUpMessage = {
  stepProcessed: number;
  templateKey: FollowUpTemplateKey;
  channel: FollowUpChannel;
  deliveryMode: FollowUpDeliveryMode;
  eventType: FollowUpEventType;
  message: string;
  templateName: string;
  templateLanguageCode: string;
  templateParameters: string[];
};

export type FollowUpDispatchResult = {
  success: boolean;
  channel: FollowUpChannel;
  deliveryMode: FollowUpDeliveryMode;
  eventType: FollowUpEventType;
  message: string;
  errorMessage?: string;
};

export function prepareFollowUpMessage(input: {
  leadName: string;
  stepProcessed: number;
  channel?: FollowUpChannel;
}): PreparedFollowUpMessage | null {
  const template = buildFollowUpTemplate({
    leadName: input.leadName,
    stepProcessed: input.stepProcessed,
  });

  if (!template) {
    return null;
  }

  const channel = input.channel ?? "whatsapp";
  const deliveryMode = getFollowUpDeliveryMode();
  const eventType: FollowUpEventType =
    deliveryMode === "simulated"
      ? "simulated_follow_up_sent"
      : "whatsapp_message_sent";

  return {
    stepProcessed: input.stepProcessed,
    templateKey: template.templateKey,
    channel,
    deliveryMode,
    eventType,
    message: template.renderedMessage,
    templateName: getWhatsAppTemplateName(template.templateKey) || template.liveTemplateName,
    templateLanguageCode: getWhatsAppTemplateLanguageCode(),
    templateParameters: template.liveTemplateParameters,
  };
}

export async function dispatchFollowUp(input: {
  leadPhone: string;
  preparedMessage: PreparedFollowUpMessage;
}): Promise<FollowUpDispatchResult> {
  if (input.preparedMessage.deliveryMode === "simulated") {
    return dispatchSimulatedFollowUp(input.preparedMessage);
  }

  if (!hasWhatsAppLiveConfig()) {
    return {
      success: false,
      channel: input.preparedMessage.channel,
      deliveryMode: "live",
      eventType: "whatsapp_message_failed",
      message: input.preparedMessage.message,
      errorMessage: "Falta configuracion de WhatsApp para modo live.",
    };
  }

  const result = await sendWhatsAppTemplateMessage({
    to: input.leadPhone,
    templateName: input.preparedMessage.templateName,
    languageCode: input.preparedMessage.templateLanguageCode,
    bodyParameters: input.preparedMessage.templateParameters,
  });

  if (!result.success) {
    return {
      success: false,
      channel: input.preparedMessage.channel,
      deliveryMode: "live",
      eventType: "whatsapp_message_failed",
      message: input.preparedMessage.message,
      errorMessage: result.errorMessage,
    };
  }

  return {
    success: true,
    channel: input.preparedMessage.channel,
    deliveryMode: "live",
    eventType: "whatsapp_message_sent",
    message: input.preparedMessage.message,
  };
}

export async function dispatchSimulatedFollowUp(
  preparedMessage: PreparedFollowUpMessage,
): Promise<FollowUpDispatchResult> {
  return {
    success: true,
    channel: preparedMessage.channel,
    deliveryMode: "simulated",
    eventType: "simulated_follow_up_sent",
    message: preparedMessage.message,
  };
}

export const followUpTemplateKeys = ["day_0", "day_1", "day_3"] as const;

export type FollowUpTemplateKey = (typeof followUpTemplateKeys)[number];

export type FollowUpTemplateDefinition = {
  templateKey: FollowUpTemplateKey;
  renderedMessage: string;
  liveTemplateName: string;
  liveTemplateParameters: string[];
};

function getTemplateForStep(stepProcessed: number): FollowUpTemplateKey | null {
  if (stepProcessed === 0) {
    return "day_0";
  }

  if (stepProcessed === 1) {
    return "day_1";
  }

  if (stepProcessed === 2) {
    return "day_3";
  }

  return null;
}

export function buildFollowUpTemplate(input: {
  leadName: string;
  stepProcessed: number;
}): FollowUpTemplateDefinition | null {
  const templateKey = getTemplateForStep(input.stepProcessed);

  if (!templateKey) {
    return null;
  }

  if (templateKey === "day_0") {
    return {
      templateKey,
      renderedMessage: `Dia 0: Hola ${input.leadName}, gracias por tu interes. Te ayudamos a dar tu primer paso en el gimnasio.`,
      liveTemplateName: "day_0",
      liveTemplateParameters: [input.leadName],
    };
  }

  if (templateKey === "day_1") {
    return {
      templateKey,
      renderedMessage: `Dia 1: Hola ${input.leadName}, te escribimos para saber si quieres recibir informacion sobre planes y horarios.`,
      liveTemplateName: "day_1",
      liveTemplateParameters: [input.leadName],
    };
  }

  return {
    templateKey,
    renderedMessage: `Dia 3: Hola ${input.leadName}, seguimos disponibles para ayudarte a comenzar. Si quieres, te compartimos opciones para avanzar hoy.`,
    liveTemplateName: "day_3",
    liveTemplateParameters: [input.leadName],
  };
}

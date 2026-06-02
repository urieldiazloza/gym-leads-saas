/**
 * Inserta leads demo + logs de seguimiento para un gym existente.
 * Uso: npx tsx scripts/seed-demo-leads.ts <slug>
 * Ejemplo: npx tsx scripts/seed-demo-leads.ts fitzone-gdl
 *
 * Flags:
 *   --clear   Borra leads y logs previos del gym antes de insertar
 */

import { createClient } from "@supabase/supabase-js";
import { resolve } from "path";

// Load .env.local manually (no dotenv dependency needed)
import { readFileSync } from "fs";

function loadEnv() {
  try {
    const raw = readFileSync(resolve(process.cwd(), ".env.local"), "utf-8");
    for (const line of raw.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
      if (!process.env[key]) process.env[key] = val;
    }
  } catch {
    // silently skip if missing
  }
}

loadEnv();

const slug = process.argv[2];
const clearFirst = process.argv.includes("--clear");

if (!slug) {
  console.error("Uso: npx tsx scripts/seed-demo-leads.ts <slug> [--clear]");
  process.exit(1);
}

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

// ─── Demo data ───────────────────────────────────────────────────────────────

type DemoLead = {
  name: string;
  phone: string;
  objective: string;
  schedule: string;
  status: "new" | "contacted" | "won" | "lost";
  follow_up_step: number;
  whatsapp_opt_in: boolean;
  daysAgo: number;
  comments: string | null;
};

const demoLeads: DemoLead[] = [
  // Nuevos — llegaron recientemente, aún sin contactar
  { name: "Isabella Moreno Vega",    phone: "5512340001", objective: "Bajar de peso",           schedule: "Mañanas (6am - 12pm)",  status: "new",       follow_up_step: 0, whatsapp_opt_in: true,  daysAgo: 0,  comments: null },
  { name: "Rodrigo Salinas",         phone: "5512340002", objective: "Ganar masa muscular",      schedule: "Noches (6pm - 10pm)",   status: "new",       follow_up_step: 0, whatsapp_opt_in: true,  daysAgo: 1,  comments: "Quiere empezar lo antes posible" },
  { name: "Camila Ríos Delgado",     phone: "5512340003", objective: "Tonificar el cuerpo",      schedule: "Tardes (12pm - 6pm)",   status: "new",       follow_up_step: 0, whatsapp_opt_in: true,  daysAgo: 1,  comments: null },
  { name: "Alejandro Guzmán",        phone: "5512340004", objective: "Mejorar condición física", schedule: "Solo fines de semana",  status: "new",       follow_up_step: 0, whatsapp_opt_in: false, daysAgo: 2,  comments: "Trabaja en turno nocturno" },
  { name: "Daniela Fuentes Reyes",   phone: "5512340005", objective: "Rehabilitación y salud",   schedule: "Mañanas (6am - 12pm)",  status: "new",       follow_up_step: 0, whatsapp_opt_in: true,  daysAgo: 2,  comments: null },

  // En seguimiento — contactados, esperando respuesta
  { name: "Carlos Mendoza Ruiz",     phone: "5512340006", objective: "Ganar masa muscular",      schedule: "Noches (6pm - 10pm)",   status: "contacted", follow_up_step: 1, whatsapp_opt_in: true,  daysAgo: 4,  comments: "Lesión en rodilla previa, necesita programa adaptado" },
  { name: "Valentina Cruz Ortiz",    phone: "5512340007", objective: "Rehabilitación y salud",   schedule: "Mañanas (6am - 12pm)",  status: "contacted", follow_up_step: 1, whatsapp_opt_in: true,  daysAgo: 5,  comments: "Doctora le recomendó ejercicio de bajo impacto" },
  { name: "Andrés Morales Torres",   phone: "5512340008", objective: "Mejorar condición física", schedule: "Solo fines de semana",  status: "contacted", follow_up_step: 2, whatsapp_opt_in: true,  daysAgo: 7,  comments: "Solo puede venir sábados y domingos" },
  { name: "Fernanda Castillo López", phone: "5512340009", objective: "Bajar de peso",            schedule: "Horario flexible",      status: "contacted", follow_up_step: 1, whatsapp_opt_in: true,  daysAgo: 6,  comments: null },
  { name: "Mauricio Herrera",        phone: "5512340010", objective: "Deporte específico",       schedule: "Tardes (12pm - 6pm)",   status: "contacted", follow_up_step: 2, whatsapp_opt_in: true,  daysAgo: 9,  comments: "Interesado en clases de artes marciales" },
  { name: "Paola Jiménez Ávila",     phone: "5512340011", objective: "Tonificar el cuerpo",      schedule: "Mañanas (6am - 12pm)",  status: "contacted", follow_up_step: 1, whatsapp_opt_in: true,  daysAgo: 8,  comments: null },
  { name: "Luis Ángel Romero",       phone: "5512340012", objective: "Bajar de peso",            schedule: "Noches (6pm - 10pm)",   status: "contacted", follow_up_step: 2, whatsapp_opt_in: true,  daysAgo: 10, comments: "Pide descuento en inscripción" },

  // Ganados — se inscribieron
  { name: "Sofía Ramírez Torres",    phone: "5512340013", objective: "Tonificar el cuerpo",      schedule: "Tardes (12pm - 6pm)",   status: "won",       follow_up_step: 3, whatsapp_opt_in: true,  daysAgo: 12, comments: null },
  { name: "Diego Hernández Leal",    phone: "5512340014", objective: "Ganar masa muscular",      schedule: "Mañanas (6am - 12pm)",  status: "won",       follow_up_step: 3, whatsapp_opt_in: true,  daysAgo: 15, comments: null },
  { name: "Mariana López Vega",      phone: "5512340015", objective: "Deporte específico",       schedule: "Noches (6pm - 10pm)",   status: "won",       follow_up_step: 3, whatsapp_opt_in: true,  daysAgo: 18, comments: "Quería crossfit" },
  { name: "Ana García López",        phone: "5512340016", objective: "Bajar de peso",            schedule: "Mañanas (6am - 12pm)",  status: "won",       follow_up_step: 3, whatsapp_opt_in: true,  daysAgo: 20, comments: null },
  { name: "Eduardo Vargas",          phone: "5512340017", objective: "Mejorar condición física", schedule: "Tardes (12pm - 6pm)",   status: "won",       follow_up_step: 3, whatsapp_opt_in: true,  daysAgo: 22, comments: "Le convenció la prueba gratis" },
  { name: "Nicole Sánchez",          phone: "5512340018", objective: "Rehabilitación y salud",   schedule: "Mañanas (6am - 12pm)",  status: "won",       follow_up_step: 3, whatsapp_opt_in: true,  daysAgo: 25, comments: null },

  // Perdidos — no se inscribieron
  { name: "Roberto Jiménez Cruz",    phone: "5512340019", objective: "Bajar de peso",            schedule: "Tardes (12pm - 6pm)",   status: "lost",      follow_up_step: 3, whatsapp_opt_in: false, daysAgo: 14, comments: null },
  { name: "Gabriela Peña",           phone: "5512340020", objective: "Ganar masa muscular",      schedule: "Solo fines de semana",  status: "lost",      follow_up_step: 3, whatsapp_opt_in: true,  daysAgo: 17, comments: "Se fue con la competencia" },
  { name: "Héctor Domínguez",        phone: "5512340021", objective: "Mejorar condición física", schedule: "Noches (6pm - 10pm)",   status: "lost",      follow_up_step: 3, whatsapp_opt_in: false, daysAgo: 21, comments: null },
  { name: "Patricia Núñez",          phone: "5512340022", objective: "Tonificar el cuerpo",      schedule: "Horario flexible",      status: "lost",      follow_up_step: 2, whatsapp_opt_in: true,  daysAgo: 28, comments: "Precio muy alto para ella" },
];

// Follow-up log events to seed (linked by index into demoLeads)
type DemoLog = {
  leadIndex: number;
  stepProcessed: number;
  eventType: string;
  hoursAfterLead: number;
};

const demoLogs: DemoLog[] = [
  // step 1 logs for contacted leads
  { leadIndex: 5,  stepProcessed: 0, eventType: "simulated_follow_up_sent", hoursAfterLead: 1 },
  { leadIndex: 6,  stepProcessed: 0, eventType: "simulated_follow_up_sent", hoursAfterLead: 2 },
  { leadIndex: 7,  stepProcessed: 0, eventType: "simulated_follow_up_sent", hoursAfterLead: 1 },
  { leadIndex: 8,  stepProcessed: 0, eventType: "simulated_follow_up_sent", hoursAfterLead: 3 },
  { leadIndex: 9,  stepProcessed: 0, eventType: "simulated_follow_up_sent", hoursAfterLead: 2 },
  { leadIndex: 10, stepProcessed: 0, eventType: "simulated_follow_up_sent", hoursAfterLead: 1 },
  { leadIndex: 11, stepProcessed: 0, eventType: "simulated_follow_up_sent", hoursAfterLead: 4 },
  // step 2 logs (second follow-up)
  { leadIndex: 7,  stepProcessed: 1, eventType: "simulated_follow_up_sent", hoursAfterLead: 25 },
  { leadIndex: 9,  stepProcessed: 1, eventType: "simulated_follow_up_sent", hoursAfterLead: 26 },
  { leadIndex: 11, stepProcessed: 1, eventType: "simulated_follow_up_sent", hoursAfterLead: 27 },
  // won leads — full 3-step sequences
  { leadIndex: 12, stepProcessed: 0, eventType: "simulated_follow_up_sent", hoursAfterLead: 1 },
  { leadIndex: 12, stepProcessed: 1, eventType: "simulated_follow_up_sent", hoursAfterLead: 25 },
  { leadIndex: 12, stepProcessed: 2, eventType: "simulated_follow_up_sent", hoursAfterLead: 73 },
  { leadIndex: 13, stepProcessed: 0, eventType: "simulated_follow_up_sent", hoursAfterLead: 2 },
  { leadIndex: 13, stepProcessed: 1, eventType: "simulated_follow_up_sent", hoursAfterLead: 26 },
  { leadIndex: 13, stepProcessed: 2, eventType: "simulated_follow_up_sent", hoursAfterLead: 74 },
  { leadIndex: 14, stepProcessed: 0, eventType: "simulated_follow_up_sent", hoursAfterLead: 1 },
  { leadIndex: 14, stepProcessed: 1, eventType: "simulated_follow_up_sent", hoursAfterLead: 25 },
  { leadIndex: 14, stepProcessed: 2, eventType: "simulated_follow_up_sent", hoursAfterLead: 73 },
  { leadIndex: 15, stepProcessed: 0, eventType: "simulated_follow_up_sent", hoursAfterLead: 3 },
  { leadIndex: 15, stepProcessed: 1, eventType: "simulated_follow_up_sent", hoursAfterLead: 27 },
  { leadIndex: 15, stepProcessed: 2, eventType: "simulated_follow_up_sent", hoursAfterLead: 75 },
  { leadIndex: 16, stepProcessed: 0, eventType: "simulated_follow_up_sent", hoursAfterLead: 2 },
  { leadIndex: 16, stepProcessed: 1, eventType: "simulated_follow_up_sent", hoursAfterLead: 26 },
  { leadIndex: 16, stepProcessed: 2, eventType: "simulated_follow_up_sent", hoursAfterLead: 74 },
  { leadIndex: 17, stepProcessed: 0, eventType: "simulated_follow_up_sent", hoursAfterLead: 1 },
  { leadIndex: 17, stepProcessed: 1, eventType: "simulated_follow_up_sent", hoursAfterLead: 25 },
  { leadIndex: 17, stepProcessed: 2, eventType: "simulated_follow_up_sent", hoursAfterLead: 73 },
  // lost leads
  { leadIndex: 18, stepProcessed: 0, eventType: "simulated_follow_up_sent", hoursAfterLead: 1 },
  { leadIndex: 18, stepProcessed: 1, eventType: "simulated_follow_up_sent", hoursAfterLead: 25 },
  { leadIndex: 18, stepProcessed: 2, eventType: "simulated_follow_up_sent", hoursAfterLead: 73 },
  { leadIndex: 19, stepProcessed: 0, eventType: "simulated_follow_up_sent", hoursAfterLead: 2 },
  { leadIndex: 19, stepProcessed: 1, eventType: "simulated_follow_up_sent", hoursAfterLead: 26 },
  { leadIndex: 19, stepProcessed: 2, eventType: "simulated_follow_up_sent", hoursAfterLead: 74 },
  { leadIndex: 20, stepProcessed: 0, eventType: "simulated_follow_up_sent", hoursAfterLead: 3 },
  { leadIndex: 20, stepProcessed: 1, eventType: "simulated_follow_up_sent", hoursAfterLead: 27 },
  { leadIndex: 20, stepProcessed: 2, eventType: "whatsapp_message_failed",  hoursAfterLead: 75 },
  { leadIndex: 21, stepProcessed: 0, eventType: "simulated_follow_up_sent", hoursAfterLead: 1 },
  { leadIndex: 21, stepProcessed: 1, eventType: "simulated_follow_up_sent", hoursAfterLead: 25 },
];

const followUpMessages: Record<number, string> = {
  0: "Hola {name}, gracias por tu interés en nuestro gimnasio. ¿Te gustaría agendar una visita gratuita esta semana?",
  1: "Hola {name}, te escribimos de nuevo para ver si tienes preguntas sobre nuestros planes. ¡Tenemos una oferta especial de inscripción este mes!",
  2: "Hola {name}, este es nuestro último mensaje. Si cambias de opinión, estaremos encantados de recibirte. ¡Te esperamos!",
};

// ─── Main ────────────────────────────────────────────────────────────────────

async function main() {
  const { data: gym, error: gymError } = await supabase
    .from("gyms")
    .select("id, name")
    .eq("slug", slug)
    .single();

  if (gymError || !gym) {
    console.error(`No se encontró el gym con slug "${slug}"`);
    process.exit(1);
  }

  console.log(`Gym encontrado: ${gym.name} (${gym.id})`);

  if (clearFirst) {
    console.log("Limpiando datos previos...");
    await supabase.from("follow_up_logs").delete().eq("gym_id", gym.id);
    await supabase.from("leads").delete().eq("gym_id", gym.id);
    console.log("Datos previos eliminados.");
  }

  const now = new Date();

  // Build lead rows
  const leadRows = demoLeads.map((lead) => {
    const createdAt = new Date(now.getTime() - lead.daysAgo * 24 * 60 * 60 * 1000);
    const lastContactedAt =
      lead.follow_up_step > 0
        ? new Date(createdAt.getTime() + 90 * 60 * 1000).toISOString()
        : null;

    let nextFollowUpAt: string | null = null;
    if (lead.status === "contacted" && lead.follow_up_step === 1) {
      nextFollowUpAt = new Date(now.getTime() + 6 * 60 * 60 * 1000).toISOString();
    } else if (lead.status === "contacted" && lead.follow_up_step === 2) {
      nextFollowUpAt = new Date(now.getTime() + 12 * 60 * 60 * 1000).toISOString();
    }

    return {
      gym_id: gym.id,
      name: lead.name,
      phone: lead.phone,
      objective: lead.objective,
      schedule: lead.schedule,
      message: lead.comments,
      status: lead.status,
      whatsapp_opt_in: lead.whatsapp_opt_in,
      follow_up_step: lead.follow_up_step,
      last_contacted_at: lastContactedAt,
      next_follow_up_at: nextFollowUpAt,
      created_at: createdAt.toISOString(),
    };
  });

  const { data: insertedLeads, error: leadsError } = await supabase
    .from("leads")
    .insert(leadRows)
    .select("id, name, created_at");

  if (leadsError || !insertedLeads) {
    console.error("Error insertando leads:", leadsError?.message);
    process.exit(1);
  }

  console.log(`✓ ${insertedLeads.length} leads demo insertados`);

  // Build follow_up_logs rows
  const logRows = demoLogs.map((log) => {
    const lead = insertedLeads[log.leadIndex];
    const createdAt = new Date(lead.created_at);
    const executedAt = new Date(createdAt.getTime() + log.hoursAfterLead * 60 * 60 * 1000);
    const messageTemplate = followUpMessages[log.stepProcessed] ?? followUpMessages[0];
    const message = messageTemplate.replace("{name}", lead.name.split(" ")[0]);

    return {
      gym_id: gym.id,
      lead_id: lead.id,
      lead_name: lead.name,
      lead_phone: demoLeads[log.leadIndex].phone,
      step_processed: log.stepProcessed,
      message,
      event_type: log.eventType,
      executed_at: executedAt.toISOString(),
    };
  });

  let logsInserted = 0;
  for (const row of logRows) {
    const { error: logErr } = await supabase.from("follow_up_logs").insert(row);
    if (logErr) {
      console.warn(`  ! Log saltado (${row.event_type}): ${logErr.message}`);
    } else {
      logsInserted++;
    }
  }

  console.log(`✓ ${logsInserted}/${logRows.length} logs de seguimiento insertados`);

  // Summary
  const counts = { new: 0, contacted: 0, won: 0, lost: 0 };
  for (const l of demoLeads) counts[l.status]++;
  console.log(
    `\nResumen: ${counts.new} nuevos · ${counts.contacted} contactados · ${counts.won} ganados · ${counts.lost} perdidos`,
  );
  console.log(`\n🎉 Demo listo para ${gym.name}`);
  console.log(`   Admin: /${slug}/admin`);
}

main();

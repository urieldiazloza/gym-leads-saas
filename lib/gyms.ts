import bcrypt from "bcryptjs";
import { supabaseAdmin } from "@/lib/supabase";

export type GymPlan = "trial" | "basic" | "pro" | "cancelled";
export type WhatsappMode = "simulated" | "live";

export type Gym = {
  id: string;
  name: string;
  slug: string;
  ownerEmail: string;
  plan: GymPlan;
  trialEndsAt: string;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
  whatsappMode: WhatsappMode;
  whatsappApiUrl: string | null;
  whatsappApiToken: string | null;
  whatsappPhoneNumberId: string | null;
  customName: string | null;
  createdAt: string;
};

export type GymRegisterPayload = {
  name: string;
  slug: string;
  ownerEmail: string;
  password: string;
};

export type GymRegisterErrors = Partial<Record<keyof GymRegisterPayload, string>>;

export function validateGymRegisterPayload(payload: GymRegisterPayload): GymRegisterErrors {
  const errors: GymRegisterErrors = {};

  if (!payload.name.trim()) errors.name = "El nombre es obligatorio.";

  if (!payload.slug.trim()) {
    errors.slug = "El identificador es obligatorio.";
  } else if (!/^[a-z0-9-]+$/.test(payload.slug)) {
    errors.slug = "Solo letras minúsculas, números y guiones.";
  }

  if (!payload.ownerEmail.trim() || !payload.ownerEmail.includes("@")) {
    errors.ownerEmail = "Email inválido.";
  }

  if (!payload.password || payload.password.length < 8) {
    errors.password = "La contraseña debe tener al menos 8 caracteres.";
  }

  return errors;
}

export async function registerGym(payload: GymRegisterPayload): Promise<Gym> {
  const passwordHash = await bcrypt.hash(payload.password, 10);

  const { data, error } = await supabaseAdmin
    .from("gyms")
    .insert({
      name: payload.name,
      slug: payload.slug,
      owner_email: payload.ownerEmail,
      password_hash: passwordHash,
    })
    .select()
    .single();

  if (error) {
    if (error.code === "23505") throw new Error("El identificador ya está en uso.");
    throw new Error(error.message);
  }

  return mapGym(data);
}

export async function getGymBySlug(slug: string): Promise<Gym | null> {
  const { data, error } = await supabaseAdmin
    .from("gyms")
    .select()
    .eq("slug", slug)
    .single();

  if (error || !data) return null;
  return mapGym(data);
}

export async function verifyGymPassword(slug: string, password: string): Promise<Gym | null> {
  const { data, error } = await supabaseAdmin
    .from("gyms")
    .select()
    .eq("slug", slug)
    .single();

  if (error || !data) return null;

  const match = await bcrypt.compare(password, data.password_hash);
  if (!match) return null;

  return mapGym(data);
}

export async function updateGymWhatsapp(
  gymId: string,
  config: {
    whatsappMode: WhatsappMode;
    whatsappApiUrl?: string;
    whatsappApiToken?: string;
    whatsappPhoneNumberId?: string;
  }
): Promise<void> {
  const { error } = await supabaseAdmin
    .from("gyms")
    .update({
      whatsapp_mode: config.whatsappMode,
      whatsapp_api_url: config.whatsappApiUrl ?? null,
      whatsapp_api_token: config.whatsappApiToken ?? null,
      whatsapp_phone_number_id: config.whatsappPhoneNumberId ?? null,
    })
    .eq("id", gymId);

  if (error) throw new Error(error.message);
}

export async function updateGymStripe(
  gymId: string,
  update: {
    stripeCustomerId?: string;
    stripeSubscriptionId?: string;
    plan?: GymPlan;
  }
): Promise<void> {
  const { error } = await supabaseAdmin
    .from("gyms")
    .update({
      stripe_customer_id: update.stripeCustomerId,
      stripe_subscription_id: update.stripeSubscriptionId,
      plan: update.plan,
    })
    .eq("id", gymId);

  if (error) throw new Error(error.message);
}

export function isGymActive(gym: Gym): boolean {
  if (gym.plan === "basic" || gym.plan === "pro") return true;
  if (gym.plan === "trial") return new Date(gym.trialEndsAt) > new Date();
  return false;
}

export function mapGym(data: Record<string, unknown>): Gym {
  return {
    id: data.id as string,
    name: data.name as string,
    slug: data.slug as string,
    ownerEmail: data.owner_email as string,
    plan: data.plan as GymPlan,
    trialEndsAt: data.trial_ends_at as string,
    stripeCustomerId: data.stripe_customer_id as string | null,
    stripeSubscriptionId: data.stripe_subscription_id as string | null,
    whatsappMode: data.whatsapp_mode as WhatsappMode,
    whatsappApiUrl: data.whatsapp_api_url as string | null,
    whatsappApiToken: data.whatsapp_api_token as string | null,
    whatsappPhoneNumberId: data.whatsapp_phone_number_id as string | null,
    customName: data.custom_name as string | null,
    createdAt: data.created_at as string,
  };
}

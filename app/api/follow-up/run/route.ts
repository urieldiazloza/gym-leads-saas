import { NextRequest, NextResponse } from "next/server";

import { getFollowUpSchedulerSecret } from "@/lib/follow-up-config";
import { mapGym } from "@/lib/gyms";
import { processPendingFollowUps } from "@/lib/leads";
import { supabaseAdmin } from "@/lib/supabase";

type ScheduledGymResult = {
  gymId: string;
  slug: string;
  name: string;
  processedCount: number;
  failedCount: number;
  skipped: boolean;
  reason?: string;
  errorMessage?: string;
};

function isAuthorized(request: NextRequest) {
  const secret = getFollowUpSchedulerSecret();
  const authHeader = request.headers.get("authorization");

  return Boolean(secret && authHeader === `Bearer ${secret}`);
}

export async function POST(request: NextRequest) {
  if (!getFollowUpSchedulerSecret()) {
    return NextResponse.json(
      {
        success: false,
        message: "FOLLOW_UP_SCHEDULER_SECRET no esta configurado.",
      },
      { status: 500 },
    );
  }

  if (!isAuthorized(request)) {
    return NextResponse.json(
      { success: false, message: "No autorizado." },
      { status: 401 },
    );
  }

  const { data, error } = await supabaseAdmin
    .from("gyms")
    .select()
    .in("plan", ["trial", "basic", "pro"]);

  if (error || !data) {
    return NextResponse.json(
      {
        success: false,
        message: "No se pudieron cargar los gimnasios activos.",
      },
      { status: 500 },
    );
  }

  const now = new Date();
  const results: ScheduledGymResult[] = [];

  for (const row of data) {
    const gym = mapGym(row);

    if (gym.plan === "trial" && new Date(gym.trialEndsAt) <= now) {
      results.push({
        gymId: gym.id,
        slug: gym.slug,
        name: gym.name,
        processedCount: 0,
        failedCount: 0,
        skipped: true,
        reason: "trial_expired",
      });
      continue;
    }

    try {
      const result = await processPendingFollowUps(gym.id, gym);
      results.push({
        gymId: gym.id,
        slug: gym.slug,
        name: gym.name,
        processedCount: result.processedCount,
        failedCount: result.failedCount,
        skipped: false,
      });
    } catch (processingError) {
      results.push({
        gymId: gym.id,
        slug: gym.slug,
        name: gym.name,
        processedCount: 0,
        failedCount: 0,
        skipped: false,
        errorMessage:
          processingError instanceof Error
            ? processingError.message
            : "No se pudo procesar el gimnasio.",
      });
    }
  }

  const processedCount = results.reduce(
    (total, result) => total + result.processedCount,
    0,
  );
  const failedCount = results.reduce(
    (total, result) => total + result.failedCount,
    0,
  );

  return NextResponse.json({
    success: true,
    message: "Seguimientos programados procesados.",
    gymCount: results.length,
    processedCount,
    failedCount,
    results,
  });
}

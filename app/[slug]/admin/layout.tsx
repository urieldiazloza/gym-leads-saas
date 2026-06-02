import { notFound } from "next/navigation";
import { getGymBySlug } from "@/lib/gyms";
import { AdminShell } from "./admin-shell";

export default async function AdminLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const gym = await getGymBySlug(slug);
  if (!gym) notFound();

  const gymName = gym.customName ?? gym.name;

  return (
    <AdminShell slug={slug} gymName={gymName}>
      {children}
    </AdminShell>
  );
}

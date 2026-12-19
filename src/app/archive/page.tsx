import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getFullWorkspaceData } from "@/lib/queries";
import { CurioStudio } from "@/components/CurioStudio";
import { SetupNotice } from "@/components/SetupNotice";

export const dynamic = "force-dynamic";

export default async function ArchivePage() {
  const supabase = await createClient();
  if (!supabase) {
    return <SetupNotice />;
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const workspace = await getFullWorkspaceData(
    supabase,
    user.id,
    user.email ?? null
  );

  return <CurioStudio initialData={workspace} initialTab="archive" />;
}

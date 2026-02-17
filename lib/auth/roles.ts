import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type CurrentProfile = {
  userId: string;
};

export async function getCurrentProfile(): Promise<CurrentProfile | null> {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  return {
    userId: user.id
  };
}

export async function requireAdminProfile() {
  const profile = await getCurrentProfile();
  if (!profile) {
    redirect("/auth/login");
  }
  return profile;
}

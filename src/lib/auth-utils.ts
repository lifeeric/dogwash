import { createClient } from "@/lib/supabase/server";
import { Database } from "@/types/database.types";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];

export async function getUserProfile(): Promise<Profile | null> {
  const supabase = createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  console.log(`[Server Utils Debug] getUser result:`, {
    userId: user?.id,
    authError: authError?.message,
  });

  if (!user) {
    console.log(`[Server Utils Debug] No user found in server component.`);
    return null;
  }

  const { data: profile, error: dbError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  console.log(`[Server Utils Debug] Profile fetch result:`, {
    found: !!profile,
    error: dbError?.message,
    code: dbError?.code,
  });

  return profile as Profile | null;
}

export async function isAdmin() {
  const profile = await getUserProfile();
  return profile?.role === "admin";
}

export async function isOwner() {
  const profile = await getUserProfile();
  return profile?.role === "owner";
}

export async function isContractor() {
  const profile = await getUserProfile();
  return profile?.role === "contractor";
}

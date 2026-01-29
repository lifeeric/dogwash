import { createClient } from "@/lib/supabase/server";
import { Database } from "@/types/database.types";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];

export async function getUserProfile(): Promise<Profile | null> {
  const supabase = createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (!user) {
    console.log(`[Auth Utils] No user found.`);
    return null;
  }

  // Attempt to fetch profile
  let { data: profile, error: dbError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  // Failsafe: If profile is missing but user exists, create it
  if (dbError && dbError.code === 'PGRST116') {
    console.log(`[Auth Utils] Profile missing for user ${user.id}. Creating default profile...`);
    const { data: newProfile, error: insertError } = await supabase
      .from("profiles")
      .insert({
        id: user.id,
        email: user.email!,
        role: (user.app_metadata?.role as any) || 'customer',
        full_name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'User'
      } as any)
      .select()
      .single();

    if (insertError) {
      console.error(`[Auth Utils] Failed to auto-create profile:`, insertError.message);
      return null;
    }
    profile = newProfile;
  } else if (dbError) {
    console.error(`[Auth Utils] Profile fetch error:`, dbError.message);
    return null;
  }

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

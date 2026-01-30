import { createClient } from "@/lib/supabase/server";
import { Database } from "@/types/database.types";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];
type ProfileInsert = Database["public"]["Tables"]["profiles"]["Insert"];
type Role = Profile["role"];

const isRole = (value: string): value is Role =>
  value === "admin" || value === "owner" || value === "contractor" || value === "customer";

export async function getUserProfile(): Promise<Profile | null> {
  const supabase = createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) {
    console.error(`[Auth Utils] Auth error:`, authError.message);
  }

  if (!user) {
    console.log(`[Auth Utils] No user found.`);
    return null;
  }

  // Attempt to fetch profile
  const { data: profileData, error: dbError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();
  let profile: Profile | null = profileData;

  // Failsafe: If profile is missing but user exists, create it
  if (dbError && dbError.code === 'PGRST116') {
    console.log(`[Auth Utils] Profile missing for user ${user.id}. Creating default profile...`);
    if (!user.email) {
      console.error(`[Auth Utils] Missing email for user ${user.id}.`);
      return null;
    }

    const rawRole = typeof user.app_metadata?.role === "string" ? user.app_metadata.role : "";
    const role: Role = isRole(rawRole) ? rawRole : "customer";
    const fullName =
      user.user_metadata?.full_name || user.email.split("@")[0] || "User";
    const insertPayload: ProfileInsert = {
      id: user.id,
      email: user.email,
      role,
      full_name: fullName,
    };

    const { data: newProfile, error: insertError } = await supabase
      .from("profiles")
      .insert(insertPayload)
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

  return profile;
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

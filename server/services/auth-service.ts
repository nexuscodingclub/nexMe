import { syncProfileOnSignIn } from "@/server/repositories/profile-repository";

export async function syncSignedInUserProfile(input: {
  id: string;
  fullName: string;
  email: string | null;
}) {
  return syncProfileOnSignIn({
    id: input.id,
    fullName: input.fullName.trim().slice(0, 60),
    email: input.email ? input.email.trim().toLowerCase() : null,
  });
}

import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { APP_CONFIG } from "@/lib/config/constants";
import { getServerEnv } from "@/lib/config/env";
import { AppError } from "@/lib/errors/app-error";

const BUCKET_NAME = "templates";

function getAdminStorageClient() {
  const env = getServerEnv();
  return createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

async function ensureTemplatesBucket() {
  const supabase = getAdminStorageClient();
  const { data: existing } = await supabase.storage.getBucket(BUCKET_NAME);
  if (existing) {
    return supabase;
  }

  const { error } = await supabase.storage.createBucket(BUCKET_NAME, {
    public: true,
    fileSizeLimit: APP_CONFIG.maxBackgroundBytes,
    allowedMimeTypes: ["image/png", "image/jpeg", "image/webp"],
  });

  if (error && !error.message.toLowerCase().includes("already exists")) {
    throw new AppError("INTERNAL", "Could not prepare templates storage.");
  }

  return supabase;
}

const EXT_BY_MIME: Record<"image/png" | "image/jpeg" | "image/webp", string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

export async function createTemplateSignedUploadUrl(input: {
  orgId: string;
  contentType: "image/png" | "image/jpeg" | "image/webp";
}) {
  const supabase = await ensureTemplatesBucket();
  const ext = EXT_BY_MIME[input.contentType];
  const path = `${input.orgId}/${randomUUID()}.${ext}`;

  const { data, error } = await supabase.storage
    .from(BUCKET_NAME)
    .createSignedUploadUrl(path);

  if (error || !data) {
    throw new AppError("INTERNAL", "Could not create upload URL.");
  }

  return {
    path,
    token: data.token,
    signedUrl: data.signedUrl,
  };
}

export async function downloadTemplateObject(path: string): Promise<Uint8Array> {
  const supabase = getAdminStorageClient();
  const { data, error } = await supabase.storage
    .from(BUCKET_NAME)
    .download(path);

  if (error || !data) {
    throw new AppError(
      "VALIDATION_FAILED",
      "Uploaded background image could not be found.",
    );
  }

  const buffer = await data.arrayBuffer();
  return new Uint8Array(buffer);
}

export async function deleteTemplateObject(path: string): Promise<void> {
  const supabase = getAdminStorageClient();
  await supabase.storage.from(BUCKET_NAME).remove([path]);
}

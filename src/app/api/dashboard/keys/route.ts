import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { createHash, randomBytes } from "crypto";

const KEY_PREFIX = "murtapi_key_";

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const name = body.name || "Default";

  const raw = KEY_PREFIX + randomBytes(24).toString("hex");
  const hash = createHash("sha256").update(raw).digest("hex");
  const prefix = raw.slice(0, 20);

  const { data, error } = await supabase.from("api_keys").insert({
    user_id: user.id,
    key_hash: hash,
    key_prefix: prefix,
    name,
  }).select("id").single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ key: raw, prefix, id: data.id }, { status: 201 });
}

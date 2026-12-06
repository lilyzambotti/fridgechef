import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { saveProfile } from "@/lib/profile";

export async function PUT(request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const profile = await saveProfile(user.id, body);
  return NextResponse.json({ profile });
}

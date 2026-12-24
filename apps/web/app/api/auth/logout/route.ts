import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  const response = NextResponse.redirect(new URL("/", request.url));
  response.headers.set(
    "Set-Cookie",
    `duys_session=; HttpOnly${secure}; SameSite=Lax; Path=/; Max-Age=0`
  );
  return response;
}

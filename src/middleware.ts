import { auth } from "@/auth";
import { NextResponse } from "next/server";

const PUBLIC = [
  "/login",
  "/register",
  "/api/auth",
  "/api/webhooks",
  "/portal",
  "/api/portal",
  // Swagger UI page + the spec it loads. Endpoints themselves still require auth.
  "/api-docs",
  "/openapi.json",
];

export default auth((req) => {
  const { pathname } = req.nextUrl;
  if (PUBLIC.some((p) => pathname.startsWith(p))) return;
  if (!req.auth) {
    const url = new URL("/login", req.url);
    url.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(url);
  }
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};

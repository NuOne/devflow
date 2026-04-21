import { cookies } from "next/headers";
import { db } from "./db";

const COOKIE = "portal_token";

export async function getPortalCustomer() {
  const token = cookies().get(COOKIE)?.value;
  if (!token) return null;
  return db.customer.findUnique({ where: { portalToken: token } });
}

export function setPortalCookie(token: string) {
  cookies().set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export function clearPortalCookie() {
  cookies().delete(COOKIE);
}

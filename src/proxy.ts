import { jwtVerify } from "jose";
import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIE = "uprak_session";

function getSecret() {
  const secret = process.env.AUTH_SECRET ?? "local-development-only-change-before-production";
  return new TextEncoder().encode(secret);
}

export async function proxy(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  try {
    const { payload } = await jwtVerify(token, getSecret());
    const role = payload.role;

    if (request.nextUrl.pathname.startsWith("/dashboard")) {
      if (role !== "ADMIN" && role !== "MANAGER" && role !== "STAFF") {
        return NextResponse.redirect(new URL("/unauthorized", request.url));
      }
    }

    if (request.nextUrl.pathname.startsWith("/account") && role !== "CUSTOMER") {
      return NextResponse.redirect(new URL("/unauthorized", request.url));
    }

    return NextResponse.next();
  } catch {
    const response = NextResponse.redirect(new URL("/login", request.url));
    response.cookies.delete(SESSION_COOKIE);
    return response;
  }
}

export const config = {
  matcher: ["/dashboard/:path*", "/account/:path*"],
};

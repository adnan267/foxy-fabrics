import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

// Maintenance switch: set to false to bring the website back.
const MAINTENANCE = true;

const MAINTENANCE_PAGE = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Foxy Fabrics - Server Change</title>
<style>
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#5a0f23;color:#f4e3b5;font-family:Georgia,serif;text-align:center;padding:24px}
h1{margin:0 0 24px;font-size:32px}
p{margin:8px 0;font-size:18px;line-height:1.6}
</style>
</head>
<body>
<main>
<h1>Foxy Fabrics</h1>
<p>We are moving to a new server.</p>
<p>The website is temporarily unavailable. Please visit again soon.</p>
</main>
</body>
</html>`;

// Coarse gate for /admin: requires a valid signed session cookie.
// Fine-grained role/permission checks are enforced server-side in every admin page and action (requireAdmin).
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (MAINTENANCE) {
    return new NextResponse(MAINTENANCE_PAGE, {
      status: 503,
      headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Retry-After": "86400" },
    });
  }
  if (pathname !== "/admin" && !pathname.startsWith("/admin/")) return NextResponse.next();
  if (pathname === "/admin/login") return NextResponse.next();
  const token = req.cookies.get("ff_session")?.value;
  const secret = process.env.AUTH_SECRET;
  let valid = false;
  if (token && secret) {
    try {
      await jwtVerify(token, new TextEncoder().encode(secret));
      valid = true;
    } catch {
      valid = false;
    }
  }
  if (!valid) {
    const url = req.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  const res = NextResponse.next();
  res.headers.set("Cache-Control", "no-store");
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
}

export const config = { matcher: ["/:path*"] };

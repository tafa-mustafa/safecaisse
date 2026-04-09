import { NextRequest, NextResponse } from "next/server";

const backendBase = (process.env.BACKEND_PROXY_URL || "https://safecaise-backend.test").replace(
  /\/+$/,
  ""
);
const allowHttpFallback = process.env.BACKEND_PROXY_HTTP_FALLBACK === "true";

const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

/** Si `params.path` est vide (cas observé avec Turbopack), reconstruire depuis l’URL. */
function resolvePathSegments(request: NextRequest, paramsPath: string[] | undefined): string[] {
  if (Array.isArray(paramsPath) && paramsPath.length > 0) {
    return paramsPath;
  }
  const pathname = request.nextUrl.pathname;
  const prefix = "/api-backend/";
  if (!pathname.startsWith(prefix)) {
    return [];
  }
  return pathname.slice(prefix.length).split("/").filter(Boolean);
}

function isNetworkFetchError(error: unknown): boolean {
  if (!(error instanceof TypeError)) {
    return false;
  }
  return "cause" in error;
}

function toHttpFallbackUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") {
      return null;
    }
    parsed.protocol = "http:";
    return parsed.toString();
  } catch {
    return null;
  }
}

async function fetchWithLocalFallback(target: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(target, { ...init, redirect: "manual" });
  } catch (error) {
    if (!allowHttpFallback || !isNetworkFetchError(error)) {
      throw error;
    }
    const fallback = toHttpFallbackUrl(target);
    if (!fallback) {
      throw error;
    }
    return fetch(fallback, { ...init, redirect: "manual" });
  }
}

async function proxy(request: NextRequest, pathSegments: string[]) {
  const suffix = pathSegments.length > 0 ? pathSegments.join("/") : "";
  const target = `${backendBase}/api/${suffix}${request.nextUrl.search}`;

  const headers = new Headers();
  const contentType = request.headers.get("content-type");
  if (contentType) {
    headers.set("Content-Type", contentType);
  }
  const accept = request.headers.get("accept");
  headers.set("Accept", accept && accept.length > 0 ? accept : "application/json");
  const authorization = request.headers.get("authorization");
  if (authorization) {
    headers.set("Authorization", authorization);
  }

  const hasBody =
    request.method !== "GET" && request.method !== "HEAD" && request.method !== "OPTIONS";
  const bodyText = hasBody ? await request.text() : undefined;

  const init: RequestInit = {
    method: request.method,
    headers,
    ...(bodyText !== undefined ? { body: bodyText } : {}),
  };

  // redirect: "manual" — sinon un 301 http→https fait suivre la redirection et fetch
  // réinitialise POST en GET (comportement fetch), ce qui provoque un 405 sur les routes POST-only Laravel.
  let upstream = await fetchWithLocalFallback(target, init);

  if (REDIRECT_STATUSES.has(upstream.status)) {
    const loc = upstream.headers.get("location");
    if (loc) {
      const absolute = new URL(loc, target).href;
      upstream = await fetch(absolute, { ...init, redirect: "follow" });
    }
  }
  const body = await upstream.text();

  const out = new NextResponse(body, { status: upstream.status });
  const upstreamCt = upstream.headers.get("content-type");
  if (upstreamCt) {
    out.headers.set("Content-Type", upstreamCt);
  }
  return out;
}

type RouteCtx = { params: Promise<{ path?: string[] }> };

export async function GET(request: NextRequest, ctx: RouteCtx) {
  const { path } = await ctx.params;
  return proxy(request, resolvePathSegments(request, path));
}

export async function POST(request: NextRequest, ctx: RouteCtx) {
  const { path } = await ctx.params;
  return proxy(request, resolvePathSegments(request, path));
}

export async function PUT(request: NextRequest, ctx: RouteCtx) {
  const { path } = await ctx.params;
  return proxy(request, resolvePathSegments(request, path));
}

export async function PATCH(request: NextRequest, ctx: RouteCtx) {
  const { path } = await ctx.params;
  return proxy(request, resolvePathSegments(request, path));
}

export async function DELETE(request: NextRequest, ctx: RouteCtx) {
  const { path } = await ctx.params;
  return proxy(request, resolvePathSegments(request, path));
}

export async function OPTIONS(request: NextRequest, ctx: RouteCtx) {
  const { path } = await ctx.params;
  return proxy(request, resolvePathSegments(request, path));
}

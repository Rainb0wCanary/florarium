import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

const MAX_BODY_BYTES = 40_000;
const PROFILE_KEY_RE = /^[A-Z0-9]+(-[A-Z0-9]+)*$/;

const ALLOWED_ORIGINS = new Set<string>([
  "https://rainb0wcanary.github.io",
  "capacitor://localhost",
  "ionic://localhost",
]);

function isAllowedOrigin(origin: string | null): boolean {
  if (!origin) return true; // Non-browser clients / same-origin
  if (ALLOWED_ORIGINS.has(origin)) return true;
  // Allow local development servers
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) return true;
  return false;
}

function corsHeaders(origin: string | null): Record<string, string> {
  const allowOrigin =
    origin && isAllowedOrigin(origin)
      ? origin
      : "https://rainb0wcanary.github.io";
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type, apikey, authorization",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "no-store",
  };
}

function jsonResponse(
  body: unknown,
  status: number,
  origin: string | null,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...corsHeaders(origin),
    },
  });
}

async function hashClientIp(req: Request): Promise<string> {
  const forwarded = req.headers.get("x-forwarded-for") ?? "";
  const rawIp =
    req.headers.get("cf-connecting-ip") ??
    req.headers.get("true-client-ip") ??
    forwarded.split(",")[0]?.trim() ??
    req.headers.get("x-real-ip") ??
    "unknown";
  const data = new TextEncoder().encode(`florarium:${rawIp}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .slice(0, 12)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function normalizeKey(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const normalized = raw.trim().toUpperCase().replace(/\s+/g, "");
  if (normalized.length < 10 || normalized.length > 32) return null;
  if (!PROFILE_KEY_RE.test(normalized)) return null;
  if (normalized.replace(/-/g, "").length < 10) return null;
  return normalized;
}

async function callRpc<T>(
  fnName: string,
  payload: Record<string, unknown>,
): Promise<{ ok: true; data: T } | { ok: false; code: string; status: number }> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fnName}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
    },
    body: JSON.stringify(payload),
  });

  if (res.ok) {
    const data = (await res.json()) as T;
    return { ok: true, data };
  }

  let errMsg = "";
  try {
    const errJson = (await res.json()) as { message?: string };
    errMsg = String(errJson.message ?? "");
  } catch {
    errMsg = "";
  }

  if (errMsg.includes("RATE_LIMIT_EXCEEDED")) {
    return { ok: false, code: "RATE_LIMIT_EXCEEDED", status: 429 };
  }
  if (errMsg.includes("SAVE_TOO_LARGE")) {
    return { ok: false, code: "SAVE_TOO_LARGE", status: 413 };
  }
  if (errMsg.includes("PROFILE_KEY_CONFLICT")) {
    return { ok: false, code: "PROFILE_KEY_CONFLICT", status: 409 };
  }
  if (errMsg.includes("STALE_SAVE")) {
    return { ok: false, code: "STALE_SAVE", status: 409 };
  }
  if (errMsg.includes("PROFILE_NOT_FOUND")) {
    return { ok: false, code: "PROFILE_NOT_FOUND", status: 404 };
  }
  if (
    errMsg.includes("INVALID_PROFILE_KEY") ||
    errMsg.includes("INVALID_SAVE_PAYLOAD") ||
    errMsg.includes("INVALID_SAVE_SCHEMA") ||
    errMsg.includes("INVALID_SAVE_VERSION")
  ) {
    return { ok: false, code: "INVALID_REQUEST", status: 400 };
  }

  return { ok: false, code: "SERVER_ERROR", status: 500 };
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");

  if (!isAllowedOrigin(origin)) {
    return jsonResponse({ error: "ORIGIN_NOT_ALLOWED" }, 403, origin);
  }

  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders(origin) });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "METHOD_NOT_ALLOWED" }, 405, origin);
  }

  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
    return jsonResponse({ error: "SERVER_NOT_CONFIGURED" }, 500, origin);
  }

  const contentLength = Number(req.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return jsonResponse({ error: "SAVE_TOO_LARGE" }, 413, origin);
  }

  const rawBody = await req.text();
  if (new TextEncoder().encode(rawBody).length > MAX_BODY_BYTES) {
    return jsonResponse({ error: "SAVE_TOO_LARGE" }, 413, origin);
  }

  let body: Record<string, unknown>;
  try {
    const parsed = JSON.parse(rawBody);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return jsonResponse({ error: "INVALID_REQUEST" }, 400, origin);
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return jsonResponse({ error: "INVALID_JSON" }, 400, origin);
  }

  const action = body.action;
  if (
    action !== "load" &&
    action !== "upsert" &&
    action !== "rotate" &&
    action !== "leaderboard" &&
    action !== "set_name"
  ) {
    return jsonResponse({ error: "INVALID_ACTION" }, 400, origin);
  }

  const ipHash = await hashClientIp(req);
  const rlBucket =
    action === "load" || action === "leaderboard"
      ? `load_ip:${ipHash}`
      : `write_ip:${ipHash}`;
  const rlRes = await callRpc<boolean>("check_and_bump_rate_limit", {
    p_bucket: rlBucket,
    p_window_seconds: 60,
    p_max_hits: 30,
  });

  if (!rlRes.ok) {
    return jsonResponse({ error: "SERVER_ERROR" }, 500, origin);
  }
  if (!rlRes.data) {
    return jsonResponse({ error: "RATE_LIMIT_EXCEEDED" }, 429, origin);
  }

  if (action === "leaderboard") {
    const profileKey =
      typeof body.profileKey === "string" && body.profileKey.trim().length > 0
        ? normalizeKey(body.profileKey)
        : null;
    const sort =
      body.sort === "merges" || body.sort === "combo" ? body.sort : "score";
    const limit =
      typeof body.limit === "number" && Number.isInteger(body.limit)
        ? Math.min(50, Math.max(1, body.limit))
        : 20;
    const res = await callRpc<unknown>("get_global_stats_and_leaderboard", {
      p_profile_key: profileKey,
      p_sort: sort,
      p_limit: limit,
    });
    if (!res.ok) {
      return jsonResponse({ error: res.code }, res.status, origin);
    }
    return jsonResponse({ data: res.data }, 200, origin);
  }

  if (action === "set_name") {
    const profileKey = normalizeKey(body.profileKey);
    if (!profileKey) {
      return jsonResponse({ error: "INVALID_PROFILE_KEY" }, 400, origin);
    }
    const displayName =
      typeof body.displayName === "string" ? body.displayName.slice(0, 32) : "";
    const res = await callRpc<unknown>("set_player_display_name", {
      p_profile_key: profileKey,
      p_display_name: displayName,
    });
    if (!res.ok) {
      return jsonResponse({ error: res.code }, res.status, origin);
    }
    return jsonResponse({ data: res.data }, 200, origin);
  }

  if (action === "load") {
    const profileKey = normalizeKey(body.profileKey);
    if (!profileKey) {
      return jsonResponse({ error: "INVALID_PROFILE_KEY" }, 400, origin);
    }
    const res = await callRpc<unknown[]>("load_player_save", {
      p_profile_key: profileKey,
    });
    if (!res.ok) {
      return jsonResponse({ error: res.code }, res.status, origin);
    }
    const row = Array.isArray(res.data) && res.data.length > 0 ? res.data[0] : null;
    return jsonResponse({ data: row }, 200, origin);
  }

  const stateJson = body.stateJson;
  const saveVersion =
    typeof body.saveVersion === "number" && Number.isInteger(body.saveVersion)
      ? body.saveVersion
      : 1;
  const clientUpdatedAt =
    typeof body.clientUpdatedAt === "number" && Number.isFinite(body.clientUpdatedAt)
      ? Math.max(0, Math.floor(body.clientUpdatedAt))
      : 0;

  if (!stateJson || typeof stateJson !== "object" || Array.isArray(stateJson)) {
    return jsonResponse({ error: "INVALID_SAVE_PAYLOAD" }, 400, origin);
  }

  if (action === "upsert") {
    const profileKey = normalizeKey(body.profileKey);
    if (!profileKey) {
      return jsonResponse({ error: "INVALID_PROFILE_KEY" }, 400, origin);
    }
    const res = await callRpc<unknown[]>("upsert_player_save", {
      p_profile_key: profileKey,
      p_state_json: stateJson,
      p_save_version: saveVersion,
      p_client_updated_at: clientUpdatedAt,
      p_ip_hash: ipHash,
    });
    if (!res.ok) {
      return jsonResponse({ error: res.code }, res.status, origin);
    }
    const row = Array.isArray(res.data) && res.data.length > 0 ? res.data[0] : null;
    return jsonResponse({ data: row }, 200, origin);
  }

  // action === "rotate"
  const oldProfileKey = normalizeKey(body.oldProfileKey);
  const newProfileKey = normalizeKey(body.newProfileKey);
  if (!oldProfileKey || !newProfileKey || oldProfileKey === newProfileKey) {
    return jsonResponse({ error: "INVALID_PROFILE_KEY" }, 400, origin);
  }
  const res = await callRpc<unknown[]>("rotate_player_key", {
    p_old_key: oldProfileKey,
    p_new_key: newProfileKey,
    p_state_json: stateJson,
    p_save_version: saveVersion,
    p_client_updated_at: clientUpdatedAt,
    p_ip_hash: ipHash,
  });
  if (!res.ok) {
    return jsonResponse({ error: res.code }, res.status, origin);
  }
  const row = Array.isArray(res.data) && res.data.length > 0 ? res.data[0] : null;
  return jsonResponse({ data: row }, 200, origin);
});

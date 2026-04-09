function normalizeBaseUrl(url: string): string {
  return url.replace(/\/+$/, "");
}

const defaultBackendHost = "https://safecaise-backend.test";

/**
 * Hote Laravel sans /api. Une variable vide dans .env ne doit pas être ignorée
 * (sinon fetch devient relatif → localhost:3000 → redirection / CORS).
 */
function resolveBackendHost(): string {
  const raw = process.env.NEXT_PUBLIC_BACKEND_URL?.trim();
  if (raw && raw.length > 0) {
    return normalizeBaseUrl(raw);
  }
  return normalizeBaseUrl(defaultBackendHost);
}

/**
 * En navigateur : par défaut `/api-backend` (rewrite Next → Laravel).
 * Évite : CORS, et surtout les redirections http↔https qui peuvent transformer un POST en GET (405).
 * Désactiver : NEXT_PUBLIC_USE_API_PROXY=false (appels directs vers Laravel + CORS côté API).
 * SSR (Node) : toujours URL absolue vers Laravel.
 */
function getApiBaseUrl(): string {
  if (typeof window !== "undefined") {
    if (process.env.NEXT_PUBLIC_USE_API_PROXY === "false") {
      return `${resolveBackendHost()}/api`;
    }
    return "/api-backend";
  }
  return `${resolveBackendHost()}/api`;
}

export type ApiEnvelope<T> = {
  success: boolean;
  data: T;
  message: string;
};

export type HealthPayload = {
  status: string;
  service: string;
  timestamp: string;
};

export async function fetchHealth() {
  const response = await fetch(`${getApiBaseUrl()}/v1/health`, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Backend unreachable (${response.status})`);
  }

  return (await response.json()) as ApiEnvelope<HealthPayload>;
}

export type AuthUser = {
  id: string;
  name: string;
  email: string | null;
  role: "owner" | "assistant" | "super_admin";
  store_id: string | null;
  onboarding_completed_at?: string | null;
  two_factor_enabled?: boolean;
};

export type Wallet = {
  id: string;
  name: string;
  type: string;
};

export type SessionData = {
  id: string;
  status: string;
  session_date: string;
};

export type SessionSummaryWallet = {
  wallet_id: string;
  morning: number;
  in: number;
  out: number;
  expected_evening: number;
  real_evening: number;
  gap: number;
};

export type SessionSummary = {
  session_id: string;
  status: string;
  session_date: string;
  wallets: SessionSummaryWallet[];
  total_gap: number;
};

type LaravelErrorBody = {
  message?: string;
  error?: string;
  errors?: Record<string, string[] | string>;
};

function formatApiError(status: number, body: LaravelErrorBody | null): string {
  if (body?.errors && typeof body.errors === "object") {
    const first = Object.values(body.errors)
      .flat()
      .find((m) => typeof m === "string" && m.length > 0);
    if (first) return first;
  }
  if (body?.message) return body.message;
  if (body?.error) return body.error;
  return `Erreur API ${status}`;
}

async function api<T>(path: string, init?: RequestInit): Promise<ApiEnvelope<T>> {
  const method = init?.method ?? "GET";
  const headerRecord =
    init?.headers instanceof Headers
      ? Object.fromEntries(init.headers.entries())
      : ((init?.headers ?? {}) as Record<string, string>);

  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    method,
    body: init?.body,
    credentials: init?.credentials,
    cache: init?.cache,
    redirect: init?.redirect,
    signal: init?.signal,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...headerRecord,
    },
  });

  let payload: (ApiEnvelope<T> & LaravelErrorBody) | null = null;

  try {
    payload = (await response.json()) as ApiEnvelope<T> & LaravelErrorBody;
  } catch {
    if (!response.ok) {
      throw new Error(`Erreur API ${response.status}`);
    }
  }

  if (!response.ok) {
    throw new Error(formatApiError(response.status, payload));
  }

  if (!payload) {
    throw new Error("Reponse API invalide.");
  }

  return payload;
}

export async function loginOwner(email: string, password: string, otp?: string) {
  return api<{ token: string; user: AuthUser }>("/v1/auth/login/owner", {
    method: "POST",
    body: JSON.stringify({ email, password, ...(otp ? { otp } : {}) }),
  });
}

export async function loginAssistant(store_id: string, pin: string) {
  return api<{ token: string; user: AuthUser }>("/v1/auth/login/assistant", {
    method: "POST",
    body: JSON.stringify({ store_id, pin }),
  });
}

export async function registerOwner(name: string, email: string, password: string) {
  return api<{ token: string; user: AuthUser }>("/v1/auth/register/owner", {
    method: "POST",
    body: JSON.stringify({ name, email, password }),
  });
}

export async function fetchMe(token: string) {
  return api<AuthUser>("/v1/me", {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export type StoreRecord = {
  id: string;
  name: string;
  address: string | null;
  city: string | null;
  phone: string | null;
  alert_threshold: string | number;
  notification_channels: string[] | null;
};

export async function fetchStore(token: string, storeId: string) {
  const q = new URLSearchParams({ store_id: storeId });
  return api<StoreRecord>(`/v1/store?${q.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function updateStore(
  token: string,
  storeId: string,
  body: Partial<Pick<StoreRecord, "name" | "address" | "city" | "phone">>
) {
  const q = new URLSearchParams({ store_id: storeId });
  return api<StoreRecord>(`/v1/store?${q.toString()}`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
}

export type PlanRecord = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  max_wallets: number | null;
  max_assistants: number | null;
  history_months: number | null;
  pdf_monthly: boolean;
  csv_export: boolean;
  price_monthly_cents: number;
  currency: string;
};

export type BillingSubscriptionPayload = {
  subscription: {
    id: string;
    status: string;
    current_period_start: string | null;
    current_period_end: string | null;
  };
  plan: PlanRecord;
  usage: { wallets: number; assistants: number };
};

export async function fetchBillingSubscription(token: string, storeId: string) {
  const q = new URLSearchParams({ store_id: storeId });
  return api<BillingSubscriptionPayload>(`/v1/billing/subscription?${q.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export type AdminSaasSummary = {
  stores_total: number;
  active_subscriptions: number;
  mrr_cents: number;
  plans: PlanRecord[];
  recent_stores: {
    id: string;
    name: string;
    city: string | null;
    created_at: string;
    owner_email: string | null;
    plan_name: string | null;
  }[];
};

export async function fetchAdminSaasSummary(token: string) {
  return api<AdminSaasSummary>(`/v1/admin/saas/summary`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function adminUpdateStoreSubscription(token: string, storeId: string, planId: string) {
  return api<{ subscription: { id: string; status: string }; plan: PlanRecord }>(
    `/v1/admin/stores/${encodeURIComponent(storeId)}/subscription`,
    {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ plan_id: planId }),
    }
  );
}

export type SessionListMeta = {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
};

export type AuditLogItem = {
  id: string;
  user_id: string | null;
  store_id: string | null;
  action: string;
  target_type: string | null;
  target_id: string | null;
  old_value: Record<string, unknown> | null;
  new_value: Record<string, unknown> | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
};

/** Élément renvoyé par GET /v1/sessions (liste paginée). */
export type DailySessionListItem = {
  id: string;
  store_id: string;
  assistant_id?: string | null;
  closed_by?: string | null;
  session_date: string;
  status: string;
  correction_note?: string | null;
  total_gap: string | number | null;
  opened_at: string | null;
  closed_at: string | null;
};

export async function fetchSessions(
  token: string,
  storeId: string,
  opts?: {
    from?: string;
    to?: string;
    status?: "DRAFT" | "OPEN" | "CLOSED" | "ABANDONED" | "CORRECTED" | "INIT";
    per_page?: number;
    page?: number;
  }
) {
  const q = new URLSearchParams({ store_id: storeId });
  if (opts?.from) q.set("from", opts.from);
  if (opts?.to) q.set("to", opts.to);
  if (opts?.status) q.set("status", opts.status);
  if (opts?.per_page != null) q.set("per_page", String(opts.per_page));
  if (opts?.page != null) q.set("page", String(opts.page));
  return api<{ sessions: DailySessionListItem[]; meta: SessionListMeta }>(`/v1/sessions?${q.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function fetchAuditLogs(
  token: string,
  storeId: string,
  opts?: { action?: string; per_page?: number; page?: number }
) {
  const q = new URLSearchParams({ store_id: storeId });
  if (opts?.action) q.set("action", opts.action);
  if (opts?.per_page != null) q.set("per_page", String(opts.per_page));
  if (opts?.page != null) q.set("page", String(opts.page));
  return api<{ items: AuditLogItem[]; meta: SessionListMeta }>(`/v1/audit-logs?${q.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function updateProfile(
  token: string,
  body:
    | { name: string }
    | {
        name?: string;
        password: string;
        password_confirmation: string;
        current_password: string;
      }
) {
  return api<AuthUser>("/v1/me", {
    method: "PATCH",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
}

export async function logout(token: string) {
  return api<null>("/v1/auth/logout", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function setupTwoFactor(token: string, current_password: string) {
  return api<{ secret: string; otpauth_url: string }>("/v1/auth/2fa/setup", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ current_password }),
  });
}

export async function enableTwoFactor(
  token: string,
  payload: { secret: string; otp: string; current_password: string }
) {
  return api<AuthUser>("/v1/auth/2fa/enable", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
}

export async function disableTwoFactor(
  token: string,
  payload: { otp: string; current_password: string }
) {
  return api<AuthUser>("/v1/auth/2fa/disable", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
}

export async function onboardingStep1Store(
  token: string,
  body: { name: string; address?: string; phone?: string; city?: string }
) {
  return api<{ store: { id: string; name: string } }>("/v1/onboarding/step-1/store", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
}

export async function onboardingStep2Wallets(
  token: string,
  wallets: Array<{
    name: string;
    type: "mobile_money" | "cash" | "bank" | "other";
    initial_balance: number;
    operator?: string;
    color?: string;
  }>
) {
  return api<{ wallets: Wallet[] }>("/v1/onboarding/step-2/wallets", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ wallets }),
  });
}

export async function onboardingStep3Assistant(
  token: string,
  body: { name: string; pin: string; phone?: string }
) {
  return api<{ assistant: AuthUser }>("/v1/onboarding/step-3/assistant", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
}

export async function onboardingStep4Alerts(
  token: string,
  body: { alert_threshold: number; notification_channels: Array<"push" | "email" | "sms"> }
) {
  return api<{ store: unknown; user: AuthUser }>("/v1/onboarding/step-4/alerts", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
}

export type DashboardOverview = {
  today_gap: number | null;
  month_gap_total: number;
  worst_wallet: { wallet_id: string; name: string; total_gap: number } | null;
  alert_threshold: number;
};

export type GapPoint = {
  date: string;
  total_gap: number;
  severity: "balanced" | "minor" | "critical";
};

export type WalletEvolutionSeries = {
  wallet_id: string;
  name: string;
  color: string;
  points: Array<{ date: string; evening_balance: number }>;
};

export async function fetchDashboardOverview(token: string, store_id: string) {
  const q = `?store_id=${encodeURIComponent(store_id)}`;
  return api<DashboardOverview>(`/v1/dashboard/overview${q}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function fetchDashboardGaps(token: string, store_id: string, period = "30d") {
  const q = `?store_id=${encodeURIComponent(store_id)}&period=${encodeURIComponent(period)}`;
  return api<{ points: GapPoint[] }>(`/v1/dashboard/gaps${q}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function fetchWalletEvolution(token: string, store_id: string, month?: string) {
  const q = `?store_id=${encodeURIComponent(store_id)}${month ? `&month=${encodeURIComponent(month)}` : ""}`;
  return api<{ series: WalletEvolutionSeries[] }>(`/v1/dashboard/wallets/evolution${q}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function fetchWallets(token: string, store_id?: string | null) {
  const query = store_id ? `?store_id=${encodeURIComponent(store_id)}` : "";
  return api<Wallet[]>(`/v1/wallets${query}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function fetchTodaySession(token: string, store_id?: string | null) {
  const query = store_id ? `?store_id=${encodeURIComponent(store_id)}` : "";
  return api<SessionData | null>(`/v1/sessions/today${query}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function openSession(
  token: string,
  balances: Array<{ wallet_id: string; amount: number }>,
  store_id?: string | null
) {
  return api<SessionData>("/v1/sessions/open", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ balances, ...(store_id ? { store_id } : {}) }),
  });
}

export async function addFlow(
  token: string,
  sessionId: string,
  payload: { wallet_id: string; type: "IN" | "OUT"; amount: number; label: string },
  store_id?: string | null
) {
  return api<unknown>(`/v1/sessions/${sessionId}/flows`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ ...payload, ...(store_id ? { store_id } : {}) }),
  });
}

export async function closeSession(
  token: string,
  sessionId: string,
  balances: Array<{ wallet_id: string; amount: number }>,
  store_id?: string | null
) {
  return api<SessionSummary>(`/v1/sessions/${sessionId}/close`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ balances, ...(store_id ? { store_id } : {}) }),
  });
}

export async function abandonSession(
  token: string,
  sessionId: string,
  reason: string,
  store_id?: string | null
) {
  return api<SessionData>(`/v1/sessions/${sessionId}/abandon`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ reason, ...(store_id ? { store_id } : {}) }),
  });
}

export async function fetchSummary(token: string, sessionId: string, store_id?: string | null) {
  const query = store_id ? `?store_id=${encodeURIComponent(store_id)}` : "";
  return api<SessionSummary>(`/v1/sessions/${sessionId}/summary${query}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function correctMorningBalance(
  token: string,
  sessionId: string,
  payload: { wallet_id: string; amount: number; reason: string },
  store_id?: string | null
) {
  return api<{ session_id: string; status: string; summary: SessionSummary }>(
    `/v1/sessions/${sessionId}/correct-morning`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ ...payload, ...(store_id ? { store_id } : {}) }),
    }
  );
}

export async function downloadSessionPdf(token: string, sessionId: string, store_id: string) {
  const query = `?store_id=${encodeURIComponent(store_id)}`;
  const response = await fetch(`${getApiBaseUrl()}/v1/reports/session/${sessionId}/pdf${query}`, {
    method: "GET",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    let body: LaravelErrorBody | null = null;
    try {
      body = (await response.json()) as LaravelErrorBody;
    } catch {
      // ignore parse errors for binary responses
    }
    throw new Error(formatApiError(response.status, body));
  }

  const blob = await response.blob();
  const disposition = response.headers.get("content-disposition") ?? "";
  const fileNameMatch = disposition.match(/filename="?([^"]+)"?/i);
  const fileName = fileNameMatch?.[1] ?? `session-${sessionId}.pdf`;
  return { blob, fileName };
}

export async function downloadSessionCsv(token: string, sessionId: string, store_id: string) {
  const query = `?store_id=${encodeURIComponent(store_id)}`;
  const response = await fetch(`${getApiBaseUrl()}/v1/reports/session/${sessionId}/csv${query}`, {
    method: "GET",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    let body: LaravelErrorBody | null = null;
    try {
      body = (await response.json()) as LaravelErrorBody;
    } catch {
      // ignore parse errors for binary responses
    }
    throw new Error(formatApiError(response.status, body));
  }

  const blob = await response.blob();
  const disposition = response.headers.get("content-disposition") ?? "";
  const fileNameMatch = disposition.match(/filename="?([^"]+)"?/i);
  const fileName = fileNameMatch?.[1] ?? `session-${sessionId}.csv`;
  return { blob, fileName };
}

export async function downloadMonthlyPdf(token: string, store_id: string, month: string) {
  const query = `?store_id=${encodeURIComponent(store_id)}&month=${encodeURIComponent(month)}`;
  const response = await fetch(`${getApiBaseUrl()}/v1/reports/monthly${query}`, {
    method: "GET",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    let body: LaravelErrorBody | null = null;
    try {
      body = (await response.json()) as LaravelErrorBody;
    } catch {
      // ignore parse errors for binary responses
    }
    throw new Error(formatApiError(response.status, body));
  }

  const blob = await response.blob();
  const disposition = response.headers.get("content-disposition") ?? "";
  const fileNameMatch = disposition.match(/filename="?([^"]+)"?/i);
  const fileName = fileNameMatch?.[1] ?? `monthly-${month}.pdf`;
  return { blob, fileName };
}

export async function downloadMonthlyCsv(token: string, store_id: string, month: string) {
  const query = `?store_id=${encodeURIComponent(store_id)}&month=${encodeURIComponent(month)}`;
  const response = await fetch(`${getApiBaseUrl()}/v1/reports/monthly/csv${query}`, {
    method: "GET",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    let body: LaravelErrorBody | null = null;
    try {
      body = (await response.json()) as LaravelErrorBody;
    } catch {
      // ignore parse errors for binary responses
    }
    throw new Error(formatApiError(response.status, body));
  }

  const blob = await response.blob();
  const disposition = response.headers.get("content-disposition") ?? "";
  const fileNameMatch = disposition.match(/filename="?([^"]+)"?/i);
  const fileName = fileNameMatch?.[1] ?? `monthly-${month}.csv`;
  return { blob, fileName };
}

export type AssistantSummary = {
  id: string;
  name: string;
  phone: string | null;
  is_active: boolean;
  pin_changed_at: string | null;
  created_at: string;
};

export async function fetchAssistants(token: string, storeId: string) {
  const q = new URLSearchParams({ store_id: storeId });
  return api<{ assistants: AssistantSummary[] }>(`/v1/assistants?${q.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function updateAssistantPin(
  token: string,
  storeId: string,
  assistantId: string,
  body: { pin: string; pin_confirmation: string }
) {
  const q = new URLSearchParams({ store_id: storeId });
  return api<{ assistant: AssistantSummary }>(
    `/v1/assistants/${encodeURIComponent(assistantId)}/pin?${q.toString()}`,
    {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    }
  );
}

export async function createAssistant(
  token: string,
  storeId: string,
  body: { name: string; pin: string; pin_confirmation: string; phone?: string }
) {
  const q = new URLSearchParams({ store_id: storeId });
  return api<{ assistant: AssistantSummary }>(`/v1/assistants?${q.toString()}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
}

export async function deleteAssistant(token: string, storeId: string, assistantId: string) {
  const q = new URLSearchParams({ store_id: storeId });
  return api<null>(`/v1/assistants/${encodeURIComponent(assistantId)}?${q.toString()}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function updateAssistantStatus(
  token: string,
  storeId: string,
  assistantId: string,
  is_active: boolean
) {
  const q = new URLSearchParams({ store_id: storeId });
  return api<{ assistant: AssistantSummary }>(
    `/v1/assistants/${encodeURIComponent(assistantId)}/status?${q.toString()}`,
    {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ is_active }),
    }
  );
}

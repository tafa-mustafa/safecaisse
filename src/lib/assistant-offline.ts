import { addFlow } from "@/lib/backend";

const DRAFT_PREFIX = "safecaise_assistant_draft_v1_";
const QUEUE_KEY = "safecaise_assistant_flow_queue_v1";

export type AssistantFormDraft = {
  morning: Record<string, string>;
  evening: Record<string, string>;
  flowWalletId: string;
  flowType: "IN" | "OUT";
  flowAmount: string;
  flowLabel: string;
  updatedAt: number;
};

export type QueuedFlow = {
  id: string;
  sessionId: string;
  storeId: string;
  wallet_id: string;
  type: "IN" | "OUT";
  amount: number;
  label: string;
  createdAt: number;
};

function draftKey(storeId: string): string {
  return `${DRAFT_PREFIX}${storeId}`;
}

export function loadDraft(storeId: string): AssistantFormDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(draftKey(storeId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AssistantFormDraft;
    if (!parsed || typeof parsed !== "object") return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveDraft(storeId: string, draft: Omit<AssistantFormDraft, "updatedAt">): void {
  if (typeof window === "undefined") return;
  const payload: AssistantFormDraft = {
    ...draft,
    updatedAt: Date.now(),
  };
  try {
    localStorage.setItem(draftKey(storeId), JSON.stringify(payload));
  } catch {
    // quota / private mode
  }
}

export function clearDraft(storeId: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(draftKey(storeId));
  } catch {
    // ignore
  }
}

function readQueue(): QueuedFlow[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as QueuedFlow[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeQueue(items: QueuedFlow[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(items));
  } catch {
    // ignore
  }
}

export function enqueueFlow(item: Omit<QueuedFlow, "id" | "createdAt">): QueuedFlow {
  const q: QueuedFlow = {
    ...item,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    createdAt: Date.now(),
  };
  const next = [...readQueue(), q];
  writeQueue(next);
  return q;
}

export function pendingFlowCount(): number {
  return readQueue().length;
}

export function getQueuedFlows(): QueuedFlow[] {
  return readQueue();
}

export async function flushFlowQueue(token: string): Promise<number> {
  const items = readQueue();
  if (items.length === 0) return 0;

  let done = 0;
  const remaining: QueuedFlow[] = [];

  for (const item of items) {
    try {
      await addFlow(
        token,
        item.sessionId,
        {
          wallet_id: item.wallet_id,
          type: item.type,
          amount: item.amount,
          label: item.label,
        },
        item.storeId
      );
      done += 1;
    } catch {
      remaining.push(item);
    }
  }

  writeQueue(remaining);
  return done;
}

export interface N8nStorePayload {
  event: "store.order.created" | "store.order.status_changed";
  brand: "Kora Studio Nairobi";
  code: string;
  summary: string;
  whatsappText: string;
  data: Record<string, unknown>;
  timestamp: string;
}

export async function notifyN8nWebhook(payload: N8nStorePayload): Promise<boolean> {
  const url = process.env.N8N_STORE_WEBHOOK_URL?.trim();
  if (!url) return false;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(4000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

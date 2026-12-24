const API_VERSION = "2025-01-01";
const EXPECTED_AMOUNT = 999;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
  });
}

export async function onRequestPost({ request, env }) {
  if (!env.CASHFREE_APP_ID || !env.CASHFREE_SECRET_KEY) {
    return json({ error: "Cashfree API credentials are not configured in Cloudflare." }, 503);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid request body." }, 400);
  }

  const orderId = String(body.order_id || "");
  if (!/^nrt_[A-Za-z0-9_-]{10,45}$/.test(orderId)) {
    return json({ error: "Invalid order ID." }, 400);
  }

  const mode = env.CASHFREE_MODE === "production" ? "production" : "sandbox";
  const apiBase = mode === "production" ? "https://api.cashfree.com/pg" : "https://sandbox.cashfree.com/pg";

  try {
    const response = await fetch(`${apiBase}/orders/${encodeURIComponent(orderId)}`, {
      method: "GET",
      headers: {
        "Accept": "application/json",
        "x-api-version": API_VERSION,
        "x-client-id": env.CASHFREE_APP_ID,
        "x-client-secret": env.CASHFREE_SECRET_KEY
      }
    });

    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      console.error("Cashfree verify-order error:", response.status, result);
      return json({ error: result.message || "Could not verify this Cashfree order." }, 502);
    }

    const paid = result.order_status === "PAID" && Number(result.order_amount) === EXPECTED_AMOUNT && result.order_currency === "INR";
    return json({
      paid,
      order_id: result.order_id,
      order_status: result.order_status || "UNKNOWN",
      amount: Number(result.order_amount || 0),
      currency: result.order_currency || "INR"
    });
  } catch (error) {
    console.error("Cashfree verify-order request failed:", error);
    return json({ error: "Unable to verify payment with Cashfree. Please try again." }, 502);
  }
}

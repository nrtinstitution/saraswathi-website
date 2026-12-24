const API_VERSION = "2025-01-01";
const AMOUNT_RUPEES = 999;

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

  const name = String(body.customer_name || "").trim().slice(0, 100);
  const email = String(body.customer_email || "").trim().slice(0, 150);
  const phone = String(body.customer_phone || "").replace(/\D/g, "").slice(0, 15);

  if (name.length < 2) return json({ error: "Enter the payer's full name." }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Enter a valid email address." }, 400);
  if (!/^\d{10,15}$/.test(phone)) return json({ error: "Enter a valid 10 to 15 digit mobile number." }, 400);

  const mode = env.CASHFREE_MODE === "production" ? "production" : "sandbox";
  const apiBase = mode === "production" ? "https://api.cashfree.com/pg" : "https://sandbox.cashfree.com/pg";
  const orderId = `nrt_${Date.now()}_${crypto.randomUUID().replace(/-/g, "").slice(0, 10)}`;
  const origin = new URL(request.url).origin;

  const payload = {
    order_id: orderId,
    order_amount: AMOUNT_RUPEES,
    order_currency: "INR",
    customer_details: {
      customer_id: `nrt_${crypto.randomUUID().replace(/-/g, "").slice(0, 20)}`,
      customer_name: name,
      customer_email: email,
      customer_phone: phone
    },
    order_meta: {
      return_url: `${origin}/?cf_order_id=${encodeURIComponent(orderId)}`,
      notify_url: `${origin}/api/cashfree/webhook`
    },
    order_note: "Saraswati by NRT Institutions programme fee"
  };

  try {
    const cashfreeResponse = await fetch(`${apiBase}/orders`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "x-api-version": API_VERSION,
        "x-client-id": env.CASHFREE_APP_ID,
        "x-client-secret": env.CASHFREE_SECRET_KEY,
        "x-idempotency-key": crypto.randomUUID()
      },
      body: JSON.stringify(payload)
    });

    const result = await cashfreeResponse.json().catch(() => ({}));
    if (!cashfreeResponse.ok) {
      console.error("Cashfree create-order error:", cashfreeResponse.status, result);
      return json({ error: result.message || "Cashfree could not create the order. Check your API keys and domain configuration." }, 502);
    }

    if (!result.payment_session_id || !result.order_id) {
      console.error("Cashfree create-order response missing session:", result);
      return json({ error: "Cashfree did not return a payment session." }, 502);
    }

    return json({
      order_id: result.order_id,
      payment_session_id: result.payment_session_id,
      amount: AMOUNT_RUPEES,
      currency: "INR",
      mode
    });
  } catch (error) {
    console.error("Cashfree create-order request failed:", error);
    return json({ error: "Unable to connect to Cashfree. Please try again." }, 502);
  }
}

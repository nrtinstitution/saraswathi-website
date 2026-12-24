// Cashfree sends signed server-to-server webhook events to this endpoint.
// Verify the signature against the exact raw request body before processing.
function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function onRequestPost({ request, env }) {
  if (!env.CASHFREE_SECRET_KEY) {
    return new Response("Webhook secret is not configured", { status: 503 });
  }

  const signature = request.headers.get("x-webhook-signature") || "";
  const timestamp = request.headers.get("x-webhook-timestamp") || "";
  const rawBody = await request.text();
  if (!signature || !timestamp || !rawBody) {
    return new Response("Missing webhook signature, timestamp or body", { status: 400 });
  }

  try {
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(env.CASHFREE_SECRET_KEY),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );
    const signed = await crypto.subtle.sign(
      "HMAC",
      key,
      new TextEncoder().encode(timestamp + rawBody)
    );
    const bytes = new Uint8Array(signed);
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    const expectedSignature = btoa(binary);

    if (!safeEqual(signature, expectedSignature)) {
      return new Response("Invalid webhook signature", { status: 401 });
    }

    const event = JSON.parse(rawBody);
    const orderId = event?.data?.order?.order_id || event?.data?.order_id || "unknown";
    const eventType = event?.type || event?.event_type || "unknown";
    const paymentStatus = event?.data?.payment?.payment_status || event?.data?.order?.order_status || "unknown";

    // Cloudflare Worker logs can be viewed in the Workers & Pages dashboard.
    // For business records, connect a database (for example Cloudflare D1).
    console.log("Verified Cashfree webhook", { orderId, eventType, paymentStatus });
    return new Response("OK", { status: 200 });
  } catch (error) {
    console.error("Cashfree webhook verification failed:", error);
    return new Response("Invalid webhook", { status: 400 });
  }
}

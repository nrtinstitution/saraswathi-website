export async function onRequestGet({ env }) {
  if (!env.CASHFREE_APP_ID || !env.CASHFREE_SECRET_KEY) {
    return Response.json({ error: "Cashfree API credentials are not configured in Cloudflare." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
  const mode = env.CASHFREE_MODE === "production" ? "production" : "sandbox";
  return Response.json({ amount: 999, currency: "INR", mode }, { headers: { "Cache-Control": "no-store" } });
}

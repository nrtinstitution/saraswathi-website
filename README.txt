SARASWATI BY NRT INSTITUTIONS — CLOUDFLARE PAGES + CASHFREE

Files
- public/index.html: Final website HTML.
- functions/api/cashfree/config.js: Public checkout mode/amount configuration.
- functions/api/cashfree/create-order.js: Creates a ₹999 INR Cashfree order server-side.
- functions/api/cashfree/verify-order.js: Checks the order directly with Cashfree.
- functions/api/cashfree/webhook.js: Verifies Cashfree webhook signatures and logs verified events.

IMPORTANT
- The website is configured for ₹999 INR. The server enforces this amount; it is not taken from the browser.
- Cashfree App ID and Secret Key are not in the HTML. Add them as Cloudflare encrypted secrets.
- Start in sandbox/test mode. Switch to production only after Cashfree approves the website and you have live API keys.
- Add/whitelist your final domain in Cashfree before testing Checkout.
- The Cashfree website domain must match the deployed site domain.
- EmailJS remains configured with the supplied Public Key, Service ID and Template ID. Confirm the EmailJS template's To Email is nrtinstitutions@gmail.com.

CLOUDFLARE SETUP
1. Unzip this project.
2. Install Node.js on your computer if it is not already installed.
3. Open a terminal in this project folder and run: npm install
4. Login: npx wrangler login
5. Create a Cloudflare Pages project named: saraswati-nrt
6. Add these settings in Cloudflare Dashboard > Workers & Pages > saraswati-nrt > Settings > Variables and Secrets:
   - CASHFREE_MODE = sandbox  (plain-text variable)
   - CASHFREE_APP_ID = your Cashfree sandbox App ID (encrypted secret)
   - CASHFREE_SECRET_KEY = your Cashfree sandbox Secret Key (encrypted secret)
7. Deploy using: npm run deploy
8. In Cashfree Dashboard, whitelist the exact deployed website domain for web checkout.
9. Test a payment end-to-end with Cashfree sandbox credentials.
10. In Cashfree Dashboard, register the webhook URL https://YOUR-DOMAIN/api/cashfree/webhook for payment success/failure events. The endpoint verifies Cashfree signatures and logs verified order events in Cloudflare logs.
11. For live payments, set CASHFREE_MODE=production and replace both keys with your live App ID and Secret Key; then redeploy.

LOCAL PREVIEW
- Set the same variables locally in a .dev.vars file (do not upload it):
  CASHFREE_MODE=sandbox
  CASHFREE_APP_ID=your_sandbox_app_id
  CASHFREE_SECRET_KEY=your_sandbox_secret_key
- Run: npm run dev

EMAILJS
- EmailJS Public Key: XSaLwqccHjiN3vRyS
- EmailJS Service ID: nrt
- EmailJS Template ID: template_v72xqr9
- Recipient should be set in the EmailJS template dashboard to nrtinstitutions@gmail.com.
- Template variables used: parent_name, student_name, parent_email, phone, grade, preferred_date, message, booking_submitted_at.

SECURITY / PRODUCTION NOTES
- Never put CASHFREE_SECRET_KEY in index.html or commit .dev.vars.
- Cashfree webhook events are signature-verified and logged by the included endpoint. For durable transaction records, connect Cloudflare D1 or another database; the included code does not currently store a payment ledger. The page independently checks order status with Cashfree before displaying a verified success message.
- Keep website contact, privacy, terms, and refund/cancellation details accurate and visible for Cashfree review.

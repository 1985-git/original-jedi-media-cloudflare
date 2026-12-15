# Enable direct website enquiries

In Cloudflare Pages, select this Git branch. Keep build command blank and output directory `.`. Start with the preview.

1. In [Cloudflare Email Service](https://developers.cloudflare.com/email-service/), use a verified sending domain and verify `info@originaljedimedia.com` as a destination if required by your plan. Do not change inbound mail records for the contact form.
2. In **Pages → Settings → Variables and Secrets**, add `CONTACT_CF_ACCOUNT` (account ID), `CONTACT_FROM` (verified From address), and the encrypted `CONTACT_EMAIL_TOKEN` (Cloudflare token restricted to Email Sending in that account).
3. Add the exact preview and production hostnames to a [Turnstile widget](https://developers.cloudflare.com/turnstile/get-started/). Set `CONTACT_TURNSTILE_KEY` (site key) and encrypted `CONTACT_TURNSTILE_SECRET`. Set these values for both deployment environments as needed; never commit the credentials.
4. Redeploy. Send a form test with **Website form test** in the message and confirm arrival at `info@originaljedimedia.com` before connecting the live domain. The form fails visibly until configured and includes the direct contact address as a backup.

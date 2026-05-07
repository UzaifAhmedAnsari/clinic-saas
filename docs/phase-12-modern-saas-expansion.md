# Phase 12 — Modern SaaS Expansion

Phase 12 upgrades ClinicOps from a functional polished MVP into a more complete SaaS-style product experience.

## Added

- Richer landing page with stronger hero, social proof, product cards, testimonials, and product-grade copy.
- Expanded public navigation and footer.
- New public pages:
  - `/solutions`
  - `/integrations`
  - `/enterprise`
  - `/help`
  - `/resources`
  - `/resources/email-templates`
  - `/blog`
- Chatbot-style support assistant available on the marketing site and authenticated workspaces.
- Sales/contact form connected to backend support message storage.
- Forgot password and reset password pages.
- Password reset token storage and one-time token validation.
- Email template renderer and preview API.
- Social login readiness endpoint and UI provider buttons for Google, GitHub, Apple, and Microsoft.
- Mock Stripe-style checkout session APIs.
- Subscription, checkout session, social account, support message, and password reset models.
- Super Admin subscription page can start mock checkout.
- Checkout simulator pages.

## Local verification

```bash
npm run db:generate
npm run db:migrate
npm run verify:phase12
npm run dev
```

## New API endpoints

```txt
POST /api/v1/auth/forgot-password
POST /api/v1/auth/reset-password
POST /api/v1/auth/social-intent
POST /api/v1/support/chat
POST /api/v1/support/contact-sales
POST /api/v1/support/workspace-chat
GET  /api/v1/email-templates
GET  /api/v1/email-templates/:key/preview
GET  /api/v1/billing/plans
POST /api/v1/billing/checkout-sessions
GET  /api/v1/billing/checkout-sessions/:sessionId
POST /api/v1/billing/checkout-sessions/:sessionId/complete
GET  /api/v1/clinics/:clinicId/subscriptions
POST /api/v1/webhooks/stripe
```

## Notes

- Social login provider UI is present. Real OAuth requires provider credentials and callback handling.
- Stripe checkout is mocked locally so the product can be tested without processing real payments.
- Email delivery is template-rendered locally. Production delivery should connect SendGrid, Resend, Postmark, SES, or similar.

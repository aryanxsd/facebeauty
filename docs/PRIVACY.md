# Privacy — data inventory (for the lawyer review)

The user-facing policy is at `/privacy` (copy in `apps/web/src/i18n/en.ts`, `legal.privacy`). This file
lists exactly what the code collects, where it lives and how to delete it, so the policy can be checked
against reality. **Not legal advice. To be reviewed by a lawyer before launch.**

## What is collected

| Data                                                                         | Where                                            | Personal?                                    | Why                                          | Kept                                                                                                                                                                              |
| ---------------------------------------------------------------------------- | ------------------------------------------------ | -------------------------------------------- | -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Face photo                                                                   | Browser memory only, during the photo step       | Yes (biometric-adjacent)                     | Suggest possible answers                     | Never sent, logged or stored; canvas wiped and camera stopped right after capture; cleared when leaving the step. Photo step is hidden while all hints are off (current default). |
| Questionnaire answers                                                        | `routine_requests`                               | No name or contact; not directly identifying | Build routine, stats                         | [RETENTION PERIOD]                                                                                                                                                                |
| Routine shown (snapshot)                                                     | `routine_requests.result`                        | No                                           | Show the same routine later                  | As above                                                                                                                                                                          |
| Source code (`?src=`)                                                        | `routine_requests.src`, `events.src`             | No                                           | Campaign stats                               | As above                                                                                                                                                                          |
| Random visit ID                                                              | Cookie `rf_sid` (180 days), `events.session_id`  | Pseudonymous                                 | Count visits and clicks                      | As above                                                                                                                                                                          |
| Events (start, photo used/skipped, routine shown, product click, lead saved) | `events`                                         | Pseudonymous                                 | Test metrics                                 | As above                                                                                                                                                                          |
| Email or WhatsApp number                                                     | `leads.contact`                                  | **Yes**                                      | Send the routine, only with explicit consent | Until deletion request or [RETENTION PERIOD]                                                                                                                                      |
| Consent wording version + time                                               | `leads.consent_text_version`, `leads.consent_at` | Linked to contact                            | Proof of consent                             | Deleted with the lead                                                                                                                                                             |
| IP address                                                                   | Server memory (rate limiter), for ≤ 15 minutes   | Yes                                          | Abuse protection                             | Never written to disk or the database by our code. The host's own access logs may record IPs: check the chosen host's settings.                                                   |
| Purchases                                                                    | `external_conversions` (from affiliate reports)  | No (order refs only)                         | Test metrics                                 | [RETENTION PERIOD]                                                                                                                                                                |
| Stats sign-in                                                                | Cookie `rf_stats` (12 h, path `/internal`)       | Team only                                    | Protect stats page                           | 12 hours                                                                                                                                                                          |

Not collected: names, accounts, passwords, payment details, location, device fingerprints, third-party
analytics or advertising cookies.

## Deletion requests

```
pnpm leads:delete someone@example.com      # any formatting of the same email / phone works
pnpm leads:delete "+91 98765 43210"
pnpm leads:delete --id <lead-uuid>
```

This removes the contact and consent record. The anonymous routine and events stay (they don't
contain contact details). Record the request date and completion date outside the database.

## Third parties

- **Stores / affiliate networks**: only when the user clicks a product link (`/go/...` redirects them).
  We send nothing about the user; the store sees a normal visit, plus an affiliate tag once real
  affiliate links are added.
- **Hosting and database provider** (to be chosen): processes all stored data on our behalf. Check
  data location and processing terms.
- **Email/WhatsApp sending** (to be chosen): if a provider is used to send routines, it receives the
  contact and the routine. Update the policy when chosen.

## Open items for the lawyer

- Consent wording (`leads.consent` in en.ts) and whether it meets DPDP Act 2023 requirements.
- Retention periods ([RETENTION PERIOD] placeholders).
- Grievance officer and contact details.
- Whether the optional on-device photo step needs extra notice even though nothing leaves the device.
- Age gate: self-declared 18+.

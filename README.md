# Sinch for Gladys Assistant

**Unofficial**, not affiliated with Sinch. Never tested with a real Sinch account yet: the API format
comes from the public documentation of the Sinch SMS REST API (read on 2026-12-03); the tests run
against a fake server built from it.

A Gladys Assistant external integration that sends SMS from your scenes through your own
[Sinch](https://www.sinch.com/) account and its SMS REST API (service plan ID and API token), paid by
your Sinch account. Send only: nothing is received. Sinch stopped selling this API to new customers
on 15 April 2026: it is meant for the accounts that already have it.

- One scene action, "Send an SMS (Sinch)": a text, some of the allowed numbers (or all), and the
  outputs `sent`, `not_sent`, `message_ids`, `truncated`.
- Two buttons: "Check the account" (no message) and "Send a test SMS".
- The region of the account picked from a list (`us`, `eu`, `au`, `br`, `ca`): one fixed host each,
  `https://<region>.sms.api.sinch.com`.
- Messages only to the numbers listed in the configuration (international format, 10 at most), read
  again before each request.
- No message at any other time. A cap per rolling 24 hours of SMS parts (1 to 200), kept across a
  restart while `/data` reads and writes (otherwise 2 SMS per 24 hours at most); never a second try
  of a message that may have left; one request at a time; a pause after a 429 or a 5xx; a token
  refused for sending never used again by a scene.
- Numbers masked in the logs; GSM 7-bit or Unicode chosen per text, with an optional "simplify
  accents" mode and a maximum number of parts per message, also sent to Sinch as
  `max_number_of_message_parts`.

API: `POST https://<region>.sms.api.sinch.com/xms/v1/{service_plan_id}/batches` to send and `GET` of
the same path to check (Bearer token), documented on
[developers.sinch.com](https://developers.sinch.com/docs/sms/api-reference/).

Guides: [English](docs/en.md) · [Français](docs/fr.md).

## Development

```bash
npm install
npm test                 # node --test, virtual clock and a scripted API
npm run lint && npm run format:check
node scripts/mutants.mjs # mutation check of the guards (use memcap)
```

Requires Gladys 5.1.0 or later. Licence: Apache-2.0 (`LICENSE`); notices in
`THIRD_PARTY_NOTICES.md`.

Sinch and its logo are trademarks of their respective owner. This integration is unofficial and is not affiliated with, endorsed or sponsored by Sinch.

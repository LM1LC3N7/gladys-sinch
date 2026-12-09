# TODO

## Before announcing

- [ ] Test with a real Sinch account (SMS REST API, service plan ID and token):
      "Check the account", a test SMS, a scene with two allowed numbers, an
      alpha tag sender, no sender with and without a default originator, a
      401 with a revoked token, a wrong region, a wrong service plan ID.
- [ ] Test on a real Gladys 5.1+: install, status, the scene action and its
      outputs read by the next action, the two buttons.
- [ ] Turn on "Private vulnerability reporting" (SECURITY.md points there).
- [ ] Add the `gladys-assistant-integration` topic to publish in the store
      (after the first release: the store validator needs the GHCR image).
- [ ] Store field left out of the manifest: `keywords` (SMS, Sinch, text,
      notification, alert).

## Decisions

- Version 0.1.0 set by hand (package.json, lock, manifest, `docker_image`)
  when leaving the template.
- Built on gladys-clicksend 0.1.1 (approved, lot 26): queue, /data, cap,
  pause, refusal, spare budget, "may have left", allowed numbers. Calls left
  out (Sinch voice is another API). Differences below.
- Sinch SMS REST API, service plan ID authentication (Bearer token, plan ID in
  the path). The API reached end of sale on 2026-04-15 (existing customers
  only; new ones go to the Conversation API): said in the manifest and docs.
  OAuth 2.0 (project ID, key ID and secret) and the Conversation API are out
  of v1.
- Region of the account chosen in the configuration (`select`: us, eu, au,
  br, ca; default `us`, Sinch's general host): one fixed host each, never a
  typed host (`Object.hasOwn` on the fixed table, `__proto__`/`constructor`
  fall back to `us`). The region is part of the credentials (a token is
  refused by another region's host): changing it lifts a refusal.
- Service plan ID: letters and digits only, 8 to 64 (it goes into the path).
- One batch per recipient (`to: [number]`): a timeout then leaves one message
  uncertain, not all of them, and the cap is counted message by message.
- `delivery_report: "none"` (no callback, nothing received),
  `client_reference: "gladys"`, `type: "mt_text"`, and
  `max_number_of_message_parts` = the parts the module counted: Sinch refuses
  to split more, so the cap never undercounts what is billed.
- A 2xx is "taken" only with a batch `id` (letters and digits, 8 to 64) and
  `canceled` not true. Anything else (Sinch documents that a 201 may carry an
  error object, without saying what it means for the message) is "may have
  left": counted, never sent again.
- Statuses documented by Sinch as a request not performed give the slot back:
  400, 401, 403, 404 (no body), 405, 415; also 429, a redirect and a
  connection refused before sending. Any other 4xx (408, 409, 413, 422, 499…)
  is "may have left". 403 codes: `blocked_account` (lasting status, stops the
  next recipients), `illegal_number_type` (that number only),
  `missing_callback_url` and `unknown_group` (invalid). 404 = unknown service
  plan in that region: lasting status, stops the next recipients.
- Refused credentials (401 on a send): two 8-bit salted fingerprints of
  region + plan ID + token (labels a and b); during a run, any change lifts
  the refusal (compared in memory).
- "Check the account": `GET .../batches?page=0&page_size=1`, shows `count`
  (batches of the last 14 days). Secondary route: its 401 never marks the
  credentials refused for the scenes; its success lifts a refusal (proves the
  three values good); a 429/5xx there pauses like a send.
- /data unreadable, too slow, or a save that fails: spare budget in memory, 2
  SMS parts per rolling 24 hours (fiche §5, lot 26).
- No `countries` (worldwide), so `gladys_version: ">=5.1.0"`; category
  `notifications`.
- Test credentials are built at run time (`[...].join('')`), never a literal
  in a real token format.
- CI: `timeout-minutes: 30` added to both jobs of `.github/workflows/ci.yml`
  (as in gladys-clicksend).
- Logo (2026-12-09): permitted. Official logo from the header of https://sinch.com (/wp-content/themes/simpletexting-theme-blank/assets/images/logo-sinch.svg); https://sinch.com/legal/terms-and-conditions/ has no logo clause. Trademark holder not readable on the site (footer only says Copyright Sinch): "their respective owner".

## To confirm

- [ ] Whether Sinch answers 429 with a `Retry-After` (not documented; the
      module pauses 60 s, doubled, when absent).
- [ ] What Sinch answers when the text needs more parts than
      `max_number_of_message_parts` (a GSM extended character on a part
      boundary may need one more than the module counts): a 400 gives the
      slot back; a 201 that is not a batch is "may have left".
- [ ] Whether a wrong region answers 401 (assumed) or 404.
- [ ] The answer of a 201 that "may be an error" (documented, not shown).
- [ ] Whether the list of batches answers 403 for a token that may send.

## Ideas

- A `communication` channel (send-only, `contact_schema` per user) once the
  core lets a channel refuse the system messages.
- Delivery reports (needs an inbound webhook, Gladys Plus).
- OAuth 2.0 authentication, the Conversation API SMS channel (the route Sinch
  gives new customers).

## Next patch

- Review r1 minors (`_lots/lot27/reviews/sinch-r1.md`): 429 is not documented as "not processed" (note in To confirm, add a mutant); an entry stays in /data after a late refusal (`src/app.js:601`); the real-clock test lets a 48 h window pass, tighten to 24-30 h; `partsOf` ignores that an extension character never straddles two parts (306 septets counted 2 parts, real split 3); a non-string region makes `restore()` throw; a 3xx is reported as "nothing sent".
- `test/realclock.test.js`: `budget: 55_000` at ×9600 leaves ~5.7 ms of real time (seen in bird-sms r1 and clickatell r1); give a real budget and assert the sends happened.

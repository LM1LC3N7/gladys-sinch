# Third-party notices

This integration is licensed under the Apache License 2.0 (see `LICENSE`). Its
code is its own: no third-party code is copied or ported.

## Sinch SMS REST API

At run time the integration calls the Sinch SMS REST API at the host of the
region chosen in the configuration (`https://us.sms.api.sinch.com`,
`https://eu.sms.api.sinch.com`, `https://au.sms.api.sinch.com`,
`https://br.sms.api.sinch.com` or `https://ca.sms.api.sinch.com`):
`POST /xms/v1/{service_plan_id}/batches` to send an SMS and
`GET /xms/v1/{service_plan_id}/batches` to check the credentials, with the
service plan ID and API token of the user's own Sinch account. The request and
answer formats come from the public Sinch documentation
(`https://developers.sinch.com/docs/sms/api-reference/`), read on 2026-12-03 to
learn the field names and status codes only; nothing of it is shipped in this
repository nor in the Docker image. Using the API is subject to the Sinch terms
of the user's account. "Sinch" is a name of its owner, used here only to say
which service is called.

## Runtime dependency

- `@gladysassistant/integration-sdk` (Apache-2.0), the Gladys SDK.

Sinch and its logo are trademarks of their respective owner. This integration is unofficial and is not affiliated with, endorsed or sponsored by Sinch.

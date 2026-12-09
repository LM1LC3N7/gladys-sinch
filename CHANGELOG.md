# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [0.1.2] - 2026-12-09

### Changed

- Cover: the official logo of Sinch (with its trademark notice)

## [0.1.1] - 2026-12-04

### Added

- The scene action "Send an SMS (Sinch)": a text to some or all of the allowed
  numbers, through the Sinch SMS REST API; outputs `sent`, `not_sent`,
  `message_ids` (batch IDs) and `truncated`.
- The region of the account chosen in the configuration (US, Europe,
  Australia, Brazil, Canada), each with its fixed Sinch host; the service plan
  ID and the API token of the account.
- The buttons "Check the account" (no message sent) and "Send a test SMS".
- Allowed numbers (international format, 10 at most): no message goes
  anywhere else; the list is read again before each request.
- A cap of SMS parts per rolling 24 hours (1 to 200, 20 by default), kept in
  `/data` across a restart, with a spare budget of 2 SMS per 24 hours while
  `/data` cannot keep it; a maximum number of parts per message (1 to 10, the
  text cut beyond, also sent to Sinch); GSM 7-bit or Unicode chosen per text,
  accents kept or simplified.
- No second try of a message that may have left (timeout, cut connection,
  5xx, an answer without a batch ID); one request at a time; a pause after a
  429 (Retry-After, 60 s to 6 h) or a 5xx (60 s, doubled, 6 h at most); a
  token refused for sending (401) never used again by a scene until the
  credentials change or a button succeeds.
- Numbers masked in the logs; the token and the service plan ID never logged
  nor kept in `/data`.
- `THIRD_PARTY_NOTICES.md`, shipped in the image with `LICENSE`.

[Unreleased]: https://github.com/LM1LC3N7/gladys-sinch/compare/v0.1.2...HEAD
[0.1.2]: https://github.com/LM1LC3N7/gladys-sinch/compare/v0.1.1...v0.1.2
[0.1.1]: https://github.com/LM1LC3N7/gladys-sinch/releases/tag/v0.1.1

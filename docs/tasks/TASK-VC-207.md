# VC-207

## Objective
Let integrators show and decide entry requests from their own page through the embed SDK.

## Scope
- `accessToken` option: identifies the host; goes in the URL fragment only.
- `approvalPanel: false`: hides the list inside the room.
- `approveAdmission(id, meeting)` / `refuseAdmission(id)` commands.
- Typed events `admissionsChanged`, `admissionRequested/Approved/Refused/Left`, `admissionError`, `entryStatusChanged`.
- README section and version 0.3.0. Unrelated options and URLs stay the same.

## Definition of done
accessToken travels only in the URL fragment; approvalPanel false hides the built-in panel; approveAdmission/refuseAdmission send the commands; entry events are typed and documented; smoke test covers them; existing URLs are unchanged.

## Decisions and findings
- Accepted: the token is never a query parameter, so it does not reach server logs or the Referer header.
- Accepted: additive minor version; a page on 0.2.0 keeps working and can use postMessage directly.
- Accepted (review): event completeness is solved in the room and the API (`?recent=1`, `connected` changes); the SDK only forwards events and needed no code change.
- Integration contract published on NEFT-935, comment `cmybpj6990d0xjxrn33dxesk5`, marked as not live until the deployment.
- Accepted (second reading, `meeting` became required in the third): `approveAdmission(id, meeting?)` names the meeting being decided; the README describes events as live notices, not a history.
- Accepted (third reading): `meeting` is required in the signature; without it the room answers `MEETING_REQUIRED`. 0.3.0 was never published, so no caller breaks. The README promises neither delivery nor order of single events.
- Known limit, reported to the operator: a host who never ends nor empties the room keeps consecutive people in one encounter and one host recording. Splitting it needs realtime and the recorder to cut a live session; the previous approval is revoked and the docs warn to end first.
- Accepted (fourth reading): the SDK adds `pageReloaded=1` only to the first frame of a call, on a page whose navigation was a reload, within 30 s.
- Accepted (fifth reading): the SDK says `pageReloaded=1` only for a call whose frame was on the screen when the page was reloaded (noted at `pagehide`). A call taken down before, or opened again, asks again. No time window any more. Supersedes the 30 s rule.
- Implemented: the note of the SDK carries its time and counts only if written after the reloaded page started loading (`Date.now() - performance.now()`), which holds for the page being reloaded and for no page before it. The address must also match, because the clock can be set back between the two pages.
- Known limit: 0.3.0 is not on npm yet (0.2.0 is); the public docs say so and point to the iframe commands.

## Readers of changed state
none: only new optional options, methods and events.

## Implementation and verification
`npm test` (11 checks) and `npm run build` (strict type check of the declarations; the package ships its sources) pass.

## Product verification
Evidence: `test/smoke.mjs` 11 passed, with the case of another page read under a clock set back: the fragment, `approvalPanel=0`, both commands, `approveAdmission` with its `meeting`, and a default URL with none of them.
Evidence: Local stack test t4 passed 8/8: the same commands and events decided a real entry from a cross-site parent page, and each request and outcome was announced once. Test t8 passed 7/7: an approval with the number of a previous meeting returned `CALL_MEETING_ENDED`.
Evidence: Jest test of the room passed: a page command without `meeting` is answered with `MEETING_REQUIRED` and nothing reaches the API.
Evidence: Local stack test t10 passed 4/4 with the real SDK in a cross-site page: a reload of the page keeps the approval, a new opening asks again.
Evidence: Local stack test t10 passed 6/6 with the real SDK: a call taken down before the reload asks again, and a guest tab that then opens the host link enters with another session.
Evidence: Local stack test t11 passed 2/2: a page of the same site without the SDK was opened in between and reloaded; the SDK imported there later rendered the request form again, without `pageReloaded`.
Self-critique: a senior reviewer asked whether an event can disappear between two polls. It could; the room now reads recent outcomes too, and the README points to webhooks for the full history.

## Delivery and next steps
Published to npm by a GitHub Release (`publish.yml`).

## Memory
Agent memories 20261231143933661217, 20261231143935499554, 20261231143938021943.

# VC-207

## Objective
Let integrators show and decide entry requests from their own page through the embed SDK.

## Scope
- `accessToken` option: identifies the host; goes in the URL fragment only.
- `approvalPanel: false`: hides the list inside the room.
- `approveAdmission(id)` / `refuseAdmission(id)` commands.
- Typed events `admissionsChanged`, `admissionRequested/Approved/Refused/Left`, `admissionError`, `entryStatusChanged`.
- README section and version 0.3.0. Unrelated options and URLs stay the same.

## Definition of done
accessToken travels only in the URL fragment; approvalPanel false hides the built-in panel; approveAdmission/refuseAdmission send the commands; entry events are typed and documented; smoke test covers them; existing URLs are unchanged.

## Decisions and findings
- Accepted: the token is never a query parameter, so it does not reach server logs or the Referer header.
- Accepted: additive minor version; a page on 0.2.0 keeps working and can use postMessage directly.

## Readers of changed state
none: only new optional options, methods and events.

## Implementation and verification
`npm test` (10 checks) and `npm run build` (strict type check of the declarations; the package ships its sources) pass.

## Product verification
Evidence: `test/smoke.mjs` checks the fragment, `approvalPanel=0`, both commands and that the default URL has none of them (10 passed).
Evidence: the same commands and events decided a real entry from a cross-site parent page against the local stack (t4, 8/8).
Self-critique: a senior reviewer would ask that a rejected decision be visible to the integrator; `admissionError` with its code was added, typed and documented.

## Delivery and next steps
Published to npm by a GitHub Release (`publish.yml`).

## Memory
Link reusable decisions and verified findings saved through the memory MCP; do not copy every log or invent a memory entry.

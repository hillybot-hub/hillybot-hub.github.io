---
title: OTP verification bypass during the signup process
date: 2026-12-13
summary: The signup request carried a flag that told the server whether to require email verification. Setting it to false created a working account with no OTP and no proof of owning the email address.
tags: [authentication, client-side-enforcement, hackerone]
program: Undisclosed program
platform: HackerOne
weakness: Client-Side Enforcement of Server-Side Security
severity: High (7.5)
status: Closed as duplicate
reported: 2026-09-29
---

> **About the target.** This report was not publicly disclosed, so I have anonymised it. The site below is a made-up name, `www.northgate-arena.example`, and I removed identifiers from the request. The behaviour described is what I reported.

## Summary

The registration form of the target site asks new users to confirm their email address with a one-time code. The signup request itself contained a field, `requiresActivation`, that told the server whether verification was needed. The server accepted whatever value the client sent. With the field set to `false`, the account was created straight away, with no code and no proof that I owned the email address.

## Steps to reproduce

1. Open the site's registration page.
2. Open your browser's developer tools, or route the traffic through an intercepting proxy such as Burp Suite.
3. Fill in the form with any details. The email can be any address, including one on a domain you do not own.
4. Submit the form and intercept the `POST` request to the registration endpoint.
5. In the JSON body, find `"requiresActivation": true`.
6. Change it to `"requiresActivation": false` and forward the request.
7. The account is created immediately, without any email verification step.

The request, with identifiers removed and unrelated fields trimmed:

```http
POST /api/account/register HTTP/2
Host: www.northgate-arena.example
Content-Type: application/json
Origin: https://www.northgate-arena.example
Referer: https://www.northgate-arena.example/register

{
  "emailAddress": "<an address I do not control>",
  "password": "<test password>",
  "firstName": "<name>",
  "lastName": "<name>",
  "requiresActivation": false
}
```

To show that ownership was never checked, I registered with an address on the target's own domain, which I do not control, and it was accepted.

## Expected vs actual

**Expected:** the server enforces email verification no matter what the client sends. A flag like `requiresActivation` should be ignored, or set only by the server.

**Actual:** the server trusted the client's value. Whoever controlled the request controlled whether verification happened.

## Impact

Anyone could create an account for any email address, without proving they owned it.

My report also listed further consequences, such as blocking the real owner of an address from registering, or gaining access to features tied to a company email domain. I did not demonstrate any of those, so I am not claiming them here. What the report proves is the missing verification.

## Outcome

| | |
|---|---|
| Weakness | Client-Side Enforcement of Server-Side Security |
| Severity on the report | High, 7.5 |
| Reported | 29 September 2026 |
| Result | Closed as a duplicate, no bounty |

A HackerOne agent closed it as a duplicate about six minutes after I submitted it. The notice said an earlier report covered the same endpoint and the same mechanism for creating accounts without email verification.

## Takeaway

When a request contains a field that controls a security step, such as `requiresActivation`, `verified` or `isAdmin`, change it and see if the server follows. Here a single client-side boolean decided whether verification happened.

Although this was a duplicate, simple bugs can be impactful. One client-side boolean was enough to skip email verification, and the report carried a High (7.5) rating. The duplicate notice said someone had already reported the same flaw, so a bug this simple is also one that others are likely to find.

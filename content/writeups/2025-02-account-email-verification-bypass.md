---
title: Email verification bypass, an account could be created with someone else's email address
date: 2026-12-13
summary: By changing the email address on the verification page after verifying my own address, I finished signup with an address I did not own.
tags: [authentication, business-logic, hackerone]
program: Sony (PlayStation)
platform: HackerOne
weakness: Business Logic Errors
severity: High (7.5)
status: Closed
reported: 2025-02-27
affected_url: https://www.playstation.com/en-us/playstation-network/
affected_label: Where the bug was, the PlayStation Network sign-in
---

## Summary

Signing up for a PlayStation Network account requires verifying your email address. I found that the check confirmed one address while the account was finished with another. By swapping the address on the verification page, I created an account using an email address that belongs to someone else, without having any access to it.

## Steps to reproduce

1. Go to the [PlayStation Network sign-in page](https://www.playstation.com/en-us/playstation-network/) and choose **Create an account**.
2. Fill in the required details, using an email address you control (the attacker's address).
3. Before verifying, change the email address on the verification page to the victim's address.
4. Verify using the email that was sent to your own address.
5. On the verification page where you changed the address, click **Already verified**.
6. The account is created with the victim's email address.

The proof for this report was attached to the original report as a file, and it is not reproduced here.

## What this shows

The verification step confirmed my own address, but the account ended up registered to the address I had swapped in. Nothing in the flow checked that the verified address and the final address were the same one.

## Impact

Anyone could create an account using an email address they do not own, without receiving anything at that address. The report states the impact as a lack of email verification.

In a comment on the report I explained why I rated availability impact as low: an address already used for an account is no longer available to its real owner for signing up. That is my reasoning about the consequence, and the proof in the report stops at the account being created.

## Outcome

| | |
|---|---|
| Weakness | Business Logic Errors |
| Severity | High, 7.5 |
| Reported | 27 February 2025 |
| Status | Closed |

## Takeaway

When a flow verifies an email address, change the address partway through and see which one the server ends up trusting. The check is only meaningful if the address that was verified is the same one the account is created with.

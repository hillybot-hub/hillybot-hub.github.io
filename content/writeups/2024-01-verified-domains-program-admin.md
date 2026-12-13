---
title: Program admins could add verified domains to an organization
date: 2026-12-13
summary: HackerOne's docs say only organization admins can add a verified domain. A program admin who was not an organization admin could still add one by opening a direct URL.
tags: [access-control, privilege-escalation, hackerone]
program: HackerOne
platform: HackerOne
weakness: Improper Access Control - Generic
severity: Low (3.4, as rated by HackerOne)
status: Resolved
reported: 2024-01-17
disclosed: 2024-03-07
report_url: https://hackerone.com/reports/2323303
---

## Summary

HackerOne's [domain verification documentation](https://docs.hackerone.com/en/articles/8490190-domain-verification) says that only an organization admin can add a verified domain. I found a way around that: an account that was a program admin but not an organization admin could still add one.

## Steps to reproduce

1. Create a sandbox.
2. Give your account the program admin permission, then remove the organization admin permission. The order matters: add program admin first.
3. Open `https://hackerone.com/<program you are admin of>/domain_ownerships/new`.
4. From that page, add a verified domain to the organization.

## What this shows

With the organization admin role removed, the direct URL still worked and the domain was added. So the restriction described in the documentation was not applied on that page.

## Impact

A program admin could use a feature that was meant to be limited to organization admins, a small privilege escalation. The report does not go further than adding the domain, so I don't claim anything beyond that.

## Outcome

| | |
|---|---|
| Weakness | Improper Access Control - Generic |
| Rating | Low, 3.4, set by HackerOne |
| State | Resolved |
| Reported | 17 January 2024 |
| Disclosed | 7 March 2024 |

The full report is public: [hackerone.com/reports/2323303](https://hackerone.com/reports/2323303).

## Takeaway

When the documentation says a feature is limited to one role, try the feature's URL directly with a lower role. A hidden or missing button doesn't prove the server enforces the limit.

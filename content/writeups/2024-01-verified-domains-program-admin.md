---
title: Program admins could add verified domains to an organization
date: 2026-12-13
summary: HackerOne's docs say only organization admins can add a domain. A program admin who was not an organization admin could still add one by opening a direct URL.
tags: [access-control, privilege-escalation, hackerone]
program: HackerOne
platform: HackerOne
weakness: Improper Access Control - Generic
severity: Low (3.4)
bounty: $882
status: Resolved
reported: 2024-01-17
resolved: 2024-02-28
disclosed: 2024-03-07
report_url: https://hackerone.com/reports/2323303
---

## Summary

HackerOne's [domain verification documentation](https://docs.hackerone.com/en/articles/8490190-domain-verification) says that only an organization admin can add a verified domain. I found a way around that: an account that was a program admin but not an organization admin could still add a domain ownership to the organization.

One correction to the report's wording, from HackerOne's own analysis: the domain was added in an **unverified** state. It still had to be verified before use, for example with a DNS text record. The title says "verified" because that is what I filed it as.

## Steps to reproduce

1. Create a sandbox.
2. Give your account the program admin permission, then remove the organization admin permission. The order matters: add program admin first.
3. Open `https://hackerone.com/<program you are admin of>/domain_ownerships/new`.
4. From that page, add a domain to the organization.

## Why it worked

HackerOne's explanation, from the report thread: program admins used to be allowed to add domain ownerships and set up SAML, before that was moved to organization admins. The page I used was left over from that time, and HackerOne said they would clean it up.

The backend had been updated, but for domain ownerships only, the old permission was never removed. The SAML permission had been removed.

## Impact

A program admin could use a feature that was meant to be limited to organization admins, a small privilege escalation. The domain was added unverified, so it was not usable until verified.

## What I claimed that didn't hold up

My original report also said program admins could set up SAML settings, and the report was titled "verified domains and SAML settings". I argued that chaining the two should raise the severity.

HackerOne disagreed, for two reasons. A SAML provider needs a verified domain, and the domain I could add was unverified. And the SAML permission had already been removed from program admins, so I could open the old page but could not set up a SAML provider with program admin rights alone. HackerOne dropped SAML from the title.

## Severity and bounty

| | |
|---|---|
| Rating | Low, 3.4 (`CVSS:3.1/AV:N/AC:L/PR:H/UI:N/S:U/C:N/I:L/A:N`) |
| Bounty | **$882** (28 February 2024) |
| Retest | $50, awarded separately |
| Resolved | 28 February 2024 |
| Disclosed | 7 March 2024 |

I asked HackerOne to reconsider the scope, integrity and availability metrics. They kept the score and explained that adding an unverified domain has very little impact on integrity or availability.

The full report is public: [hackerone.com/reports/2323303](https://hackerone.com/reports/2323303).

## Takeaway

When the documentation says a feature is limited to one role, try the feature's URL directly with a lower role. A missing button doesn't prove the server enforces the limit. Also be careful with chains: follow each step to the end before claiming the combined impact, because one link in the chain may be blocked.

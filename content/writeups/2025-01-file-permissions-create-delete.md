---
title: Users with only the edit files permission could delete and upload files
date: 2026-12-13
summary: A staff account with only the edit files permission could create and delete files by sending the API requests directly, even though the interface did not offer either action.
tags: [business-logic, authorization, hackerone]
program: Undisclosed program
platform: HackerOne
weakness: Business Logic Errors
severity: High (8.1)
status: Closed as duplicate
reported: 2025-01-16
---

> **About the target.** This report was not publicly disclosed, so I have anonymised it. The platform below is a made-up online store admin, `admin.shopnest.example`. I also changed the endpoint path, the operation names and the identifiers. The behaviour described is what I reported.

## Summary

The store admin lets an owner invite staff and give each person a set of permissions. I invited a second account with only the **edit files** permission. In the interface, that account could not create or delete files. But the API behind the Files page did not check the permission for those two actions, so sending the requests by hand worked.

## Steps to reproduce

You need two accounts.

1. With account A, create a store.
2. Go to **Users and permissions** and invite account B with only the edit files permission.
3. Accept the invite from account B.
4. As account B, open **Files** and view the files. Viewing is part of the edit permission.
5. Copy a file's ID from the URL.
6. Send the two requests below from account B, using that file ID.
7. A file is created, and the file you named is deleted.

The create request, with identifiers removed and the query trimmed:

```http
POST /api/graphql?operation=CreateFile&type=mutation HTTP/2
Host: admin.shopnest.example
Cookie: <account B's cookies>
Content-Type: application/json

{
  "operationName": "CreateFile",
  "variables": {
    "input": [{ "originalSource": "<URL of an image>", "contentType": "IMAGE" }]
  },
  "query": "<GraphQL mutation that creates the file, trimmed>"
}
```

The delete request:

```http
POST /api/graphql?operation=DeleteFiles&type=mutation HTTP/2
Host: admin.shopnest.example
Cookie: <account B's cookies>
Content-Type: application/json

{
  "operationName": "DeleteFiles",
  "variables": { "ids": ["<ID of a file in the store>"] },
  "query": "<GraphQL mutation that deletes the files, trimmed>"
}
```

## Why it worked

The interface hid the create and delete actions from this role, but the API accepted them. The check that decided what the role could do was in the interface, and the endpoints behind it did not repeat it.

## Impact

A staff member with only the edit files permission could upload new files to the store and delete existing ones, which that permission was not supposed to allow.

My report went further and described deleting every file in the store, and uploading malicious files that other people might download believing they came from a trusted source. I did not demonstrate either of those, so I am not claiming them here. What the report proves is creating and deleting files with a role that should not be able to.

## Outcome

| | |
|---|---|
| Weakness | Business Logic Errors |
| Severity on the report | High, 8.1 |
| Reported | 16 January 2025 |
| Result | Closed as a duplicate on 20 January 2025 |

The program said another researcher had reported it earlier.

## Takeaway

Check what each role can do through the API, not only through the interface. When a role is missing a button, look for the request behind that button and send it with that role's session. Here the interface said no, but the server said yes.

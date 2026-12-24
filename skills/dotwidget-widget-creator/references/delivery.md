# Delivering a widget

## 1. Paste into the app (default)

Give the person the whole file in one ```js block. In DotWidget they open **Create**, switch the
editor to the **Code** tab, replace the code with the file and tap **Run**. To change a widget
they already have, they open it in the editor the same way. The app runs the same checks as the validator
before it keeps the widget, and shows the params in the **Style** tab. Secrets (`Param.secret`)
are typed in there and stay on the phone.

This needs nothing from the person and sends nothing anywhere, so it is always the default.

## 2. Save a draft through the DotWidget server (only when asked)

Use this only when the person asks you to save or upload the widget to their account and gives
you the server address and their own access token. Never ask for their password or email code,
and never log or repeat the token.

```http
POST {server}/v1/widgets
Authorization: Bearer {access token}
Content-Type: application/json

{ "title": "Onam countdown", "description": "Days to Onam, set the date in settings.", "tags": ["countdown", "kerala"], "script": "widget({ ... })" }
```

- `title` 1 to 60 characters, `description` up to 280, `tags` up to 5, each 2 to 24 lowercase
  letters, digits or dashes (a leading `#` is dropped).
- The server checks the script again: a `422 invalid_script` answer lists the problems in
  `issues`; fix them and send again. A script that holds what looks like a real API key is
  refused.
- The answer is the new widget with its `id`. It is a **draft**: only the person sees it, in
  their drafts.
- To change it later: `PATCH {server}/v1/widgets/{id}` with any of `title`, `description`,
  `tags`, `script` and a short `note`.

## 3. Publishing (never without a yes)

`POST {server}/v1/widgets/{id}/publish` makes the widget **public** in the DotWidget feed under
the person's name. Do it only when the person has seen the final widget and says yes to
publishing that one widget. A yes to saving a draft is not a yes to publish. Publishing a remix
that is unchanged from the original is refused.

## What never goes in a widget or a request

- Real API keys, tokens or passwords (use `Param.secret("")`).
- Personal details the person didn't ask to show (addresses, phone numbers, other people's names).
- Links or web addresses in text (the runtime breaks them on purpose).

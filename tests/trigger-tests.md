# Trigger tests

A separate model saw only the skill's name and description (plus the names of other skills:
android-widget-builder, iphone-widget-builder, skill-creator, docs, xlsx) and decided for each
message whether the skill should load. This was judged by a model reading the description, not
by a live skill router, so treat it as a check of the wording.

Result: 20 of 20 as expected.

## Should load (10/10)

| # | Message | Loaded |
| --- | --- | --- |
| 1 | Make a DotWidget widget that counts down to Onam. | Yes |
| 2 | Can you write a DotSpec widget showing my battery as a ring? | Yes |
| 3 | This widget.js throws "render failed: Cannot read properties of undefined (reading 'level')" in DotWidget, fix it: (code) | Yes |
| 4 | For the DotWidget app, I want a small snake game widget. | Yes |
| 5 | Remix this DotWidget clock to show Dubai time too. | Yes |
| 6 | Make a medium widget for DotWidget showing my OpenRouter credits. | Yes |
| 7 | Create a habit tracker widget for my DotWidget home screen with tick buttons. | Yes |
| 8 | Agent: generate 5 DotWidget widgets for the Christmas collection and validate them. | Yes |
| 9 | Change the colours of my DotWidget countdown widget to green. | Yes |
| 10 | Write a widget in the DotSpec JS API that shows today's date in Hindi. | Yes |

## Should not load (10/10)

| # | Message | Loaded |
| --- | --- | --- |
| 11 | Make me a home screen widget for the Claude app on my Android phone that shows the weather. | No (android-widget-builder) |
| 12 | Build an iOS WidgetKit widget in SwiftUI for my own app. | No |
| 13 | Write a React component for a countdown timer on my website. | No |
| 14 | Explain how JavaScript closures work. | No |
| 15 | Make a Notion page listing my widget ideas. | No |
| 16 | What's a good name for my widget app? | No |
| 17 | Create a KWGT widget for my Android launcher. | No |
| 18 | Fix this Node.js script that reads a JSON file. | No |
| 19 | Write a skill that creates DotWidget widgets. | No (skill-creator) |
| 20 | Plan the marketing launch of DotWidget on the Play Store. | No |

Not tested: messages that say only "make me a widget" with no app named. The description doesn't
claim those, so whether the skill loads then depends on what else the assistant knows.

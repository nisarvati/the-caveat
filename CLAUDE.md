# Layout mandate

Every section fills exactly one screen (below the sticky header). The next section must not be visible until the reader scrolls. This applies to every change, even when a change request asks for tighter spacing: raise the conflict, do not drop the rule.

- Use the `.screen` class from `src/styles/global.css`.
- If content is too tall, make it fit (cap media height, use a sideways row). Do not let it spill.
- After any layout change, measure sections at 1440x900, 1366x650 and 390x844, against both `production` and `development` datasets.

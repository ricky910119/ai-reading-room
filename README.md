# Folio · AI Reading Room

[Open the reading room](https://ricky910119.github.io/ai-reading-room/)

Choose a date in the calendar, then select one of the five articles. Each reading starts in English. The **中英對照** button shows a Traditional Chinese translation below each sentence. Select an underlined word for a definition, or open **Vocabulary** for the whole edition. Progress and appearance settings are stored in the current browser.

## GitHub Pages

The complete static site lives in `docs/`. In **Settings → Pages**, use **Deploy from a branch**, branch **main**, folder **/docs**. GitHub publishes changes pushed to this folder. Every asset path is relative to the project URL. There are no API keys, analytics scripts, external font requests or build dependencies.

Run `python3 -m http.server 8080 --bind 127.0.0.1 --directory docs` to preview on a development machine. The published website requires no local process.

## Publishing an edition

1. Read the archive first. Identify new topics, compare event details and canonical URLs to avoid repetition, and check dates and claims against primary sources. Favor the past seven days and never go back more than 30 days for a new brief.
2. Add a UTF-8 file named `docs/days/YYYY-MM-DD.json` for the reading date in Taipei. Use the same schema as `docs/days/2026-12-14.json`. An existing date should be checked for completeness before retrying. Do not silently replace earlier editions.
3. Use an English title, a Traditional Chinese title in `zhTitle`, a short English topic, the publisher, the true publication date and a clean HTTPS source link. Write an original English brief of 150–250 words explaining what happened, why it matters and what is still uncertain. Distinguish research results, company claims and interpretation. Each paragraph contains ordered pairs of one English sentence and its Traditional Chinese translation.
4. Add five distinct terms per article. Each entry lists the exact term as it appears in a sentence, part of speech, plain English definition and Traditional Chinese meaning. The reader derives examples from those sentences. Do not repeat terms within a day.
5. Aim for five articles. If only one to four can be verified, explain the shortage in an English `shortfall` field on the edition. If none can be verified, skip publication. Older material in the original archive is labeled separately.
6. Run `node scripts/check.mjs --write` and `node scripts/check.mjs` with Node.js 22 or newer. Review the changes. Commit only the new data and refreshed `docs/dates.json` together on main. Do not force push.
7. Confirm the new remote commit and the GitHub Pages deployment. Open the published date index and article before announcing an update. The article URL ends in `#/YYYY-MM-DD/1` and the vocabulary URL in `#/YYYY-MM-DD/vocabulary`.

## Attribution

The archive contains independently written, AI-assisted educational summaries and translations of those summaries. Follow the source links to read the original publications. Do not commit full third-party articles, publisher illustrations, private notes, credentials or raw conversation exports. Font files and the SIL Open Font License notices supplied by their authors are included in `docs/fonts/`.

# Bible data

The game uses the text of the four Gospels (Matthew, Mark, Luke, John). Each translation has its own file, and every file has the same shape.

| File | Translation | License |
|------|-------------|---------|
| `gospels.kjv.json` | King James Version (1611) | Public domain |
| `gospels.bsb.json` | Berean Standard Bible | Public domain (dedicated by its publishers, 2023) |
| `gospels.web.json` | World English Bible | Public domain ("World English Bible" is a trademark of eBible.org) |

`translations.json` lists the translations shown in the Options screen. To add one, drop in a file with the same shape and add an entry there.

## Shape

```json
{
  "id": "kjv",
  "name": "King James Version",
  "abbr": "KJV",
  "year": 1611,
  "license": "Public Domain",
  "notice": "Scripture quotations from the King James Version (public domain).",
  "books": {
    "Matthew": { "5": { "3": "Blessed are the poor in spirit: for theirs is the kingdom of heaven." } }
  }
}
```

Chapter and verse keys are strings, starting at `"1"`. Every file has every verse number in the standard numbering (Matthew 1,071, Mark 678, Luke 1,151, John 879 verses).

An empty string means that translation leaves the verse out. Modern translations omit verses that are missing from the oldest manuscripts, for example Matthew 17:21, Mark 9:44 and John 5:4 in the BSB. The game should skip these or show a short note.

## Sources

- KJV: built from a full-Bible JSON file kept outside the repo.
- WEB: from [TehShrike/world-english-bible](https://github.com/TehShrike/world-english-bible) (`json/<book>.json`), keyed to the KJV verse list. Luke 17:36 is empty (the WEB leaves it out).
- BSB: from [scrollmapper/bible_databases](https://github.com/scrollmapper/bible_databases) (`formats/json/BSB.json`). The original is at bereanbible.com.

`tools/build_gospels.py` rebuilds both files: `python3 tools/build_gospels.py <KJV_bible.json> <BSB.json> data/bible`.

## NIV and NLT

These are copyrighted and must not be added in full. Biblica (NIV) and Tyndale (NLT) allow up to 500 verses without asking, as long as that's not a complete book of the Bible and their copyright notice is shown. If the game ever offers them, it should be a short, hand-picked list of featured verses with that notice. A full or Gospels-only file is not allowed.

## NET

The NET Bible is copyrighted by Biblical Studies Press. Quotations need its notice, and commercial use needs a license from HarperCollins Christian Publishing. A full Gospels file is not allowed without that license, so the game doesn't ship it.

# Texts that can be translated

The app is German. Since 2026-12-27 there are English, Spanish, French, Japanese and Korean translations, chosen in the settings of the start page.

**The German text is the key.** It stays where it is used, only inside `$t()`. So a page reads as before, a text without a translation shows in German, and a German text that is changed makes its old translation invalid by itself (`--pruefen` names it).

```js
toast($t("Rätsel bereit"));
"<b>"+$t("Heute, {d}",{d:dTxt(k)})+"</b>"
$n(k,"{n} Tipp","{n} Tipps")                         // first the number, then the text for one and for many
$n(k,"Tippe einmal auf „Zurück“","Tippe {n}-mal auf „Zurück“")
```

## Rules

- **Never put a sentence together from pieces.** Other languages have another order. One whole sentence with placeholders: not `"Paar "+n+" war falsch"` but `$t("Paar {n} war falsch.",{n})`. If a part is only there sometimes, write both sentences. Independent short pieces may be joined with `" · "`, whole sentences with a space.
- **Anything with a number that changes the word** goes through `$n()`, also when German looks the same.
- The first argument is always a plain text in quotes, never a variable or a sum; otherwise the tool can't find it. Placeholders are `{name}`, simple tags like `<b>` may stand in the text.
- **The same word with two meanings** gets a note after `##`, which is never shown: `$t("Mittel##Größe")` beside `$t("Mittel")` for the level, `$t("Rätsel gelöst##eins")` for one.
- **Texts in the HTML of a page** need nothing: they are found by themselves, also `aria-label`, `title`, `placeholder`, `alt` and `data-h`. What has a `lang` of its own (the names of the languages) stays as it is. A style sheet holds no texts: `demo.js` hands "Heute gratis" over as `--dmt`. `data-tc="Taste"` on the element is the note after `##`. A sentence with markup inside gets `data-t` on its element, then it counts as one text.
- Dates and numbers: `toLocaleDateString(TXT.loc, ...)`, `toLocaleString(TXT.loc)`, never a list of months.
- Names of games come from `DKN` as before. No texts in a `-core.js` (it runs in a worker, where `$t()` does not exist) and none as a key in stored data.
- "Was ist neu" (`WHATS_NEW`) stays plain German text, without `$t()`, always in the form `h:"…",t:"…"`. Its translations lie in `neu.json`, see below.
- Leave room: English is about as long as German, Spanish and French are often longer, Japanese is shorter but higher.

## Tool

`gemeinsam/texte/einbauen.py` puts the block `texte.js` in front of the names of the games. After changing `texte.js` or a translation run it, raise the versions and run the `build.sh` of the games that have one.

- `einbauen.py <game>` or `einbauen.py index` puts the block into a page for the first time.
- `einbauen.py --pruefen` names texts outside `$t()`, sentences put together, and translations that are missing or no longer used. Run it whenever a text of a prepared page changes.
- `einbauen.py --liste <game>` prints all German texts of a page as JSON.

A translation lies in `gemeinsam/texte/<language>/<game>.json`, what all games share in `alle.json`; a page gets only the texts it uses. The language comes from `dk-lang` (missing: German).

- Files that only hold lists of names (`hanjie/motive-1.js`) are named in `DATA` in `einbauen.py`; the page shows such a name through `TXT.t(name)`.
- **"Was ist neu" in every language (Jo, 2026-12-28):** a new entry is written in German in `WHATS_NEW` and gets its translations in the same pull request, in `gemeinsam/texte/<language>/neu.json` (German text → translation, one file for all pages; the same text needs only one line). `einbauen.py --neu` prints what is still missing, as JSON for each language. Then run `einbauen.py`: it writes the texts of a page into its slot `/*NEUES*/`, `TXT.neu(text)` shows them, and the start page reads them from there for all games. `--pruefen` reports missing and left-over translations. Words on the pictures of an entry go into the `<game>.json` like all other texts; `TXT.go(element)` translates them.
- **What is stored or compared is never a shown text.** Example: the opponents in Schiffe are stored under their German names, `AIN` holds what the player reads.

## State

- Prepared (2026-12-27): all 32 games, the shared blocks for help, pointer, demo, band and names, the whole start page with settings and "Entdecken", and the intro (page `intro`: source `gemeinsam/intro/intro.html`; `einbauen.py` puts the block in its place, then run `gemeinsam/intro/einbauen.py`). The German texts are the same as before.
- English (2026-12-27): and Spanish, French (same day): `en/`, `es/`, `fr/`, every page. Names of the games: one entry for each language in `gemeinsam/namen/namen.js`. Color words of the themes: `WO` in `farbwelt.js`, one entry for each language. Spanish and French words for colors agree with their noun (`ES`, `FR` there).
- Creator (2026-12-28): all six languages, `<language>/creator.json`. It is no game: `einbauen.py creator` writes `creator/src/texte.js`, `creator/bauen.py` runs it. More in `creator/README.md`.
- Still German in every language: the pictures `ueber/rv-wordle-*` in "In einem Rätsel ansehen".
- Wordle in English: `WL` = language of the words. Answers (`WORDS`), keyboard (`KEYS`), examples (`DEMO`, `helpData()`) in `wordle.html`; `words-en.js` holds the 86,000 words that count as a guess, loaded only in English, source and licence in `words-en-LICENSE.txt`. Any word is allowed, also plurals. Word of the day, its series and the saved round are kept per language.
- Wordle in Spanish and French: the same, with `words-es.js` (366,000 words) and `words-fr.js` (182,000). No accents; Ñ is a letter of its own, Œ is OE.
- Tone: Spanish "tú", French "tu". The JSON of French has narrow no-break spaces before ; ! ? and no-break spaces before : and inside « ». Color words only as dorado, morado, azul, negro and doré, violet, bleu, noir, otherwise the themes can't change them.
- The words on the tiles of Wordle and Denki are set in `put()` of `namen.js`.
- Japanese and Korean (2026-12-27): `ja/`, `ko/`. Plurals have only `other`. Color words only as 金色, 紫色, 青色 (青い, 青く), 黒色 (黒い) and 금색, 보라색, 파란색 (파란, 파랗게), 검은색 (검은), otherwise the themes can't change them. With Japanese the choice of the names of the games is hidden, there is only one set. After {placeholders} avoid Korean particles that depend on the last sound (은/는, 이/가).
- Wordle in Japanese: Hiragana, small kana count as large ones, the key がぱ shows the voiced kana. Korean: words are spelled out in the 24 basic letters (ㄲ = ㄱㄱ, ㅐ = ㅏㅣ, ㅘ = ㅗㅏ). `WORDS` holds the words as they are normally written, `spell()` gives the letters, `nm()` the way back. `words-ja.js` (126,000 readings), `words-ko.js` (184,000, letters written as a to x).
- A new German text needs its English, Spanish, French, Japanese and Korean one in the same pull request; `--pruefen` names what is missing.
- To find forgotten texts, let `$t()` and `$n()` return the text in ‹ › and look at the page: whatever stands outside is not prepared.
- Wordle needs its own word lists for every language, and `PLURALS` with them.

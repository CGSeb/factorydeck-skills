# Project rules of the serenity score

A project changes, turns off and adds rules of the score table of [serenity.md](serenity.md) (« 2. Score ») in the `## Serenity rules` section of `docs/agents/factory-notes.md`. Read it from `<main>` every time you score, never from the branch being scored: `git show origin/<main>:docs/agents/factory-notes.md`, after the `git fetch origin <main>` of « 1. Gates ». A branch that changes it is scored by the rules of `<main>`. A pull request already armed is not scored again because the rules on `<main>` changed.

- **The section**: the first line that is exactly `## Serenity rules` (trimmed), up to the next `#` or `##` heading. No such file or section: the default table applies and the report is as without this file.
- **The table**: the first table of the section whose first three header cells, trimmed and compared without letter case, are `Id`, `Signal` and `Points`, followed by a GitHub-flavoured separator row (cells of `-` with an optional `:` at either end). Its rows run to the first line that is not a table row. Cells are split on `|` (leading and trailing pipes optional), `\|` inside a cell is a literal `|`, each cell is trimmed, a missing cell is empty, and columns after the third are ignored. Prose and other tables of the section are ignored. A section with no such table uses the default table: when its first non-empty line starts with `None.`, whatever follows on that line and on the next lines, the report is as without this file; otherwise it carries `Project rules ignored: no table.` A section whose first non-empty line starts with `None.` and that holds such a table: the table applies.
- **The id**: the `Id` cell without one surrounding pair of backticks.
- **`off`**: `Points` is `off` when it is `off` in any letter case (`Off`, `OFF`).

Check each row in order and give an invalid one the first reason that applies:

1. `invalid id`: the id is not 1 to 40 characters of `a-z`, `0-9` and `-` starting with a letter.
2. `unknown id`: `Points` is `off` and the id is not an `Id` of the default table.
3. `no points`: `Points` is not `off` and is empty, holds no number, or holds a decimal number (`−2.5`, `−2,5`).
4. `positive points`: `Points` is not `off` and a number other than `0` in it is not preceded by a minus sign (`−`, `-` or `–`, spaces allowed between the sign and the digits). `−10`, `-3 each, at most -9 in all`, `- 5`, `−5 / −10` and `0` pass this reason (`−5 / −10` fits only a rule with two tiers or a row with its own `Signal`, reason 5); `at most 3 times` does not.
5. `tier mismatch`: the id is a default id, its `Signal` is empty, `Points` is not `off`, and:
   - on a rule with tiers (`reviewer-confidence`, `size` and `migration` have two, `product-choice` has four: `cosmetic`, `visible`, `behavior`, `data`), `Points` is neither one number without `/`, nor exactly as many parts separated by `/` as the rule has tiers, each part holding the tier's points and at most one more number, its cap (`−1 (at most −5 in all) / −3 (at most −9 in all) / −10 / −25`);
   - on a rule without tiers, `Points` holds a `/`: in `| rejected-finding | | −5 / −10 |` nothing says which number applies. A cap without `/` (`−2 each, at most −10 in all`) is valid.
6. `no signal`: the id is not a default id and `Signal` is empty.
7. `duplicate id`: an earlier valid row has the same id. Only a row valid on every reason above gets it; the first valid row of an id applies.

An invalid row is ignored (the default rule of its id still applies), and the other rows apply. A row is named by its id, or, when its id is invalid, by its `Id` cell as written, cut to 40 characters, or `(empty)` for an empty cell. Each valid row is one of four kinds:

- **Changed, with a signal**: a default id with a non-empty `Signal`: its signal and points replace the default ones.
- **Changed, points only**: a default id with an empty `Signal`: the default signal stays and its points are replaced. On a rule with tiers, one number applies to every tier and drops the default caps; parts separated by `/` replace the tiers in order, each tier keeping no cap unless its part says one.
- **Off**: a default id with `Points` `off`: that rule is removed.
- **Added**: any other id: a new rule, scored like the default ones; a signal that needs judgement is judged from the diff, the gates' facts and the reports, as `other` is.

A changed rule keeps its id and the paragraphs under the table of serenity.md (how to count findings, product choices, partial proofs, shared changes), unless its new signal says otherwise. An added rule applies whenever its signal occurs, on top of any default or changed rule the same fact also fits. A project rule never changes a gate, the threshold or the decision of « 4. Decide before the push ».

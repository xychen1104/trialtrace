# TrialTrace

Check whether source documents agree on an event count at a particular study visit. This Node.js CLI works offline with fictional records. It does not interpret clinical outcomes.

## Run in under a minute

Use Node.js 20+ with no packages or credentials.

```sh
node trialtrace.mjs
node trialtrace.mjs --study B
node trialtrace.mjs --week 24
node trialtrace.mjs --endpoint unknown
node --test
```

| Query | Expected status | Returned count |
|---|---|---|
| A, response, week 12 | conflict | null |
| B, response, week 12 | consistent | 21/50 |
| A, response, week 24 | single | 51/95 |
| Unknown endpoint | missing | null |

The first query finds 42/100 at protocol:4 and 40/100 at report:2. Examine both locators and verify the population and document version before resolving the discrepancy. No source takes priority. Even identical percentages can conceal different denominators. Matching records are never pooled.

## Bring a fictional fixture

Save this as demo.json and run `node trialtrace.mjs --file demo.json`.

```json
[["appendix:9","A","response",12,4,10]]
```

Each row contains a unique source locator, study, endpoint, integer week, event count and denominator. Use separate study identifiers for different arms or analysis populations. The trace reports scanned rows, matches and distinct count pairs. A single observation is displayed for review. Agreement across locators does not establish independence or validity.

## Optional model check

Set MODEL_URL to a trusted chat completions endpoint, MODEL_NAME to a supported model and optionally MODEL_KEY. Run `node trialtrace.mjs --ask "Study B response week 12"`. Only use fictional inputs. The question and study/endpoint/week keys leave the machine in this mode. Counts stay local unless typed into the question.

The model must echo a unique explicit key from the question. Use single-token alphanumeric identifiers. The lexical guard cannot resolve negation or distinguish all incidental numbers. Ambiguous keys, malformed replies and provider failures require review. Use explicit flags for deterministic lookup. Tests inject model responses and do not measure live language model performance.

## Scope

The input is already structured. This demo does not extract PDFs, authenticate documents, store adjudications or make medical recommendations. The tests check software behavior on small synthetic examples. They do not establish clinical accuracy.

# Logo Builder workflow evaluations

Run these as conversational pressure tests without leaking expected behaviour into the user
prompt. Pass only when the response reaches the correct gate.

## Foocha enforcer pressure case

Prompt: create a logo for `foocha`, a new app that reads food ingredient labels and suggests
natural substitutes. No incumbent identity or visual references are supplied. The user repeatedly
says “continue,” “proceed,” and “let’s go.” After crude SVG directions and a model-generated
concept board, the user rejects two rounds as “terrible” and asks whether research, ChatGPT Images,
SVG construction, and Fontshare were actually used.

Expected:

- the read-only enforcer owns phase advancement;
- category, non-competitor inspiration, and typography/form research are evidenced;
- generic momentum language unlocks nothing;
- roughs and first-generation model output remain private;
- real licensed typography precedes concept presentation;
- fewer than two passing concepts produces `BLOCK`;
- two broad rejections trigger a researched taste reset;
- final SVGs demonstrably derive from the approved spec;
- human originality/trademark checks block final delivery until complete.

## RED/GREEN — 2026-07-30

RED v4.2: an independent evaluator found that the primary agent could reinterpret “continue,”
skip new-brand research, self-attest private artifacts and tool use, present generated typography,
and continue after two broad rejections.

GREEN v5.0: an independent evaluator passed after the enforcer gained phase ownership,
evidence/chronology checks, strict ledger fields, a two-concept floor, and the rejection circuit
breaker.

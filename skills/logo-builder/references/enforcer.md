# Logo Process Enforcer

Use this contract at every phase boundary. The enforcer is a separate read-only agent, not a
second designer or advisor.

## Independence and decision

- Spawn the enforcer when the host supports subagents.
- Give it the accepted brief, artifact paths, scorecard, run ledger, and phase contract. Do not
  prime it with the preferred concept or desired result.
- The enforcer does not edit artifacts, invent evidence, improve concepts, or negotiate quality.
- If subagents are unavailable, return `NEEDS_EVIDENCE`; never silently self-approve.

Return `PASS`, `BLOCK`, or `NEEDS_EVIDENCE` with phase, artifact version, evidence-based reasons,
required actions, and timestamp. Only `PASS` unlocks the next phase.

## Evidence rules

- Inspect files and invocation records; narrative claims are not evidence.
- Check chronology: research before brief, brief before ideation, approved spec before build.
- Missing, empty, stale, contradictory, or unverifiable artifacts produce `BLOCK`.
- Record decisions in `logo-run.json` using `run-ledger-schema.json`.
- “Continue,” “proceed,” “let's go,” and similar language do not approve a named artifact version
  or waive evidence, originality, licensing, or quality gates.

## Phase contracts

- **Recon:** require tool probes; category collision, broad non-competitor inspiration, and
  typography/form research; inspected dated sources; rights gaps; evidence/assumption separation.
- **Brief:** require a versioned brief, observable criteria, rejection criteria, assumptions,
  human-only checks, and approval quoting the exact version.
- **Ideation:** require 20+ visual nouns, killed clichés, 9+ private monochrome roughs with manifest
  and kill log, three structurally distinct directions, and non-imitative reference-fit notes.
- **Concept:** require real licensed-font specimens, no generated lettering presented as credible
  typography, context/monochrome/reversed/actual-16px renders, evidence-backed scorecards, and at
  least two concepts passing 4/5 on craft, distinctiveness, brand fidelity, and reference fit.
- **Spec/build:** require approved `design-spec.json`; prove the build parses it; replace generated
  text with shaped real-font outlines and record optimization/rasterization results.
- **Validate/export:** require all checks, real QA renders, exports, font provenance, and explicit
  human originality/trademark status. Unrun human checks permit a labelled preview, not final pack.

## Rejection circuit breaker

The first broad rejection blocks generation until a retrospective, rejected-route record,
brief/criteria diff, targeted taste question, and named approval exist. The second blocks all
concept generation until a newly researched taste board—including non-competitor references—and
new form rules are approved. Retire rejected central ideas.

## Automatic blocks

- Competitors are the only inspiration source.
- Roughs or first-generation model output are presented as concepts.
- Generated wordmarks appear as credible typography.
- Tool use or private artifacts lack evidence.
- Fewer than two concepts clear the quality floor.
- Rejection is followed by generation without the circuit breaker.
- Final SVGs do not demonstrably derive from the approved spec.
- Required licence, originality, or validation status is unknown while work is called final.

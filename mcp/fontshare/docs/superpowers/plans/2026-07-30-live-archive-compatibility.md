# Live Archive Compatibility Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Accept the official archive's real negotiation, ancillary files, legacy names, and duplicate font layout without weakening download safety.

**Architecture:** Keep the network and archive boundaries fail closed. Treat explicitly allowlisted ancillary files as bounded discarded input, bind only selected fonts semantically, and collapse selected duplicates only when basename, decoded format, bytes, and hash are identical.

**Tech Stack:** TypeScript, Vitest, Node Fetch, yauzl, fontkit.

---

### Task 1: Download request negotiation

**Files:**
- Modify: `src/downloads/download.ts`
- Test: `tests/unit/download.test.ts`

- [ ] **Step 1: Write the failing test**

Add a fetch double that returns `406` when `init.headers.Accept === "application/zip"` and a valid ZIP otherwise; assert `downloadFont()` succeeds and no narrow `Accept` header was sent.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- --run tests/unit/download.test.ts -t "narrow ZIP Accept"`

Expected: FAIL with `DOWNLOAD_BLOCKED` after the mock's 406 response.

- [ ] **Step 3: Write minimal implementation**

Remove the explicit `Accept: application/zip` request header. Preserve the existing strict response `Content-Type` validation.

- [ ] **Step 4: Run test to verify it passes**

Run the command from Step 2 and expect PASS.

### Task 2: Safe ancillary discard policy

**Files:**
- Modify: `src/downloads/download.ts`
- Test: `tests/unit/download.test.ts`

- [ ] **Step 1: Write the failing tests**

Build redacted ZIP fixtures containing bounded family-scoped `.eot`, web CSS, and README files; assert download succeeds and none are installed. Add executable, unknown-binary, oversized ancillary, and ancillary-name spoof cases; assert `DOWNLOAD_BLOCKED`. Add CSS containing `@import` and external `url()` and assert it is discarded rather than interpreted or installed.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- --run tests/unit/download.test.ts -t "ancillary"`

Expected: safe fixtures fail as unexpected files while existing dangerous-file tests remain red/green as specified.

- [ ] **Step 3: Write minimal implementation**

After ZIP manifest path/type/size validation, classify only direct or known web-folder basenames matching the requested family:

```ts
type AncillaryKind = "eot" | "css" | "readme";
```

Enforce a small CSS/README cap and the font binary cap for EOT, discard allowed entries without parsing or installing them, and leave all executable or unknown extensions on the blocking path.

- [ ] **Step 4: Run focused tests and expect PASS**

Run the command from Step 2.

### Task 3: Legacy family/subfamily composition

**Files:**
- Modify: `src/downloads/download.ts`
- Test: `tests/unit/download.test.ts`

- [ ] **Step 1: Write the failing tests**

Create redacted TTF fixtures where decoded family and non-Regular subfamily compose the expected identity, including Light, Medium, and Bold Italic. Keep exact full/PostScript, OS/2 weight, angle/slant, and format values.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- --run tests/unit/download.test.ts -t "composed legacy identity"`

Expected: FAIL at the current exact family/subfamily branch.

- [ ] **Step 3: Write minimal implementation**

Accept `comparisonToken(decodedFamily) + comparisonToken(decodedSubfamily) === expectedIdentity` in addition to existing RIBBI and style-in-family forms. Do not relax independent full/PostScript, weight, slant, format, feature, or axis checks.

- [ ] **Step 4: Run focused tests and expect PASS**

Run the command from Step 2.

### Task 4: Selected duplicate collapse

**Files:**
- Modify: `src/downloads/download.ts`
- Test: `tests/unit/download.test.ts`

- [ ] **Step 1: Write the failing tests**

Create desktop/web duplicate fixtures with the same normalized basename and identical bytes; assert one deterministic desktop-preferred output. Create a second fixture with differing bytes under the same normalized basename; assert `DOWNLOAD_BLOCKED`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- --run tests/unit/download.test.ts -t "duplicate selected output"`

Expected: identical duplicates currently fail as a collision.

- [ ] **Step 3: Write minimal implementation**

Group selected candidates by NFC/case-folded basename. Retain one only when format, byte length, SHA-256, and bytes agree; prefer a path containing a desktop segment, then lexical archive path. Reject every conflicting group.

- [ ] **Step 4: Run focused tests and expect PASS**

Run the command from Step 2.

### Task 5: Verification and commit

**Files:**
- Verify all modified files above.

- [ ] Run `npm test` and require zero failures.
- [ ] Run `npm run check` and require exit 0.
- [ ] Run `npm run build` and require exit 0.
- [ ] Remove generated `dist/`, run `git diff --check`, and confirm no live ZIP/font artifacts.
- [ ] Request independent code review and fix all Critical or Important findings.
- [ ] Commit the reviewed source, tests, and this plan.

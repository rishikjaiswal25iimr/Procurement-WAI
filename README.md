# ProcureIQ – Procurement Decision Intelligence

**Evaluate Suppliers. Optimize Decisions. Procure Responsibly.**

An interactive decision-support application for two Ivey cases from the IIM Ranchi *Procurement Management and Global Sourcing* (PMGS) course, built for the Working with AI (WAI) assignment:

1. **Jilltronics Security Systems: Vendor Selection Using Multi-Factor Analysis** (W16142)
2. **The International Committee of the Red Cross: Development of an Ethical Procurement Policy** (W24873)

Every calculation runs in the browser. There is no backend, database, API key or login. Inputs persist in `localStorage`.

## Version 2 (interface refinement)

- Concise tab names, headings and one-line page descriptions; results-first layout on every tab.
- Compact data labels (Case Data · Assumption · Illustrative · User Input · Historical Rule) instead of repeated disclaimers; legend under **Labels** in the header.
- Methodology, formulas, assumptions, full policy text, governance roles and detailed evidence tables moved into collapsible panels.
- Managerial insights capped at five visible items (expandable); copy/download include all.
- Recommendations tabs redesigned as executive dashboards with dynamic prioritised action cards (action · why · benefit · trade-off).
- New: procurement-track comparison (routine / emergency / cash) in the Decision Engine; numbered challenge and stakeholder matrices; policy-evolution timeline.
- Header **Reset** and **Export** buttons on every tab.
- All models, calculations, tests, exports and saved inputs are unchanged and compatible. Table columns hidden on screen are still included in CSV/JSON exports.

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # 61 model / acceptance tests (Vitest)
npm run build      # production build → dist/
npm run preview    # serve the production build
```

Node 18.18+ is required (Netlify is pinned to Node 20 via `netlify.toml` and `.nvmrc`).

## Deploy (GitHub → Netlify)

1. Push this folder to a GitHub repository (repository root = this folder).
2. In Netlify, choose **Add new site → Import from Git** and select the repository.
3. Use these settings (already set in `netlify.toml`):
   - Build command: `npm run build`
   - Publish directory: `dist`
   - Base directory: *(empty / repository root)*
4. Single-page routing is handled by the `/* → /index.html 200` redirect, so refreshing `/case1/sensitivity` works.

## Generating outputs for the report

| Method | What you get |
|---|---|
| Any chart → **PNG / SVG** | Report-ready image with title, configuration and legend on a white background |
| Any table → **CSV / JSON** | Excel-compatible data |
| **Copy / .txt** on insight panels | Report-ready managerial interpretations |
| Sidebar → **Export results** | ZIP of `outputs/…` for Case 1, Case 2 or the whole project: CSV/JSON/Markdown for every tab **plus PNGs of every chart** |
| `npm run export:baseline` | Writes baseline outputs (original case + default assumptions) into `./outputs` using the same model functions as the app (CSV/JSON/MD + SVG charts for the scorecard and the top-3 sensitivity analyses) |
| `npm run export:scenario -- application-state.json [folder]` | Regenerates outputs from a state file saved in the app (Sidebar → *Save application state*) |

The browser app cannot write to GitHub. To store outputs in the repo, download the ZIP and commit its `outputs/` folder, or run the Node scripts locally and commit.

## Structure

```
src/
  data/jilltronics, data/icrc   immutable case data (with page/exhibit refs) + proposed assumptions
  models/                       pure, tested calculation modules (shared by app, tests and Node scripts)
    weightedScorecard, sensitivityAnalysis, scenarioAnalysis, sourcingAllocation,
    totalCostOwnership, optimization, monteCarlo, case1Engine,
    ethicalScreening, riskAssessment, procurementDecision, kpiCalculations,
    implementation, case2Engine
  exports/                      report builder (shared), browser ZIP, SVG writer, downloads
  state/                        app state (per-case, versioned schema, localStorage), router
  components/, pages/case1, pages/case2
scripts/                        export-baseline.js, export-scenario.js
tests/                          Vitest acceptance tests
outputs/                        baseline outputs (regenerate with npm run export:baseline)
```

## Data integrity

Badges throughout the app mark each value as **Case Data**, **Calculated Result**, **Proposed Assumption**, **Illustrative Data** or **User-Modified Input**. A selector switches Case 1 between active inputs, original case data and saved scenarios. Capacities, demand, non-price costs, risk ratings, supplier profiles and KPI monitoring data are hypothetical, and are labelled as such. The case PDFs are **not** included. The app holds only analytical inputs and short paraphrased facts with source references.

## Verified acceptance results

**Case 1:**
- Scores: Roberts 77, S&G 76, Williams 72.5, Builtright 63; three suppliers qualify.
- Sum-of-digits allocation: 50 / 33.33 / 16.67 / 0%, giving $10.6667 average cost and a portfolio score of 75.9167. Dual sourcing gives $10.3333.
- Crossovers:
  - Delivery and Quality: Roberts = S&G at 12.50%.
  - Price: Builtright qualifies at 66.67% and overtakes Roberts at 78.95%.
  - Additional thresholds found: S&G overtakes Roberts above 14.29% Support or 18.18% Terms; Williams qualifies only above 6.67% Delivery.

**Case 2:**
- Blanket price reduction of 38.4946%, saving CHF 895,000 a year; planned CTP expansion of 200%.
- Ratings 4,3,4,3,5,4 give a score of 76 (Grade B).
- Prohibitions override the score; zero KPI denominators return N/A.
- Exhibit 3 boundaries are tested.
- All 7 policy scenarios produce the expected response.

## Responsible use of AI

Generative AI (Claude) was used to understand the cases, critique the decision models, propose criteria, scenarios and screening logic, write the application code and help draft interpretations. The application contains **no live AI**. All recommendations come from deterministic rules over calculated results. Human verification of assumptions is still required.

*REPF is a proposed academic framework, not official ICRC policy. Exhibit 3 rules are historical case rules.*

# AI-assisted model refinement record (Case 1)

*Honest record: Generative AI (Claude) was used while developing this application to critique the case model and propose refinements. No live AI runs inside the application; all outputs are deterministic calculations. This record does not claim any human validation that has not occurred — those checks are listed as REQUIRED.*

## 1. Original decision logic (case)
- Weighted Sum Model, 5 criteria, weights 30/30/10/10/20, 0–100 judgment ratings, qualification at 70, sum-of-digits allocation.

## 2. AI-assisted criticism of the original model
- The model omits **capacity**, although capacity is the stated trigger for the review.
- Ratings are subjective judgments; the 1-point Roberts–S&G margin is within plausible rating error.
- "Price" rating and actual unit cost may double-count cost if both are weighted.
- Sum-of-digits allocation ignores capacity, cost differences and concentration.
- No financial-stability, continuity, or technology-roadmap criteria (Carter's 10C gaps).

## 3. Proposed improvements implemented
- Exact sensitivity thresholds for all criteria (current top-3: Delivery, Quality, Price), two-way decision regions and Monte Carlo robustness.
- Strategic weighting scenarios (proposed, labelled as such).
- Hypothetical capacity stress test and capacity-constrained LP allocation.
- Optional alternative model replacing the Price rating with normalised unit cost (clearly separated from the case model).
- TCO and break-even framing of multi-sourcing.

## 4. Assumptions rejected because of missing evidence
- Inferring capacity from delivery ratings — rejected.
- Assigning 10C scores (financial, technology) to the real case suppliers — rejected; user may add hypothetical criteria only.
- Treating rating 90 as 90% on-time delivery — rejected.

## 5. Final analytical decision rules
- Qualify at ≥ 70 (case rule); never allocate to unqualified vendors.
- Primary = highest-scoring qualified vendor; volume capped by verified capacity.
- Diversify when capacity is insufficient OR when avoided disruption exceeds the break-even premium.

## 6. Human verification REQUIRED (not yet performed)
- Verify capacities, demand forecast and cost assumptions with Jilltronics data.
- Validate ratings against measured supplier KPIs.
- Faculty/peer review of weighting scenarios and proposed rules.

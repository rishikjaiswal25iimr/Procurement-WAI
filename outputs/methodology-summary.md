# ProcureIQ – Methodology summary

## Case 1 – Jilltronics
- Weighted Sum Model: S(i) = Σ w_j r_ij; weights 30/30/10/10/20 from the case 3:3:1:1:2; qualify at ≥ 70.
- Exact sensitivity: proportional re-weighting makes scores linear in the varied weight; crossovers solved analytically.
- Two-way sensitivity: decision regions over pairs of weights (w_a + w_b ≤ 100%).
- Sum-of-digits allocation (case rule) with documented tie rule; HHI concentration.
- TCO (one-year basis) and break-even of diversification — non-price costs hypothetical.
- Linear programme (simplex via javascript-lp-solver) with exact subset enumeration for discrete constraints.
- Monte Carlo: Dirichlet-distributed weights around the case weights, optional bounded rating noise, seeded PRNG.

## Case 2 – ICRC
- Proposed Risk-Based Ethical Procurement Framework (REPF) — academic proposal, not official ICRC policy.
- Stage 1 non-compensatory mandatory screening; Stage 2 weighted 0–5 compliance matrix; A/B/C grades at 80/60 (proposed).
- Missing evidence reported as a score range — never treated as compliance.
- 5×5 likelihood × impact risk register with an ethical-severity override.
- Procurement decision engine combining historical Exhibit 3 rules (labelled 'case') with proposed rules (labelled 'proposed').
- Seven KPIs with zero-denominator handling; synthetic monitoring data clearly labelled.
- 12-month roadmap with dependencies; corrective actions verified only with evidence + independent verification.

## Responsible use of AI
Generative AI was used to understand the cases, critique the decision models, propose criteria, scenarios and screening logic, generate application code and assist interpretation. All in-app results are deterministic calculations; no AI runs at runtime. Human verification of assumptions remains required.

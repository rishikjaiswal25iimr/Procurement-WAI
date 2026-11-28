// Total Cost of Ownership (TCO) and break-even analysis. Time basis: ONE YEAR.
// Per-unit costs × annual volume; annual fixed costs; one-time onboarding amortised over `amortYears`.
// All non-price components are HYPOTHETICAL assumptions (the case only gives unit purchase prices).
import { sum, EPS, safeDiv } from './math.js';

/**
 * Expected annual disruption cost (proposed model):
 *   E[loss] = V × L × Σ_i p_i × s_i × (1 − a·1[active suppliers ≥ 2])
 * p_i = annual probability supplier i suffers a disruption, s_i its share, L = loss per unserved unit,
 * a = fraction of a disrupted supplier's volume that other active suppliers can absorb.
 */
export function expectedDisruption(shares, ids, { prob, lossPerUnit, absorb }, volume) {
  const active = ids.filter((id) => (shares[id] || 0) > 1e-6).length;
  const a = active >= 2 ? absorb : 0;
  return volume * lossPerUnit * sum(ids.map((id) => (prob[id] || 0) * (shares[id] || 0) * (1 - a)));
}

export function computeTCO(shares, suppliers, cost) {
  const ids = suppliers.map((s) => s.id);
  const V = cost.volume;
  const tot = sum(ids.map((id) => shares[id] || 0));
  const sh = Object.fromEntries(ids.map((id) => [id, tot > EPS ? (shares[id] || 0) / tot : 0]));
  const active = ids.filter((id) => sh[id] > 1e-6);
  const purchase = sum(suppliers.map((s) => sh[s.id] * s.unitCost)) * V;
  if (cost.mode === 'purchase') {
    return { mode: 'purchase', purchase, transport: null, quality: null, inventory: null, management: null, onboarding: null, disruption: null, total: purchase, perUnit: safeDiv(purchase, V), active: active.length, recurring: purchase, oneTimeAnnualised: 0 };
  }
  const pu = (id, k) => Number(cost.perUnit?.[id]?.[k]) || 0;
  const transport = sum(ids.map((id) => sh[id] * pu(id, 'transport'))) * V;
  const quality = sum(ids.map((id) => sh[id] * pu(id, 'quality'))) * V;
  const inventory = sum(ids.map((id) => sh[id] * pu(id, 'inventory'))) * V;
  const management = active.length * (Number(cost.mgmtCostPerSupplier) || 0);
  const newSuppliers = suppliers.filter((s) => sh[s.id] > 1e-6 && !s.incumbent).length;
  const onboarding = (newSuppliers * (Number(cost.onboardingPerNewSupplier) || 0)) / Math.max(1, Number(cost.amortYears) || 1);
  const disruption = expectedDisruption(sh, ids, cost.disruption, V);
  const recurring = purchase + transport + quality + inventory + management + disruption;
  const total = recurring + onboarding;
  return { mode: 'tco', purchase, transport, quality, inventory, management, onboarding, disruption, total, perUnit: safeDiv(total, V), active: active.length, newSuppliers, recurring, oneTimeAnnualised: onboarding };
}

/** Break-even: avoided cost needed for a diversified strategy to pay for itself vs the baseline (single incumbent). */
export function breakEven(strategyShares, baselineShares, suppliers, cost) {
  const purchaseCost = { ...cost, mode: 'purchase' };
  const tcoCost = { ...cost, mode: 'tco' };
  const sP = computeTCO(strategyShares, suppliers, purchaseCost);
  const bP = computeTCO(baselineShares, suppliers, purchaseCost);
  const sT = computeTCO(strategyShares, suppliers, tcoCost);
  const bT = computeTCO(baselineShares, suppliers, tcoCost);
  const incPurchase = sP.purchase - bP.purchase;
  const incMgmt = sT.management + sT.onboarding - (bT.management + bT.onboarding);
  const incOther = (sT.transport + sT.quality + sT.inventory) - (bT.transport + bT.quality + bT.inventory);
  const incrementalCost = incPurchase + incMgmt + incOther; // excludes disruption, which is the benefit
  const avoidedDisruption = bT.disruption - sT.disruption;
  const net = avoidedDisruption - incrementalCost;
  return {
    annualSpendStrategy: sP.purchase,
    annualSpendBaseline: bP.purchase,
    incrementalPurchase: incPurchase,
    incrementalPurchasePerUnit: safeDiv(incPurchase, cost.volume),
    incrementalPurchasePct: safeDiv(incPurchase, bP.purchase),
    incrementalMgmt: incMgmt,
    incrementalOther: incOther,
    incrementalCost,
    breakEvenAvoidedPerYear: incrementalCost,
    breakEvenAvoidedPerUnit: safeDiv(incrementalCost, cost.volume),
    avoidedDisruption,
    netBenefit: net,
    roi: incrementalCost > EPS ? net / incrementalCost : null,
    baselineDisruption: bT.disruption,
    strategyDisruption: sT.disruption,
  };
}

/** Break-even sensitivity: net benefit as the disruption probability of the incumbent varies. */
export function breakEvenSensitivity(strategyShares, baselineShares, suppliers, cost, incumbentId, steps = 21) {
  const out = [];
  for (let i = 0; i < steps; i++) {
    const p = (i / (steps - 1)) * 0.5;
    const c = { ...cost, disruption: { ...cost.disruption, prob: { ...cost.disruption.prob, [incumbentId]: p } } };
    const be = breakEven(strategyShares, baselineShares, suppliers, c);
    out.push({ prob: p * 100, avoided: be.avoidedDisruption, incremental: be.incrementalCost, net: be.netBenefit });
  }
  return out;
}

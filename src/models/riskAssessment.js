// 5×5 likelihood × impact risk model with an ethical-severity override (proposed thresholds).

export const LIKELIHOOD = ['Rare', 'Unlikely', 'Possible', 'Likely', 'Almost certain'];
export const IMPACT = ['Insignificant', 'Minor', 'Moderate', 'Major', 'Severe'];
export const RISK_LEVELS = ['Low', 'Moderate', 'High', 'Critical'];

// Categories where a severe impact must never be hidden by a low likelihood
export const PROHIBITED_CATEGORIES = ['Human rights', 'Child labour', 'Forced labour', 'Neutrality'];

export const RISK_CATEGORIES = ['Human rights', 'Child labour', 'Forced labour', 'Labour & OSH', 'Corruption', 'Conflict of interest', 'Environment', 'Neutrality', 'Traceability', 'Quality', 'Market', 'Supply', 'Logistics', 'Audit access', 'Cash transfer', 'Reputation', 'Data privacy'];

export function riskScore(l, i) {
  const L = Math.min(5, Math.max(1, Math.round(Number(l) || 1)));
  const I = Math.min(5, Math.max(1, Math.round(Number(i) || 1)));
  return L * I;
}

export function classify(score) {
  if (score >= 17) return 'Critical';
  if (score >= 10) return 'High';
  if (score >= 5) return 'Moderate';
  return 'Low';
}

/** Effective level with ethical override: prohibited category + impact ≥ 4 → at least High; impact 5 & likelihood ≥ 3 → Critical. */
export function effectiveLevel(category, l, i) {
  const s = riskScore(l, i);
  let level = classify(s);
  let override = false;
  if (PROHIBITED_CATEGORIES.includes(category)) {
    if (i >= 5 && l >= 3 && level !== 'Critical') { level = 'Critical'; override = true; }
    else if (i >= 4 && RISK_LEVELS.indexOf(level) < 2) { level = 'High'; override = true; }
  }
  return { score: s, level, override };
}

export function assessRisk(r, today = new Date()) {
  const inh = effectiveLevel(r.category, r.inhL, r.inhI);
  const res = effectiveLevel(r.category, r.resL, r.resI);
  const due = r.dueDate ? new Date(r.dueDate) : null;
  const overdue = !!(due && due < today && r.status !== 'Closed');
  return {
    ...r,
    inherentScore: inh.score,
    inherentLevel: inh.level,
    inherentOverride: inh.override,
    residualScore: res.score,
    residualLevel: res.level,
    residualOverride: res.override,
    reduction: inh.score > 0 ? (inh.score - res.score) / inh.score : 0,
    overdue,
    residualAboveInherent: res.score > inh.score,
  };
}

export function riskSummary(risks, today = new Date()) {
  const assessed = risks.map((r) => assessRisk(r, today));
  const count = (lvl, key) => assessed.filter((r) => r[key] === lvl).length;
  const byCategory = {};
  assessed.forEach((r) => {
    byCategory[r.category] = byCategory[r.category] || { category: r.category, inherent: 0, residual: 0, n: 0 };
    byCategory[r.category].inherent += r.inherentScore;
    byCategory[r.category].residual += r.residualScore;
    byCategory[r.category].n += 1;
  });
  const owners = {};
  assessed.forEach((r) => {
    owners[r.owner || 'Unassigned'] = owners[r.owner || 'Unassigned'] || { owner: r.owner || 'Unassigned', total: 0, highCritical: 0, overdue: 0 };
    const o = owners[r.owner || 'Unassigned'];
    o.total += 1;
    if (['High', 'Critical'].includes(r.residualLevel)) o.highCritical += 1;
    if (r.overdue) o.overdue += 1;
  });
  const totalInh = assessed.reduce((a, r) => a + r.inherentScore, 0);
  const totalRes = assessed.reduce((a, r) => a + r.residualScore, 0);
  return {
    assessed,
    counts: {
      inherent: Object.fromEntries(RISK_LEVELS.map((l) => [l, count(l, 'inherentLevel')])),
      residual: Object.fromEntries(RISK_LEVELS.map((l) => [l, count(l, 'residualLevel')])),
    },
    highCriticalResidual: assessed.filter((r) => ['High', 'Critical'].includes(r.residualLevel)).length,
    criticalResidual: assessed.filter((r) => r.residualLevel === 'Critical').length,
    overdue: assessed.filter((r) => r.overdue),
    byCategory: Object.values(byCategory),
    owners: Object.values(owners),
    portfolioReduction: totalInh > 0 ? (totalInh - totalRes) / totalInh : 0,
    priority: [...assessed].sort((a, b) => RISK_LEVELS.indexOf(b.residualLevel) - RISK_LEVELS.indexOf(a.residualLevel) || b.residualScore - a.residualScore),
    matrix: (key) => {
      const m = [...Array(5)].map(() => [...Array(5)].map(() => []));
      assessed.forEach((r) => {
        const L = key === 'inherent' ? r.inhL : r.resL;
        const I = key === 'inherent' ? r.inhI : r.resI;
        m[L - 1][I - 1].push(r);
      });
      return m;
    },
  };
}

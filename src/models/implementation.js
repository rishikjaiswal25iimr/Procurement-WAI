// Implementation roadmap scheduling and corrective-action verification logic.

export function addMonths(dateStr, months) {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return null;
  const whole = Math.floor(months);
  const frac = months - whole;
  const out = new Date(d.getFullYear(), d.getMonth() + whole, d.getDate());
  out.setDate(out.getDate() + Math.round(frac * 30));
  return out;
}

export const fmtDate = (d) => (d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` : '');

/**
 * Schedule tasks. Each task: { id, name, phase, startMonth (1-based), duration (months), owner, progress, status, priority, dependsOn[] }.
 * Dependencies push a task's effective start to the end of its latest predecessor.
 */
export function scheduleRoadmap(tasks, startDate, today = new Date()) {
  const byId = Object.fromEntries(tasks.map((t) => [t.id, t]));
  const memo = {};
  const startOf = (t, seen = new Set()) => {
    if (memo[t.id] != null) return memo[t.id];
    if (seen.has(t.id)) return t.startMonth - 1; // cycle guard
    seen.add(t.id);
    let s = Math.max(0, (Number(t.startMonth) || 1) - 1);
    (t.dependsOn || []).forEach((dep) => {
      const p = byId[dep];
      if (p) s = Math.max(s, startOf(p, seen) + Math.max(0.5, Number(p.duration) || 1));
    });
    memo[t.id] = s;
    return s;
  };
  const rows = tasks.map((t) => {
    const s = startOf(t);
    const dur = Math.max(0.5, Number(t.duration) || 1);
    const start = addMonths(startDate, s);
    const end = addMonths(startDate, s + dur);
    const progress = Math.min(100, Math.max(0, Number(t.progress) || 0));
    const overdue = !!(end && end < today && progress < 100 && t.status !== 'Done');
    const elapsed = start && end ? Math.min(1, Math.max(0, (today - start) / (end - start))) : 0;
    const behind = progress / 100 < elapsed - 0.15 && t.status !== 'Done';
    const shifted = s > (Number(t.startMonth) || 1) - 1 + 1e-9;
    return { ...t, offset: s, dur, start, end, startStr: fmtDate(start), endStr: fmtDate(end), progress, overdue, behind, shifted };
  });
  const totalMonths = Math.max(12, ...rows.map((r) => r.offset + r.dur));
  const overall = rows.length ? rows.reduce((a, r) => a + r.progress * r.dur, 0) / rows.reduce((a, r) => a + r.dur, 0) : 0;
  return { rows, totalMonths, overall, overdue: rows.filter((r) => r.overdue), behind: rows.filter((r) => r.behind && !r.overdue) };
}

/**
 * Corrective action verification: an action is "Verified closed" ONLY if progress = 100%, closure evidence is
 * recorded AND an independent verifier has confirmed it. 100% progress alone = "Awaiting verification".
 */
export function correctiveActionStatus(ca, today = new Date()) {
  const progress = Math.min(100, Math.max(0, Number(ca.progress) || 0));
  const due = ca.dueDate ? new Date(ca.dueDate) : null;
  const overdue = !!(due && due < today);
  const hasEvidence = !!(ca.evidence && ca.evidence.trim().length >= 5);
  let status;
  if (progress === 100 && hasEvidence && ca.verified) status = 'Verified closed';
  else if (progress === 100 && !hasEvidence) status = 'Awaiting closure evidence';
  else if (progress === 100) status = 'Awaiting independent verification';
  else if (overdue) status = 'Overdue';
  else if (progress > 0) status = 'In progress';
  else status = 'Open';
  const closedOnTime = status === 'Verified closed' && (!due || !ca.closedDate || new Date(ca.closedDate) <= due);
  let escalation = 'None';
  if (overdue && status !== 'Verified closed') escalation = ca.severity === 'Critical' ? 'Escalate to Geneva ethics & compliance; consider suspension' : ca.severity === 'Major' ? 'Escalate to regional procurement manager' : 'Reminder to supplier';
  return { ...ca, progress, overdue: overdue && status !== 'Verified closed', status, hasEvidence, closedOnTime, escalation };
}

export function correctiveSummary(cas, today = new Date()) {
  const rows = cas.map((c) => correctiveActionStatus(c, today));
  const due = rows.filter((r) => r.dueDate && new Date(r.dueDate) <= today);
  const closedOnTime = due.filter((r) => r.closedOnTime).length;
  return { rows, verified: rows.filter((r) => r.status === 'Verified closed').length, overdue: rows.filter((r) => r.overdue).length, awaiting: rows.filter((r) => r.status.startsWith('Awaiting')).length, kpi4: { num: closedOnTime, den: due.length } };
}

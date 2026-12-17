'use strict';

const Handoff = (() => {
  const maxNote = 300;

  function turnAt(starts, seconds) {
    return starts.findLastIndex(start => start <= seconds);
  }

  function clock(seconds) {
    const pair = n => String(Math.floor(n)).padStart(2, '0');
    return pair(seconds / 60) + ':' + pair(seconds % 60);
  }

  function cite(source, starts, claim) {
    const { turn, value } = claim;
    const line = source.turns[turn - 1];
    if (!line || !Number.isInteger(turn)) throw new Error('Invalid source turn.');
    const evidence = Object.freeze({ turn, seconds: starts[turn - 1], ...line });
    return Object.freeze({ value, evidence });
  }

  function groupFacts(source, starts) {
    const labels = new Set(source.annotations.map(claim => claim.label));
    return Object.freeze(Array.from(labels, label => {
      const claims = source.annotations.filter(c => c.label === label)
        .map(c => cite(source, starts, c))
        .sort((a, b) => a.evidence.turn - b.evidence.turn);
      const value = claims.at(-1).value;
      const corrected = claims.some(claim => claim.value !== value);
      const type = value === null ? 'missing' : corrected ? 'correction' : 'stable';
      return Object.freeze({ label, value, type, claims: Object.freeze(claims) });
    }));
  }

  function review(source, { starts, duration }) {
    if (!Number.isFinite(duration) || starts.length !== source.turns.length || starts[0] !== 0 ||
        starts.some((t, i) => !Number.isFinite(t) || t >= duration || (i > 0 && t <= starts[i - 1]))) {
      throw new Error('Invalid call timeline.');
    }
    const facts = groupFacts(source, starts);
    const flagged = facts.filter(fact => fact.type !== 'stable');
    if (flagged.length !== 1) throw new Error('These samples require exactly one review decision.');
    return Object.freeze({
      call: source.id, facts, issue: flagged[0], resolution: source.resolution,
      note: source.note, confirmed: false, approval: null,
    });
  }

  function revise(draft, { note = draft.note, confirmed = draft.confirmed }) {
    if (typeof note !== 'string' || typeof confirmed !== 'boolean') {
      throw new TypeError('Invalid reviewer input.');
    }
    if (draft.note === note && draft.confirmed === confirmed) return draft;
    return Object.freeze({ ...draft, note, confirmed, approval: null });
  }

  function blocker(draft) {
    if (!draft.confirmed) return 'Review the flagged detail before approving.';
    if (!draft.note.trim()) return 'Add a note for the next team.';
    if (draft.note.length > maxNote) return 'Keep the note under 301 characters.';
    return '';
  }

  function snapshot(draft) {
    return JSON.stringify({
      synthetic: true, call: draft.call, facts: draft.facts, note: draft.note,
      review: { type: draft.issue.type, accepted: draft.resolution },
    }, null, 2);
  }

  function approve(draft) {
    const reason = blocker(draft);
    if (reason) throw new Error(reason);
    return Object.freeze({ ...draft, approval: snapshot(draft) });
  }

  function exportReview(draft) {
    if (blocker(draft) || draft.approval !== snapshot(draft)) {
      throw new Error('A fresh approval is required before export.');
    }
    return draft.approval;
  }

  return Object.freeze({ maxNote, turnAt, clock, review, revise, blocker, approve, exportReview });
})();

if (typeof module !== 'undefined') module.exports = Handoff;

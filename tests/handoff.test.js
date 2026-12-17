'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const calls = require('../calls.js');
const { review, revise, approve, exportReview, blocker, turnAt, clock } = require('../handoff.js');

const timing = { starts: [0, 2, 4, 6, 8, 10], duration: 12 };
const fresh = (index = 0) => review(calls[index], timing);
const resolve = draft => revise(draft, { confirmed: true });

test('an updated delivery window preserves both citations and blocks approval', () => {
  const draft = fresh();
  assert.equal(draft.issue.type, 'correction');
  const changes = draft.issue.claims;
  assert.deepEqual(changes.map(c => c.value), ['Thursday morning', 'Friday morning']);
  assert.deepEqual(changes.map(c => c.evidence.seconds), [0, 4]);
  assert.match(changes[1].evidence.text, /Friday/);
  assert.throws(() => approve(draft), /review/i);
  assert.throws(() => exportReview(draft), /approval/i);
  assert.equal(blocker(resolve(draft)), '');
});

test('the handoff preserves who said what and includes the approved correction', () => {
  const draft = fresh();
  const approved = approve(resolve(draft));
  const result = JSON.parse(exportReview(approved));
  assert.equal(result.call, 'en');
  assert.equal(result.review.type, 'correction');
  assert.equal(result.review.accepted, 'Use Friday morning');
  assert.equal(result.facts.find(f => f.label === 'Delivery').value, 'Friday morning');
  for (const fact of result.facts) {
    for (const { evidence } of fact.claims) {
      assert.equal(calls[0].turns[evidence.turn - 1].text, evidence.text);
      assert.equal(calls[0].turns[evidence.turn - 1].speaker, evidence.speaker);
    }
  }
  assert.equal(draft.confirmed, false);
  assert.ok(!draft.approval);
});

test('an unavailable order ID stays explicitly unknown after the fallback is approved', () => {
  const draft = fresh(1);
  assert.equal(draft.issue.type, 'missing');
  assert.match(draft.issue.claims[0].evidence.text, /no lo tengo/);
  assert.throws(() => approve(draft), /review/i);
  const result = JSON.parse(exportReview(approve(resolve(draft))));
  assert.equal(result.call, 'es');
  assert.equal(result.facts.find(f => f.label === 'Order ID').value, null);
  assert.match(result.review.accepted, /lookup/);
});

test('edits, reversals and changes of source invalidate old approvals', () => {
  const approved = approve(resolve(fresh()));
  const changed = revise(approved, { note: 'Ask dispatch to confirm first.' });
  assert.throws(() => exportReview(changed), /approval/i);
  assert.equal(JSON.parse(exportReview(approve(changed))).note, changed.note);
  const undone = revise(approved, { confirmed: false });
  assert.throws(() => exportReview(undone), /approval/i);
  assert.throws(() => exportReview(resolve(undone)), /approval/i);
  assert.throws(() => exportReview({ ...approved, call: 'es' }), /approval/i);
  assert.throws(() => exportReview({ ...approved, note: 'Altered' }), /approval/i);
  assert.equal(revise(approved, { note: approved.note }), approved);
});

test('invalid notes and non-boolean decisions fail closed', () => {
  const draft = resolve(fresh());
  for (const note of ['  ', 'z'.repeat(301)]) {
    assert.throws(() => approve(revise(draft, { note })), /note/i);
  }
  assert.throws(() => revise(draft, { note: null }), TypeError);
  assert.throws(() => revise(draft, { confirmed: 'false' }), TypeError);
});

test('reject a broken source reference, unsupported issue count or invalid timeline', () => {
  const source = calls[0];
  const claim = source.annotations[0];
  const invalid = { ...source, annotations: [{ ...claim, turn: 25 }] };
  assert.throws(() => review(invalid, timing), /turn/i);
  assert.throws(() => review({ ...source, annotations: [claim] }, timing), /one/i);
  for (const starts of [[0], [1, 2, 4, 6, 8, 10], [0, 2, 4, 6, 8, 12], [0, 2, 4, 4, 8, 10]]) {
    assert.throws(() => review(source, { ...timing, starts }), /timeline/i);
  }
});

test('playback maps exact boundaries to the next speaker and timestamps carry to minutes', () => {
  assert.equal(turnAt(timing.starts, 0), 0);
  assert.equal(turnAt(timing.starts, 1.999), 0);
  assert.equal(turnAt(timing.starts, 2), 1);
  assert.equal(turnAt(timing.starts, 12), 5);
  assert.equal(clock(64.8), '01:04');
});

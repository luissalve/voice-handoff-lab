'use strict';

(() => {
  const get = id => document.getElementById(id);
  const { turnAt, clock, review, revise, blocker, approve, exportReview } = Handoff;
  const calls = new Map(CALLS.map(call => [call.id, call]));
  const sessions = new Map();
  let selected;
  let timing;
  let player;

  function element(tag, text, style) {
    const node = document.createElement(tag);
    if (style) node.className = style;
    if (text) node.textContent = text;
    return node;
  }

  function makeWave(call) {
    const { peaks, duration, starts } = timing;
    const step = 960 / peaks.length;
    const bars = peaks.map((peak, index) => {
      const seconds = (index + 0.5) * duration / peaks.length;
      const { speaker } = call.turns[turnAt(starts, seconds)];
      const h = Math.max(3, peak * 80);
      const bar = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      bar.setAttribute('x', String(step * (index + 0.15)));
      bar.setAttribute('y', String(42 - h / 2));
      bar.setAttribute('width', String(step * 0.68));
      bar.setAttribute('height', String(h));
      bar.setAttribute('rx', '2');
      bar.setAttribute('class', speaker.toLowerCase());
      return bar;
    });
    get('wave').replaceChildren(...bars);
  }

  function markTime(seconds) {
    const current = turnAt(timing.starts, seconds);
    for (const [index, item] of Array.from(get('turns').children).entries()) {
      item.firstChild.setAttribute('aria-current', String(index === current));
    }
    get('now').textContent = clock(seconds);
    get('seek').value = seconds;
    get('seek').setAttribute('aria-valuetext', clock(seconds) + ' of ' + clock(timing.duration));
    const ratio = Math.min(1, seconds / timing.duration);
    get('needle').style.left = ratio * 100 + '%';
  }

  function updatePlay() {
    get('play').dataset.playing = String(!player.paused);
    get('play').setAttribute('aria-label', player.paused ? 'Play call' : 'Pause call');
  }

  function setTrack(id) {
    if (player) player.pause();
    const track = new Audio('audio/' + id + '.wav');
    player = track;
    get('duration').textContent = clock(timing.duration);
    get('seek').max = timing.duration;
    get('error').textContent = '';
    get('play').disabled = false;
    get('seek').disabled = false;
    for (const event of ['play', 'pause', 'ended']) {
      track.addEventListener(event, updatePlay);
    }
    track.addEventListener('timeupdate', () => {
      if (player === track) markTime(track.currentTime);
    });
    track.addEventListener('error', () => {
      if (player !== track) return;
      get('play').disabled = true;
      get('seek').disabled = true;
      get('error').textContent = 'Audio unavailable. Read the transcript or reset this call to retry.';
    });
    updatePlay();
    markTime(0);
  }

  async function playFrom(seconds) {
    const track = player;
    markTime(seconds);
    if (track.error) return;
    get('error').textContent = '';
    try {
      track.currentTime = seconds;
      await track.play();
    } catch (error) {
      if (player === track && error.name !== 'AbortError') {
        get('error').textContent = 'Playback failed. Press play to retry or use the transcript.';
      }
    }
  }

  function showTurns(call) {
    const turns = call.turns.map(({ speaker, text }, index) => {
      const seconds = timing.starts[index];
      const row = element('li');
      const button = element('button', '', speaker.toLowerCase());
      button.type = 'button';
      const line = element('span', text, 'line');
      line.lang = call.id;
      button.append(element('span', clock(seconds), 'time'), element('strong', speaker), line);
      button.addEventListener('click', () => playFrom(seconds));
      row.append(button);
      return row;
    });
    get('turns').replaceChildren(...turns);
  }

  function citation(claim) {
    const { speaker, seconds, turn, text } = claim.evidence;
    const button = element('button', clock(seconds), 'time');
    button.type = 'button';
    button.title = text;
    button.setAttribute('aria-label', 'Play ' + speaker + ', line ' + turn + ' at ' + clock(seconds));
    button.addEventListener('click', () => {
      playFrom(seconds);
      const line = get('turns').children[turn - 1].firstChild;
      if (window.matchMedia('(max-width: 850px)').matches) {
        line.scrollIntoView({ block: 'center' });
      }
    });
    return button;
  }

  function showFacts(draft) {
    const facts = draft.facts.map(fact => {
      const row = element('div');
      const detail = element('dd');
      fact.claims.forEach((claim, index) => {
        const part = element('div');
        const tag = index < fact.claims.length - 1 ? 's' : 'span';
        part.append(element(tag, claim.value ?? 'Missing'), citation(claim));
        detail.append(part);
      });
      row.append(element('dt', fact.label), detail);
      return row;
    });
    get('facts').replaceChildren(...facts);
    get('issue').textContent = draft.issue.type === 'missing'
      ? 'The caller has no order number. Support needs to look it up.'
      : 'The caller changed the requested day. Check the correction.';
    get('resolve').textContent = draft.resolution;
    get('note').value = draft.note;
    get('confirm').checked = draft.confirmed;
    updateReview(draft);
  }

  function updateReview(draft) {
    sessions.set(selected, draft);
    const reason = blocker(draft);
    const approved = Boolean(draft.approval);
    get('decision').classList.toggle('resolved', draft.confirmed);
    get('status').textContent = approved ? 'Approved' : reason ? 'Needs review' : 'Ready';
    get('status').classList.toggle('ready', !reason);
    get('approve').disabled = Boolean(reason) || approved;
    get('export').disabled = !approved;
    get('guidance').textContent = reason || (approved
      ? 'Approved in this tab. Editing the note reopens review.'
      : 'Ready to approve. No message will be sent.');
  }

  function select(id) {
    const call = calls.get(id);
    selected = id;
    timing = AUDIO_TIMING[id];
    for (const key of calls.keys()) get(key).setAttribute('aria-pressed', String(key === id));
    get('title').textContent = call.title;
    showTurns(call);
    showFacts(sessions.get(id) ?? review(call, timing));
    makeWave(call);
    setTrack(id);
  }

  function download() {
    const content = exportReview(sessions.get(selected));
    const url = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
    const link = element('a');
    link.href = url;
    link.download = 'handoff-' + selected + '.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  for (const id of calls.keys()) {
    get(id).addEventListener('click', () => {
      if (id !== selected) select(id);
    });
  }
  get('play').addEventListener('click', () => {
    if (player.paused) playFrom(player.ended ? 0 : player.currentTime);
    else player.pause();
  });
  get('seek').addEventListener('input', event => {
    player.currentTime = event.target.valueAsNumber;
    markTime(player.currentTime);
  });
  get('note').maxLength = Handoff.maxNote;
  get('note').addEventListener('input', event => {
    updateReview(revise(sessions.get(selected), { note: event.target.value }));
  });
  get('confirm').addEventListener('change', event => {
    updateReview(revise(sessions.get(selected), { confirmed: event.target.checked }));
  });
  get('approve').addEventListener('click', () => updateReview(approve(sessions.get(selected))));
  get('export').addEventListener('click', download);
  get('reset').addEventListener('click', () => {
    sessions.delete(selected);
    select(selected);
  });
  select('en');
})();

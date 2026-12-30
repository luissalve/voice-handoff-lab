<a href="https://luissalve.github.io/voice-handoff-lab/"><img src="./assets/cover.png" width="100%" alt="Voice Handoff Lab"></a>

<h1 align="center">Voice Handoff Lab</h1>

<p align="center">
  <strong>Check a handoff against the call before you approve it.</strong><br>
  <a href="https://luissalve.github.io/voice-handoff-lab/">Listen to a call</a> &nbsp;·&nbsp;
  <a href="./handoff.js">Review logic</a> &nbsp;·&nbsp;
  <a href="./tests/handoff.test.js">Tests</a>
</p>

This demo links each handoff detail to its source in a recorded conversation. Reviewers can check the evidence in English or Spanish, resolve corrections and approve an export. A later edit invalidates the approval.

[![Transcript and call review with a correction to the delivery date](./assets/preview.png)](https://luissalve.github.io/voice-handoff-lab/)

## Try the review

Open [index.html](./index.html) in a browser after downloading and extracting the repository. The audio, transcripts, annotations and review logic run locally.

1. Play the **English call**. Choose either timestamp next to **Delivery** to hear the original request and the correction.
2. Check **Use Friday morning**. Edit the note for dispatch, choose **Approve locally**, then **Export JSON**.
3. Change a word in the note. Export becomes unavailable until you approve the new version.
4. Switch to **Spanish call**. The caller needs a replacement and cannot supply an order number. Choose **Route for order lookup**. The approved export keeps the unknown ID as JSON `null`.
5. Return to the English call to find your draft. **Reset call** clears just the selected call. Reloading clears both sessions.

## How the handoff works

[Two sample calls](./calls.js) pair English and Spanish dialogue with hand-authored annotations. Each claim points to a numbered turn. The [review logic](./handoff.js) orders claims by turn, flags a changed or missing value and preserves the source speaker, exact wording and time in the export. The latest claim is a proposal until the reviewer accepts the decision.

The [browser player](./app.js) reads [turn times and waveform peaks](./audio/timing.js) from the bundled recordings. Each transcript row and evidence timestamp starts playback at the corresponding turn. The English review labels summarize the source without changing the original language of the quoted evidence.

Approval captures the exact export in memory. Editing a note or reversing a decision clears that approval. The download checks the current content against the approved snapshot again.

## Run the tests

Use Node.js 20 or later. No packages or API keys are required.

```sh
node --test tests/handoff.test.js
```

The [tests](./tests/handoff.test.js) cover corrections, missing IDs, stale approvals, invalid input, citation integrity and playback boundaries.

## Scope

The demo uses fictional conversations and locally synthesized speech from Kokoro-82M through kokoro-onnx. It simulates the output of an assistant using fixed annotations and one decision per call. It performs no speech recognition, inference or translation at runtime. It never contacts a caller, sends an email or changes an order.

A production handoff would need authenticated reviewers, access controls, retention rules and a server-side record of each approval. The local snapshot only guards against accidental edits within this demo.

---

[**Luis Monsalve**](https://github.com/luissalve) &nbsp;·&nbsp; [LinkedIn](https://www.linkedin.com/in/luissalve/) &nbsp;·&nbsp; [NovAIFlow](https://novaiflow.com/)

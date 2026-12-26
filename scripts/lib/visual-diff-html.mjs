import { escapeHtml } from './escape.mjs';

/**
 * @param {object} report
 */
export function renderVisualDiffHtml(report) {
  const stories = Array.isArray(report.stories) ? report.stories : [];
  const summary = report.summary ?? {
    changed: 0,
    added: 0,
    removed: 0,
    unchanged: 0,
  };
  const meta = report.metadata ?? {};
  const shots = createShotStore();

  const storyCards = stories
    .map((story, index) => renderStoryCard(story, index, shots))
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Visual diff ${escapeHtml(meta.headSha ?? '')}</title>
  <style>
    :root { color-scheme: light dark; font-family: ui-sans-serif, system-ui, sans-serif; }
    body { margin: 0; padding: 1.5rem; line-height: 1.45; }
    h1, h2 { margin: 0 0 0.75rem; }
    .meta, .summary { display: grid; gap: 0.35rem 1.25rem; grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr)); margin-bottom: 1.5rem; }
    .card { border: 1px solid #d1d5db; border-radius: 0.75rem; padding: 1rem; margin-bottom: 1.25rem; }
    .status { font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; font-size: 0.8rem; }
    .changed { color: #b45309; }
    .added { color: #047857; }
    .removed { color: #b91c1c; }
    .unchanged { color: #4b5563; }
    .views { display: flex; gap: 0.5rem; flex-wrap: wrap; margin: 0.75rem 0; }
    button { cursor: pointer; }
    .panel { display: none; }
    .panel.active { display: block; }
    .side { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; }
    img { max-width: 100%; height: auto; background: #fff; border: 1px solid #e5e7eb; }
    .slider { position: relative; overflow: hidden; user-select: none; }
    .slider img { display: block; width: 100%; }
    .slider .head { position: absolute; inset: 0; overflow: hidden; }
    .slider input { width: 100%; margin-top: 0.5rem; }
    table { border-collapse: collapse; width: 100%; }
    th, td { border: 1px solid #d1d5db; padding: 0.35rem 0.5rem; text-align: left; }
  </style>
</head>
<body>
  <h1>Storybook visual diff</h1>
  <p>Informational comparison of base vs head Storybook screenshots. Pixel differences do not fail the generator.</p>
  <section class="summary">
    <div><strong>Changed:</strong> ${escapeHtml(summary.changed)}</div>
    <div><strong>Added:</strong> ${escapeHtml(summary.added)}</div>
    <div><strong>Removed:</strong> ${escapeHtml(summary.removed)}</div>
    <div><strong>Unchanged:</strong> ${escapeHtml(summary.unchanged)}</div>
  </section>
  <h2>Metadata</h2>
  <table>
    <tbody>
      <tr><th>Base ref</th><td>${escapeHtml(meta.baseRef)}</td></tr>
      <tr><th>Head ref</th><td>${escapeHtml(meta.headRef)}</td></tr>
      <tr><th>Base SHA</th><td>${escapeHtml(meta.baseSha)}</td></tr>
      <tr><th>Head SHA</th><td>${escapeHtml(meta.headSha)}</td></tr>
      <tr><th>Chromium</th><td>${escapeHtml(meta.chromium)}</td></tr>
      <tr><th>OS/arch</th><td>${escapeHtml(meta.os)} / ${escapeHtml(meta.arch)}</td></tr>
      <tr><th>Node</th><td>${escapeHtml(meta.node)}</td></tr>
      <tr><th>pnpm</th><td>${escapeHtml(meta.pnpm)}</td></tr>
      <tr><th>Viewport</th><td>${escapeHtml(meta.viewport)}</td></tr>
      <tr><th>Generated</th><td>${escapeHtml(meta.timestamp)}</td></tr>
    </tbody>
  </table>
  <h2>Stories</h2>
  ${storyCards || '<p>No stories were discovered.</p>'}
  <script type="application/json" id="visual-diff-shots">${serializeShots(shots)}</script>
  <script>
    const shots = JSON.parse(document.getElementById('visual-diff-shots').textContent);
    for (const image of document.querySelectorAll('img[data-shot]')) {
      const src = shots[image.getAttribute('data-shot')];
      if (typeof src === 'string') {
        image.src = src;
      }
    }
    for (const card of document.querySelectorAll('[data-story-card]')) {
      const buttons = card.querySelectorAll('[data-view]');
      const panels = card.querySelectorAll('[data-panel]');
      for (const button of buttons) {
        button.addEventListener('click', () => {
          const view = button.getAttribute('data-view');
          for (const panel of panels) {
            panel.classList.toggle('active', panel.getAttribute('data-panel') === view);
          }
        });
      }
      const slider = card.querySelector('[data-slider]');
      const overlay = card.querySelector('[data-overlay]');
      if (slider && overlay) {
        const update = () => {
          overlay.style.width = slider.value + '%';
        };
        slider.addEventListener('input', update);
        update();
      }
    }
  </script>
</body>
</html>
`;
}

/**
 * @param {object} story
 * @param {number} index
 */
function renderStoryCard(story, index, shots) {
  const id = `story-${index}`;
  const status = story.status ?? 'unchanged';
  const mismatch =
    typeof story.mismatchPercent === 'number'
      ? `${story.mismatchPercent.toFixed(4)}%`
      : 'n/a';

  return `<article class="card" data-story-card id="${escapeHtml(id)}">
    <div class="status ${escapeHtml(status)}">${escapeHtml(status)}</div>
    <h3>${escapeHtml(story.title)} / ${escapeHtml(story.name)}</h3>
    <p><code>${escapeHtml(story.id)}</code> · mismatch ${escapeHtml(mismatch)}</p>
    <div class="views">
      <button type="button" data-view="slider">Slider</button>
      <button type="button" data-view="side">Side by side</button>
      <button type="button" data-view="diff">Diff</button>
    </div>
    <div class="panel active" data-panel="slider">
      ${renderSlider(story, shots)}
    </div>
    <div class="panel" data-panel="side">
      <div class="side">
        <figure><figcaption>Base</figcaption>${imageTag(story.baseImage, 'Base screenshot', shots)}</figure>
        <figure><figcaption>Head</figcaption>${imageTag(story.headImage, 'Head screenshot', shots)}</figure>
      </div>
    </div>
    <div class="panel" data-panel="diff">
      ${imageTag(story.diffImage, 'Pixel diff', shots)}
    </div>
  </article>`;
}

/**
 * @param {object} story
 */
function renderSlider(story, shots) {
  if (!story.baseImage || !story.headImage) {
    return imageTag(story.headImage || story.baseImage, 'Story screenshot', shots);
  }
  return `<div class="slider">
    ${imageTag(story.baseImage, 'Base screenshot', shots)}
    <div class="head" data-overlay>${imageTag(story.headImage, 'Head screenshot', shots)}</div>
    <input data-slider type="range" min="0" max="100" value="50" aria-label="Before and after slider">
  </div>`;
}

/**
 * @param {string | undefined} src
 * @param {string} alt
 * @param {{ ids: Map<string, string>, images: Record<string, string> }} shots
 */
function imageTag(src, alt, shots) {
  if (!src) {
    return '<p>Screenshot unavailable.</p>';
  }
  if (!src.startsWith('data:image/png;base64,')) {
    return '<p>Screenshot unavailable.</p>';
  }
  return `<img data-shot="${escapeHtml(shots.idFor(src))}" alt="${escapeHtml(alt)}">`;
}

function createShotStore() {
  /** @type {Map<string, string>} */
  const ids = new Map();
  /** @type {Record<string, string>} */
  const images = {};
  return {
    /**
     * @param {string} src
     */
    idFor(src) {
      const existing = ids.get(src);
      if (existing) {
        return existing;
      }
      const id = `shot-${ids.size + 1}`;
      ids.set(src, id);
      images[id] = src;
      return id;
    },
    images,
  };
}

/**
 * @param {{ images: Record<string, string> }} shots
 */
function serializeShots(shots) {
  return JSON.stringify(shots.images).replace(/</g, '\\u003c');
}

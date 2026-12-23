/**
 * @typedef {object} ArtifactCliOptions
 * @property {string} base
 * @property {string} head
 * @property {boolean} publish
 * @property {string | undefined} repo
 * @property {string | undefined} pr
 * @property {boolean} skipVisual
 * @property {boolean} skipVerify
 * @property {boolean} publishOnly
 */

/**
 * @param {string[]} argv
 * @returns {ArtifactCliOptions}
 */
export function parseArtifactArgs(argv) {
  /** @type {ArtifactCliOptions} */
  const options = {
    base: defaultBaseRef(),
    head: 'HEAD',
    publish: false,
    repo: undefined,
    pr: undefined,
    skipVisual: false,
    skipVerify: false,
    publishOnly: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--') {
      continue;
    }
    if (arg === '--publish') {
      options.publish = true;
      continue;
    }
    if (arg === '--skip-visual') {
      options.skipVisual = true;
      continue;
    }
    if (arg === '--skip-verify') {
      options.skipVerify = true;
      continue;
    }
    if (arg === '--publish-only') {
      options.publishOnly = true;
      continue;
    }
    if (arg === '--base' || arg === '--head' || arg === '--repo' || arg === '--pr') {
      const value = argv[i + 1];
      if (!value || value.startsWith('--')) {
        throw new Error(`Missing value for ${arg}`);
      }
      if (arg === '--base') options.base = value;
      if (arg === '--head') options.head = value;
      if (arg === '--repo') options.repo = value;
      if (arg === '--pr') options.pr = value;
      i += 1;
      continue;
    }
    throw new Error(`Unknown argument: ${arg}`);
  }

  return options;
}

/**
 * @returns {string}
 */
export function defaultBaseRef() {
  return 'origin/main';
}

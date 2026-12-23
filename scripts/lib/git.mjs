import { existsSync } from 'node:fs';
import { runCapture } from './run.mjs';

/**
 * @param {string} cwd
 * @param {string} ref
 * @returns {string}
 */
export function resolveSha(cwd, ref) {
  try {
    return runCapture('git', ['rev-parse', '--verify', `${ref}^{commit}`], { cwd });
  } catch (error) {
    if (ref === 'origin/main') {
      try {
        return runCapture('git', ['rev-parse', '--verify', 'main^{commit}'], { cwd });
      } catch {
        // Fall through to the original error.
      }
    }
    throw error;
  }
}

/**
 * @param {string} cwd
 * @param {string} sha
 * @param {string} path
 * @returns {boolean}
 */
export function commitHasPath(cwd, sha, path) {
  try {
    runCapture('git', ['cat-file', '-e', `${sha}:${path}`], { cwd });
    return true;
  } catch {
    return false;
  }
}

/**
 * @param {string} cwd
 * @returns {string}
 */
export function currentHeadSha(cwd) {
  return runCapture('git', ['rev-parse', '--verify', 'HEAD^{commit}'], { cwd });
}

/**
 * @param {string} cwd
 * @param {string} ref
 * @returns {string}
 */
export function resolveBaseRef(cwd, ref) {
  if (ref !== 'origin/main') {
    return ref;
  }
  try {
    runCapture('git', ['rev-parse', '--verify', 'origin/main^{commit}'], { cwd });
    return 'origin/main';
  } catch {
    if (existsSync(`${cwd}/.git`) || existsSync(cwd)) {
      return 'main';
    }
    return ref;
  }
}

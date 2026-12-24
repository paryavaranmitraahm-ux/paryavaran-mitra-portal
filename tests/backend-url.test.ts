import test from 'node:test';
import assert from 'node:assert/strict';
import { backendUrlProblem } from '../src/lib/backendUrl';

const good = 'https://script.google.com/macros/s/AKfy_cb-123/exec';

test('accepts a plain web app URL or a blank value', () => {
  for (const url of [good, ` ${good} `, '', undefined]) assert.equal(backendUrlProblem(url), null);
});

test('rejects values that would be requested as a relative or wrong address', () => {
  for (const url of [`[${good}](${good})`, `"${good}"`, `<${good}>`, good.replace('/exec', '/dev'), 'script.google.com/macros/s/x/exec']) {
    assert.match(backendUrlProblem(url)!, /plain Apps Script web app URL/);
  }
});

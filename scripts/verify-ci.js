#!/usr/bin/env node
'use strict';

const { spawnSync } = require('child_process');

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const gates = [
    ['bash', ['scripts/validate-hashes.sh']],
    [npm, ['run', 'validate']],
    [npm, ['run', 'eval:instrument-schema']],
    [npm, ['run', 'eval:obligation-schema']],
    [npm, ['run', 'check:admission']],
    [npm, ['run', 'test:admission']],
    [npm, ['run', 'test:source-mapping']],
    [npm, ['run', 'test:publication-state']],
    [npm, ['run', 'test:temporal-regressions']],
    [npm, ['run', 'build']],
    ['node', ['--test', 'tests/build-safety.test.js']],
    ['node', ['--test', 'tests/production-search-boundary.test.mjs']],
    [npm, ['run', 'test:of-evidence-inputs']],
    [npm, ['run', 'test:doctronic-observation']],
    [npm, ['run', 'test:oaip-public-presentation']],
    [npm, ['run', 'test:colorado-order24']],
    [npm, ['run', 'check:search']],
    [npm, ['run', 'eval:search-structured-data']],
    ['node', ['--test', 'tests/of-wrapper-exit.test.js']],
    [npm, ['run', 'check:of']],
    [npm, ['run', 'validate:of']],
    [npm, ['run', 'check:of-continuity']],
    [npm, ['run', 'evals', '--', '--temporal-regressions']],
    [npm, ['run', 'test:maintenance']],
    ['git', ['diff', '--check']],
    ['git', ['diff', '--exit-code', '--', 'docs/']]
];

for (const [command, args] of gates) {
    const result = spawnSync(command, args, { stdio: 'inherit', env: process.env });
    if (result.error) {
        console.error(`verify-ci: ${result.error.message}`);
        process.exit(1);
    }
    if (result.status !== 0) process.exit(result.status || 1);
}

console.log('PubLedge engineering CI passed. Existing temporal findings remain source-review work.');

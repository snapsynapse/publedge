'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const wrappers = [
    ['check-of-version.js', 'check-adopter-of-version.mjs', true],
    ['check-of-continuity.js', 'check-identifier-continuity.mjs', true],
    ['validate-obligation-first.js', 'validate-adopter-records.mjs', false]
];

for (const [wrapper, checker, canSkip] of wrappers) {
    test(wrapper, async t => {
        // Isolate both fallback paths from the developer's real checkout.
        const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'publedge-of-'));
        t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
        const script = path.join(tmp, 'consumer', 'scripts', wrapper);
        const spec = path.join(tmp, 'spec');
        const child = path.join(spec, 'scripts', checker);
        fs.mkdirSync(path.dirname(script), { recursive: true });
        fs.mkdirSync(path.dirname(child), { recursive: true });
        fs.copyFileSync(path.join(__dirname, '..', 'scripts', wrapper), script);

        // Let the wrapper launch normally, then give its real spawnSync a missing executable.
        const preload = path.join(tmp, 'missing-node.cjs');
        fs.writeFileSync(preload, "process.execPath = __filename + '.missing';");

        function run(expected, { required = true, launchError = false } = {}) {
            const args = launchError ? ['--require', preload, script] : [script];
            const result = spawnSync(process.execPath, args, {
                env: { ...process.env, OBLIGATION_FIRST_DIR: spec, CHECK_OF_REQUIRED: required ? '1' : '0' },
                encoding: 'utf8',
                timeout: 10000
            });
            assert.ifError(result.error);
            assert.equal(result.signal, null);
            assert.equal(result.status, expected, result.stdout + result.stderr);
            return result;
        }

        await t.test('required checker missing', () => {
            assert.match(run(1).stderr, /obligation-first checkout/i);
        });
        await t.test('local checker missing', () => {
            const result = run(canSkip ? 0 : 1, { required: false });
            if (canSkip) assert.match(result.stdout, /skipping/);
            else assert.match(result.stderr, /obligation-first checkout/i);
        });
        fs.writeFileSync(child, 'process.exit(0);');
        await t.test('success', () => run(0));
        await t.test('launch failure', () => {
            assert.match(run(1, { launchError: true }).stderr, /ENOENT/);
        });
        fs.writeFileSync(child, 'process.exit(7);');
        await t.test('preserves nonzero exit', () => run(7));
        fs.writeFileSync(child, "process.kill(process.pid, 'SIGTERM');");
        await t.test('termination', () => {
            assert.match(run(1).stderr, /SIGTERM/);
        });
    });
}

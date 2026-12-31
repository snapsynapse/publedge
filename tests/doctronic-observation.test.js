'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { parseFrontmatter } = require('../scripts/lib/parse');

const ROOT = path.join(__dirname, '..');
const SOURCE = path.join(ROOT, 'data/examples/instruments/us-ut-oaip-rma-2025-002.md');

test('Doctronic outcome statistics remain a dated observation outside issued terms', () => {
    const markdown = fs.readFileSync(SOURCE, 'utf8');
    const { frontmatter, body } = parseFrontmatter(markdown);
    assert.equal(frontmatter.status, 'superseded');
    assert.equal(frontmatter.superseded_by, 'us-ut-oaip-rma-2026-002');
    assert.equal(frontmatter.status_unresolved, undefined);
    assert.equal(frontmatter.last_verified, '2026-09-23');
    assert.equal(frontmatter.effective, '2025-10-24');
    assert.equal(frontmatter.term_start, '2025-10-24');
    assert.equal(frontmatter.term_end, '2026-10-24');
    assert.equal(frontmatter.official_url, 'https://commerce.utah.gov/ai/regulatory-relief-4/authorized-pilots/doctronic/');
    assert.match(body, /## Operational observation \(not an issued term\)/);
    assert.match(body, /Within that 72% subset, the first reviewing physician agreed renewal was appropriate in 91% of cases/);
    assert.match(body, /either the first or second physician found renewal appropriate in 97% of that recommendation subset/);
    assert.match(body, /remaining 28% of all cases[\s\S]*69% of that escalation subset/);
    assert.match(body, /does not establish a later phase, compliance, extension, termination, or the pilot's current phase or status/);
    assert.match(body, /Phase 2 transition criteria were updated from 250 prescriptions total to 250 medications in each medication group/);
    assert.match(body, /explicit source conflict; it does not establish the amendment mechanism or effective date/);
    assert.match(body, /https:\/\/commerce\.utah\.gov\/wp-content\/uploads\/2026\/05\/Doctronic-Outcomes-May-2026\.pdf/);

    const issuedTerms = JSON.stringify(frontmatter.mitigations || []);
    for (const statistic of ['72%', '91%', '97%', '69%']) assert.doesNotMatch(issuedTerms, new RegExp(statistic));
    const obligations = fs.readdirSync(path.join(ROOT, 'data/examples/obligations'))
        .filter(name => name.endsWith('.md'))
        .map(name => fs.readFileSync(path.join(ROOT, 'data/examples/obligations', name), 'utf8'))
        .join('\n');
    for (const statistic of ['72%', '91%', '97%', '69%']) assert.doesNotMatch(obligations, new RegExp(statistic));
});

test('generated Doctronic record preserves the source status and dated observation boundary', () => {
    const record = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/us/utah/oaip/rma/2025-002/record.json'), 'utf8'));
    assert.equal(record.record.status, 'superseded');
    assert.equal(record.record.term_end, '2026-10-24');
    assert.equal(record.record.status_unresolved, undefined);
    assert.equal(record.record.last_verified, '2026-09-23');
    assert.equal(record.record.effective, '2025-10-24');
    assert.equal(record.meta.admission.status, 'reviewed-changes');
    const page = fs.readFileSync(path.join(ROOT, 'docs/us/utah/oaip/rma/2025-002/index.html'), 'utf8');
    assert.match(page, /Operational observation \(not an issued term\)/);
    assert.match(page, /97% of that recommendation subset/);
});


test('Doctronic source review preserves initial terms and the exact prior human receipt', () => {
    const { execFileSync } = require('node:child_process');
    const relative = 'data/examples/instruments/us-ut-oaip-rma-2025-002.md';
    const base = '1d47a0ee120c436f1f198373dd59fe0cdc1dbd2e';
    const old = parseFrontmatter(execFileSync('git', ['show', `${base}:${relative}`], { cwd: ROOT, encoding: 'utf8' }));
    const updated = parseFrontmatter(fs.readFileSync(SOURCE, 'utf8'));
    // The signed extension supersedes the unresolved status, preserving the first term.
    const representationKeys = ['status', 'status_unresolved', 'superseded_by', 'modified'];
    const withoutRepresentation = frontmatter => Object.fromEntries(Object.entries(frontmatter).filter(([key]) => !representationKeys.includes(key)));
    assert.deepEqual(withoutRepresentation(updated.frontmatter), withoutRepresentation(old.frontmatter));
    assert.equal(old.frontmatter.status, 'enforcing');
    assert.equal(updated.frontmatter.status, 'superseded');
    const previous = JSON.parse(execFileSync('git', ['show', `${base}:data/admission/receipts.json`], { cwd: ROOT, encoding: 'utf8' })).records[relative];
    const successor = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/admission/receipts.json'), 'utf8')).records[relative];
    const admission = require('../scripts/lib/source-admission');
    const lineage = admission.receiptLineage(successor);
    assert.ok(lineage.some(receipt => admission.digest(receipt) === admission.digest(previous)));
    assert.equal(previous.review.actor_type, 'human');
    assert.equal(previous.review.human_approved, true);
    const historicalAgent = lineage.find(receipt => receipt.supersedes?.packet_sha256 === previous.review.packet_sha256);
    assert.deepEqual(historicalAgent.supersedes.receipt, previous);
    assert.equal(successor.review.actor_type, 'agent');
    assert.equal(successor.review.human_approved, false);
    assert.deepEqual(Object.keys(successor.supersedes.receipt.units).sort(), ['metadata:modified', 'metadata:status', 'metadata:status_unresolved']);
    const observationReceipt = successor.supersedes.receipt.supersedes.receipt;
    assert.equal(observationReceipt.review.actor_type, 'agent');
    assert.equal(observationReceipt.review.human_approved, false);
    for (const item of observationReceipt.unresolved) assert.ok(successor.unresolved.includes(item));
    for (const item of previous.unresolved) assert.ok(successor.unresolved.includes(item));
    assert.deepEqual(Object.keys(historicalAgent.units).sort(), [
        'section:Obligations summary (Section 6 and Schedule A §16)/text',
        'section:Operational observation (not an issued term)/text'
    ]);
    assert.deepEqual(Object.keys(observationReceipt.units), ['section:Operational observation (not an issued term)/text']);
    const observation = markdown => markdown.split('## Operational observation (not an issued term)\n\n')[1].split('\n## ')[0];
    assert.ok(observation(updated.body).endsWith(observation(old.body)));
});

test('latest rendered notice attributes phase and term claims against the signed extension', () => {
    const page = fs.readFileSync(path.join(ROOT, 'docs/us/utah/oaip/rma/2025-002/index.html'), 'utf8');
    const notice = page.match(/<aside class="record-disclaimer" aria-label="Operational status and limits">([\s\S]*?)<\/aside>/)[1];
    assert.match(notice, /October 25, 2026 to October 25, 2027/);
    assert.match(notice, /has not approved Phase 2/);
    assert.doesNotMatch(notice, /present legal status unresolved/);
    assert.match(page, /href="\/us\/utah\/oaip\/rma\/2026-002\/"/);
    assert.match(page, /retrieved 2026-11-01/);
    assert.match(page, /retrieved 2026-10-15 \(UTC\)/);
    assert.match(page, /does not establish that no such document exists/);
    assert.match(page, /retrieved 2026-09-24/);
    const native = fs.readFileSync(SOURCE, 'utf8');
    assert.match(native, /Section 5.A permits the Office Director/);
    assert.match(native, /Section 12 separately requires a written instrument/);
});

test('second term preserves reported dates and phase without borrowing verification or old deadlines', () => {
    const { record } = require('../docs/us/utah/oaip/rma/2026-002/record.json');
    assert.equal(record.supersedes, 'us-ut-oaip-rma-2025-002');
    assert.equal(record.status, 'enforcing');
    assert.equal(record.last_verified, null);
    assert.equal(record.effective, null);
    assert.equal(record.enacted, '2026-10-23');
    assert.deepEqual([record.term_start, record.term_end], ['2026-10-25', '2027-10-25']);
    assert.match(record.operational_observation, /remains in Phase 1/);
    assert.match(record.operational_observation, /has not approved Phase 2/);
    const page = fs.readFileSync(path.join(ROOT, 'docs/us/utah/oaip/rma/2026-002/index.html'), 'utf8');
    assert.match(page, /within 24 hours of detection/);
    assert.match(page, /30 days before expiration/);
    assert.match(page, /href="\/us\/utah\/oaip\/rma\/2025-002\/"/);
    const old = require('../docs/obligation/doctronic-rma-obligations-ai-authorized-rx-renewal.json');
    assert.equal(old.operative_status, 'inactive');
    const rx = require('../docs/obligation/doctronic-extension-obligations-ai-authorized-rx-renewal.json');
    assert.match(rx.content, /prior written Office approval/);
    assert.equal(rx.verified, undefined);
    assert.equal(rx.operative_status, 'operative');
    assert.equal(rx.lifecycle_status, 'in-force');
    const legion = require('../docs/us/utah/oaip/rma/2026-001/record.json').record;
    assert.deepEqual([legion.term_start, legion.term_end], ['2026-12-01', '2027-12-01']);
    assert.equal(legion.effective, null);
});

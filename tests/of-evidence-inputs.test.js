'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { withEvidenceBoundary } = require('../scripts/lib/obligation-first');
const admission = require('../scripts/lib/source-admission');

const ROOT = path.join(__dirname, '..');
const RECORDS = path.join(ROOT, 'docs/api/v1/of/records');
const records = fs.readdirSync(RECORDS).filter(name => name.endsWith('.json')).map(name => JSON.parse(fs.readFileSync(path.join(RECORDS, name), 'utf8')));
const byId = new Map(records.map(record => [record['@id'], record]));
const digestFile = relative => crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, relative))).digest('hex');

test('SB226 generated disclosures carry exact reviewed bridge inputs without promoting unknown roles', () => {
    const receipts = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/admission/receipts.json'), 'utf8'));
    for (const slug of ['disclose-genai-on-request', 'disclose-genai-high-risk-proactive']) {
        const relative = `data/examples/obligations/${slug}.md`;
        const native = fs.readFileSync(path.join(ROOT, relative));
        const summary = native.toString('utf8').split('## Summary\n\n')[1].split('\n## ')[0].trim().replace(/\s+/g, ' ');
        const id = `https://publedge.org/obligation/sb226-disclosure-and-ai-defense-${slug}.json`;
        const record = byId.get(id);
        assert.ok(record, id);
        const mappingText = fs.readFileSync(path.join(ROOT, 'data/examples/mapping/index.yml'), 'utf8');
        const entry = mappingText.split('- id: sb226-disclosure-and-ai-defense\n')[1].split('\n- id:')[0];
        const qualification = entry.match(/^  obligation_qualification: (.+)$/m)[1];
        assert.equal(record.content, qualification + ' ' + summary);
        assert.match(record.source_locator, /^Enrolled SB 226 §§13-75-101/);
        assert.deepEqual(record['pub:evidence_inputs'].map(input => input.kind), ['instrument', 'mapping-entry', 'obligation-definition']);
        assert.deepEqual(record['pub:evidence_inputs'].map(input => input.admission_status), ['reviewed-changes', 'reviewed-changes', 'reviewed-changes']);
        const definition = record['pub:evidence_inputs'][2];
        assert.equal(definition.native_file_sha256, admission.hash(native));
        assert.equal(definition.canonical_sha256, receipts.records[relative].record_sha256);
        assert.equal(definition.review_packet_sha256, receipts.records[relative].review.packet_sha256);
        assert.deepEqual(definition.retained_primary_sha256, [
            'data/admission/sources/utah-sb226/SB0226-enrolled.pdf',
            'data/admission/sources/utah-sb226/2026-10-15/chapter77.pdf',
            'data/admission/sources/utah-sb226/2026-10-15/chapter77-index.html',
            'data/admission/sources/utah-sb226/2026-10-15/SB0038-enrolled.pdf',
            'data/admission/sources/utah-sb226/2026-10-15/13-2-102-selector.html',
            'data/admission/sources/utah-sb226/2026-10-15/13-2-102-body.html'
        ].map(digestFile).sort());
        const mapping = record['pub:evidence_inputs'][1];
        assert.equal(mapping.canonical_unit, 'entry:sb226-disclosure-and-ai-defense');
        const applicable = admission.effectiveUnitReviews(receipts.records[mapping.native_path])[mapping.canonical_unit];
        assert.equal(mapping.canonical_sha256, applicable.review.after_sha256);
        assert.ok(admission.receiptLineage(receipts.records[mapping.native_path]).includes(applicable.receipt));
        assert.equal(mapping.review_packet_sha256, receipts.records[mapping.native_path].review.packet_sha256);
        assert.equal(record.admission_status, 'source-consistency-reviewed-changes');
        assert.equal(record['pub:source_review_state'], 'declared');
        assert.equal(record.verified, '2026-04-21');
        for (const field of ['lifecycle_status', 'operative_status', 'enforcement_status']) assert.equal(record[field], 'unknown');
        assert.equal(Object.hasOwn(record, 'effective'), false);
        assert.equal(Object.hasOwn(record, 'duty_holder'), false);
        assert.ok(record['pub:source_review_unresolved'].some(item => /current-codification bridge.*not validated/.test(item)));
        const mirror = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/obligation', `sb226-disclosure-and-ai-defense-${slug}.json`), 'utf8'));
        assert.deepEqual(mirror, record);
    }
});

test('every OF record declares exact native evidence inputs and explicit review uncertainty', () => {
    assert.equal(records.length, 140);
    assert.equal(records.filter(r => r['@type'] !== 'of:Tombstone').length, 125);
    for (const record of records) {
        if (record['@type'] === 'of:Tombstone') continue;
        assert.equal(record.projection_basis, 'native-record-projection', record['@id']);
        assert.ok(['legacy-unreviewed', 'source-consistency-reviewed-changes'].includes(record.admission_status), record['@id']);
        assert.ok(Object.hasOwn(record, 'source_review_conflicts'), record['@id']);
        assert.ok(['legacy-unreviewed-source-reference', 'reviewed-source-reference'].includes(record.evidence_type), record['@id']);
        assert.ok(Array.isArray(record['pub:evidence_inputs']) && record['pub:evidence_inputs'].length, record['@id']);
        for (const input of record['pub:evidence_inputs']) {
            assert.equal(input.native_file_sha256, digestFile(input.native_path), `${record['@id']} ${input.native_path}`);
            assert.match(input.canonical_sha256, /^[a-f0-9]{64}$/);
            assert.ok(Object.hasOwn(input, 'canonical_unit'));
            assert.ok(Object.hasOwn(input, 'review_packet_sha256'));
            assert.ok(Object.hasOwn(input, 'retained_primary_sha256'));
            assert.ok(Object.hasOwn(input, 'unresolved'));
        }
    }
});

test('per-kind input chains preserve mixed legacy and reviewed status', () => {
    // A reviewed instrument cannot promote a term whose mapping entry remains legacy-unreviewed.
    const mixed = byId.get('https://publedge.org/term/doctronic-rma-obligations.json');
    assert.deepEqual(mixed['pub:evidence_inputs'].map(input => input.kind), ['instrument', 'mapping-entry']);
    assert.deepEqual(mixed['pub:evidence_inputs'].map(input => input.admission_status), ['reviewed-changes', 'legacy-unreviewed']);
    assert.equal(mixed.admission_status, 'legacy-unreviewed');
    assert.equal(mixed.evidence_type, 'legacy-unreviewed-source-reference');

    // Reviewing every input of the draft JIA term must not promote the draft.
    const term = byId.get('https://publedge.org/term/utah-mental-health-chatbot-disclosure-2026q2-first-session.json');
    assert.deepEqual(term['pub:evidence_inputs'].map(input => input.kind), ['instrument', 'mapping-entry']);
    assert.deepEqual(term['pub:evidence_inputs'].map(input => input.admission_status), ['reviewed-changes', 'reviewed-changes']);
    assert.equal(term.admission_status, 'source-consistency-reviewed-changes');
    assert.equal(term.evidence_type, 'reviewed-source-reference');
    assert.equal(term.source_review_conflicts, null);
    assert.ok(term['pub:source_review_unresolved'].some(item => /30-minute/i.test(item)));
    assert.equal(term.lifecycle_status, 'draft');
    assert.deepEqual(term['pub:evidence_inputs'][1].retained_primary_sha256, ['4a46dfa2524603d0ae5b90b9941c755206c19b16b269add496f55191749c4e9f']);

    const obligation = byId.get('https://publedge.org/obligation/utah-mental-health-chatbot-disclosure-2026q2-first-session-disclose-genai-on-first-session.json');
    assert.deepEqual(obligation['pub:evidence_inputs'].map(input => input.kind), ['instrument', 'mapping-entry', 'obligation-definition']);
    assert.equal(obligation.admission_status, 'source-consistency-reviewed-changes');
    assert.notEqual(obligation.lifecycle_status, 'in-force');

    const instrument = byId.get('https://publedge.org/instrument/us-ut-oaip-rma-2025-002.json');
    assert.deepEqual(instrument['pub:evidence_inputs'].map(input => input.kind), ['instrument']);
    assert.equal(instrument.admission_status, 'source-consistency-reviewed-changes');
    assert.equal(instrument.evidence_type, 'reviewed-source-reference');
    assert.equal(instrument.source_review_conflicts, null);
    assert.ok(instrument['pub:source_review_unresolved'].some(item => /conflict/i.test(item)));

    const sb149Term = byId.get('https://publedge.org/term/sb149-learning-lab-and-ai-defense.json');
    assert.deepEqual(sb149Term['pub:evidence_inputs'].map(input => input.admission_status), ['reviewed-changes', 'reviewed-changes']);
    assert.equal(sb149Term.admission_status, 'source-consistency-reviewed-changes');
    assert.equal(sb149Term.evidence_type, 'reviewed-source-reference');
});

test('invalid or absent evidence input digests fail before projection', () => {
    const valid = { kind: 'instrument', native_path: 'record.md', native_file_sha256: '1'.repeat(64), canonical_unit: null, canonical_sha256: '2'.repeat(64), admission_status: 'legacy-unreviewed', review_packet_sha256: null, retained_primary_sha256: null, unresolved_review_state: 'unknown', unresolved: null };
    const reviewed = { ...valid, admission_status: 'reviewed-changes', review_packet_sha256: '3'.repeat(64), retained_primary_sha256: ['4'.repeat(64)], unresolved_review_state: 'none-declared', unresolved: [] };
    assert.throws(() => withEvidenceBoundary({ '@id': 'https://example.com/record' }, []), /Missing exact native evidence input/);
    assert.throws(() => withEvidenceBoundary({ '@id': 'https://example.com/record' }, [{ ...valid, canonical_sha256: null }]), /Missing exact native evidence input/);
    assert.doesNotThrow(() => withEvidenceBoundary({ '@id': 'https://example.com/record' }, [reviewed]));
    assert.throws(() => withEvidenceBoundary({ '@id': 'https://example.com/record' }, [{ ...reviewed, admission_status: undefined }]), /Missing exact native evidence input/);
    const missingStatus = { ...reviewed };
    delete missingStatus.admission_status;
    assert.throws(() => withEvidenceBoundary({ '@id': 'https://example.com/record' }, [missingStatus]), /Missing exact native evidence input/);
    assert.throws(() => withEvidenceBoundary({ '@id': 'https://example.com/record' }, [{ ...reviewed, review_packet_sha256: null }]), /Missing exact native evidence input/);
    assert.doesNotThrow(() => withEvidenceBoundary({ '@id': 'https://example.com/record' }, [{ ...reviewed, retained_primary_sha256: null }]));
    const missingPrimary = { ...reviewed };
    delete missingPrimary.retained_primary_sha256;
    assert.throws(() => withEvidenceBoundary({ '@id': 'https://example.com/record' }, [missingPrimary]), /Missing exact native evidence input/);
    assert.throws(() => withEvidenceBoundary({ '@id': 'https://example.com/record' }, [{ ...reviewed, unresolved_review_state: 'declared' }]), /Missing exact native evidence input/);
    assert.throws(() => withEvidenceBoundary({ '@id': 'https://example.com/record' }, [{ ...reviewed, unresolved_review_state: 'declared', unresolved: [null] }]), /Missing exact native evidence input/);
    assert.throws(() => withEvidenceBoundary({ '@id': 'https://example.com/record' }, [{ ...reviewed, native_path: 123 }]), /Missing exact native evidence input/);
    assert.throws(() => withEvidenceBoundary({ '@id': 'https://example.com/record' }, [{ ...reviewed, native_file_sha256: { toString: () => '1'.repeat(64) } }]), /Missing exact native evidence input/);
    assert.throws(() => withEvidenceBoundary({ '@id': 'https://example.com/record' }, [{ ...valid, review_packet_sha256: '3'.repeat(64) }]), /Missing exact native evidence input/);
});

test('Legion mapping qualifications stay local to its entry', () => {
    const mappingFile = 'data/examples/mapping/index.yml';
    const receipt = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/admission/receipts.json'))).records[mappingFile];
    const specificLimit = 'No written commencement date or status finding.';
    assert.deepEqual(receipt.unresolved, receipt.supersedes.receipt.unresolved);
    assert.equal(admission.effectiveUnitReviews(receipt)['entry:legion-rma-obligations'].review.qualifications.exceptions, specificLimit);

    const firstSession = 'utah-mental-health-chatbot-disclosure-2026q2-first-session';
    for (const url of [
        'https://publedge.org/term/' + firstSession + '.json',
        'https://publedge.org/obligation/' + firstSession + '-disclose-genai-on-first-session.json'
    ]) {
        const draft = byId.get(url);
        const mapping = draft['pub:evidence_inputs'].find(input => input.kind === 'mapping-entry');
        assert.deepEqual(mapping.unresolved, receipt.supersedes.receipt.unresolved);
        assert.ok(!draft['pub:source_review_unresolved'].includes(specificLimit));
    }
});

test('all Legion projections preserve the instrument limits and exclude unrelated mapping history', () => {
    const receipts = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/admission/receipts.json'))).records;
    const instrumentLimits = receipts['data/examples/instruments/us-ut-oaip-rma-2026-001.md'].unresolved;
    assert.ok(instrumentLimits.some(limit => limit.includes('Section 2.B commencement notice')));
    assert.ok(instrumentLimits.some(limit => limit.includes('malpractice insurance')));
    assert.ok(instrumentLimits.some(limit => limit.includes('UAC R156-1')));
    const draftLimit = receipts['data/examples/mapping/index.yml'].unresolved.find(limit => limit.includes('30-minute re-display'));
    assert.ok(draftLimit);
    const legion = records.filter(record => record['@type'] !== 'of:Tombstone' && record['pub:evidence_inputs'].some(input =>
        input.canonical_unit === 'entry:legion-rma-obligations'
    ));
    assert.equal(legion.length, 9);
    for (const record of legion) {
        const instrument = record['pub:evidence_inputs'].find(input => input.kind === 'instrument');
        const mapping = record['pub:evidence_inputs'].find(input => input.kind === 'mapping-entry');
        assert.deepEqual(mapping.unresolved, ['No written commencement date or status finding.']);
        assert.equal(mapping.unresolved_review_state, 'declared');
        assert.deepEqual(instrument.unresolved, instrumentLimits);
        const projectedLimits = record['pub:source_review_unresolved'];
        for (const limit of instrumentLimits) assert.ok(projectedLimits.includes(limit), record['@id']);
        assert.ok(!projectedLimits.includes(draftLimit), record['@id']);
    }
});

test('projection and evidence fields use explicit, scoped adopter predicates', () => {
    const vocab = 'https://publedge.org/vocab/';
    const fields = {
        admission_status: 'pub:inputAdmissionStatus',
        canonical_sha256: 'pub:canonicalSha256',
        canonical_unit: 'pub:canonicalUnit',
        native_file_sha256: 'pub:nativeFileSha256',
        native_path: 'pub:nativePath',
        retained_primary_sha256: 'pub:retainedPrimarySha256',
        review_packet_sha256: 'pub:reviewPacketSha256',
        unresolved: 'pub:unresolved',
        unresolved_review_state: 'pub:unresolvedReviewState'
    };
    assert.ok(records.length);
    for (const record of records) {
        if (record['@type'] === 'of:Tombstone') continue;
        const [, context] = record['@context'];
        assert.equal(context.pub, vocab);
        assert.equal(context.admission_status, 'pub:admissionStatus');
        assert.equal(context.projection_basis, 'pub:projectionBasis');
        assert.equal(context.source_review_conflicts, 'pub:sourceReviewConflicts');
        const scope = context['pub:evidence_inputs'];
        assert.equal(scope['@id'], vocab + 'evidence_inputs');
        assert.deepEqual(scope['@context'], fields);
        for (const input of record['pub:evidence_inputs']) {
            for (const key of Object.keys(input)) {
                if (key === 'kind') continue; // Shared of:kind
                assert.ok(Object.hasOwn(fields, key), `Unmapped evidence field ${key}`);
            }
        }
    }
});

test('both static discovery files link to the generated naming profile', () => {
    const path = '/.well-known/obligation-first-naming-profile.jsonld';
    const profile = JSON.parse(fs.readFileSync(ROOT + '/docs' + path));
    const url = new URL(path, profile.adopter).href;
    assert.equal(require('../docs/agents.json').discovery.naming_profile, url);
    assert.ok(fs.readFileSync(ROOT + '/docs/llms.txt', 'utf8').includes('](' + url + ')'));
});

test('withdrawn draft issuance remains reserved without a successor', t => {
    const { reviewedRemoval, writeObligationFirstRecords } = require('../scripts/lib/obligation-first');
    const id = 'https://publedge.org/determination/us-ut-oaip-jia-2026-001-issuance.json';
    assert.equal(reviewedRemoval.id, id);
    assert.equal(reviewedRemoval.replacement_status, 'none');
    assert.equal(reviewedRemoval.replaced_by, undefined);
    assert.equal(byId.has(id), false);
    const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'pub-withdrawal-'));
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
    assert.throws(() => writeObligationFirstRecords({}, { determinations: [{ '@id': id }] }, dir, '2026-12-21'),
        /Reserved withdrawn issuance/);
    assert.deepEqual(fs.readdirSync(dir), []);
});

test('v1 projection matches the independently pinned profile and keeps every exclusion', () => {
    const fixture = 'tests/fixtures/of-v1-candidate/';
    const readJson = relative => JSON.parse(fs.readFileSync(path.join(ROOT, relative), 'utf8'));
    // A regenerated declaration must not silently authorize removing a hold.
    assert.equal(digestFile(fixture + 'candidate.json'), 'fb5654dcf7f8fa6a6403a66bd92502d2718b0212aba741bb550e07b40ae3e558');
    const candidate = readJson(fixture + 'candidate.json');
    for (const [file, expected] of Object.entries(candidate.sha256)) {
        assert.equal(digestFile(fixture + file), expected, file);
    }
    const live = 'docs/.well-known/obligation-first-naming-profile';
    assert.equal(digestFile(live + '.jsonld'), '2ced8acf29c2ef8312df778a855ea866f9ebe1dff35cf0c440e62383996ac801');
    assert.equal(digestFile(live + '-manifest.txt'), 'be6dd1b4bb13b7ff2bb4d1ba4944da958af8c0b8a2c2af96a53ba2a31430dd1c');
    assert.deepEqual(readJson(fixture + 'profile.jsonld'), {
        ...readJson(live + '.jsonld'),
        profileVersion: '2.0.3',
        appliesTo: 'obligation-first >=1.0.0 <1.0.1'
    });

    const holds = readJson(fixture + 'exclusions.json');
    assert.equal(holds.length, candidate.exclusions);
    assert.equal(new Set(holds.map(h => h.subject + '#' + h.predicate)).size, holds.length);
    assert.equal(holds.filter(h => h.reason === 'operator-evidence' && h.predicate === '@type').length, 6);
    assert.equal(holds.length, 6);

    const api = 'docs/api/v1/of/';
    const bundles = Object.entries(readJson(api + 'index.json').files)
        .flatMap(([kind, name]) => readJson(api + name)[kind]);
    const bundled = new Map(bundles.map(record => [record['@id'], record]));
    // The pinned development trial predates the extension. Account for each
    // added live identifier without changing the trial or any of its holds.
    const baseline = require('./fixtures/of-identifier-continuity.json').identifiers;
    assert.equal(baseline.length, candidate.records);
    const expected = new Set(baseline.map(row => row.id));
    for (const suffix of [
        'instrument/us-ut-oaip-rma-2026-002', 'determination/us-ut-oaip-rma-2026-002-issuance',
        'party/us-ut-oaip-rma-2026-002-doctronic-inc',
        'party/us-ut-oaip-rma-2026-002-utah-office-of-artificial-intelligence-policy',
        'party/us-ut-oaip-rma-2026-002-utah-division-of-professional-licensing',
        'term/doctronic-extension-obligations',
        ...['ai-authorized-rx-renewal', 'rma-monthly-report-to-oaip', 'rma-hold-harmless-state',
            'telehealth-compliance-per-proposal'].map(id => 'obligation/doctronic-extension-obligations-' + id)
    ]) expected.add('https://publedge.org/' + suffix + '.json');
    assert.deepEqual(new Set(byId.keys()), expected);
    assert.equal(records.length, expected.size);
    assert.equal(bundles.length, expected.size);
    assert.deepEqual(new Set(bundled.keys()), new Set(byId.keys()));
    for (const { subject, predicate, object } of holds) {
        const record = byId.get(subject);
        assert.ok(record, subject);
        assert.deepEqual(bundled.get(subject), record, subject);
        assert.deepEqual(readJson('docs' + new URL(subject).pathname), record, subject);
        const actual = predicate === 'content'
            ? { sha256: crypto.createHash('sha256').update(record.content, 'utf8').digest('hex') }
            : record[predicate];
        assert.deepEqual(actual, object, subject + ' ' + predicate);
    }
});

test('retired examples resolve as exact notices without claims, dates or successors', () => {
    const plan = require('../data/admission/sources/publedge-catalog/retirements-2026-12-29.json');
    const prior = require('./fixtures/of-identifier-continuity.json').identifiers;
    const ids = Object.keys(plan.identifiers);
    assert.equal(ids.length, 15);
    const notices = require('../docs/api/v1/of/tombstones.json').tombstones;
    assert.deepEqual(notices.map(r => r['@id']).sort(), ids.sort());
    for (const r of notices) {
        const id = r['@id'];
        const former = prior.find(b => b.id === id);
        assert.equal(former.state, 'active');
        assert.equal(former.type, plan.identifiers[id]);
        assert.deepEqual(r, {
            '@context': ['https://obligationfirst.org/v1/context.jsonld', {pub:'https://publedge.org/vocab/'}],
            '@id': id, '@type': 'of:Tombstone', 'pub:id': path.basename(id, '.json'),
            former_type: former.type, deprecated: true,
            notes: 'Example retired from PubLedge on 2026-12-29. No replacement.'
        });
        assert.deepEqual(byId.get(id), r);
        assert.deepEqual(JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', new URL(id).pathname))), r);
    }
    for (const r of records.filter(r => r['@type'] !== 'of:Tombstone')) {
        assert.ok(!ids.some(id => JSON.stringify(r).includes(id)), r['@id']);
    }
    for (const file of Object.keys(plan.files)) assert.ok(!fs.existsSync(path.join(ROOT, file)), file);
});

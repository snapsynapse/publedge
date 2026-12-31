'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const test = require('node:test');
const Ajv2020 = require('ajv/dist/2020');
const addFormats = require('ajv-formats');
const admission = require('../scripts/lib/source-admission');
const admissionCheck = require('../scripts/check-source-admission');

const ROOT = path.join(__dirname, '..');
const FILE = 'data/examples/instruments/example.md';
const SOURCE = 'data/admission/sources/notice.txt';
const DOCUMENT = 'Official Notice 226, issued by Example Office, version 2026.\nSection 8 applies to providers with the stated exception beginning January 1, 2027.\n';
const BEFORE = '---\nid: us-ut-example-jia-2026-001\ntype: jia\nsource: authority-issued\nstatus: enacted\neditorial_status: reviewed\njurisdiction: us-ut\nauthority: example-office\nlast_verified: 2026-01-01\n---\n\n## Duty\n\n| Property | Value |\n|---|---|\n| Scope | All deployers |\n| Verified | 2026-01-01 |\n\nProviders must comply, subject to the stated exception.\n';
const AFTER = BEFORE.replace('All deployers', 'Providers');

function fixture() {
    const previous = admission.markdownSnapshot(BEFORE);
    const current = admission.markdownSnapshot(AFTER);
    const key = 'section:Duty/property:Scope';
    const evidence = {
        snapshot_path: SOURCE,
        snapshot_sha256: admission.hash(DOCUMENT),
        original: { path: SOURCE, sha256: admission.hash(DOCUMENT) },
        acquisition: 'retained_snapshot',
        official_url: 'https://example.gov/notice-226',
        document_id: 'Notice 226',
        document_title: 'Official Notice 226',
        issuing_body: 'Example Office',
        document_type: 'official notice',
        version: '2026',
        locator: 'Section 8',
        excerpt: 'Section 8 applies to providers with the stated exception beginning January 1, 2027.',
        identity_excerpts: ['Official Notice 226, issued by Example Office, version 2026.']
    };
    const receipt = {
        record_sha256: current.sha256,
        baseline_sha256: previous.sha256,
        whole_record: { before_sha256: previous.sha256, after_sha256: current.sha256 },
        review: { actor_type: 'agent', actor: 'test-reviewer', reviewed_at: '2026-09-09T12:00:00Z', decision: 'source-consistency-reviewed', scope: 'Scope correction only' },
        unresolved: ['Current applicability remains outside this fixture'],
        evidence: { notice: evidence },
        units: {
            [key]: {
                before_sha256: previous.units[key].sha256,
                after_sha256: current.units[key].sha256,
                candidate_content: current.units[key].content,
                reason: 'Remove unsupported universal scope',
                qualifications: { scope: 'Providers in Section 8', exceptions: 'The stated exception remains', time: 'January 1, 2027; no Verified renewal' },
                evidence: ['notice']
            }
        }
    };
    receipt.review.packet_sha256 = admission.packetDigest(receipt);
    return {
        current: { [FILE]: current },
        legacy: { version: 1, status: 'legacy-unreviewed', records: { [FILE]: { sha256: previous.sha256, units: admission.unitHashes(previous) } } },
        admissions: { version: 1, records: { [FILE]: receipt } },
        read: candidate => { assert.equal(candidate, SOURCE); return Buffer.from(DOCUMENT); },
        now: new Date('2026-09-09T13:00:00Z')
    };
}

test('reviewed change binds record, units, source bytes, and packet', () => {
    const result = admission.validateAdmission(fixture());
    assert.equal(result.status, 'passed');
    assert.equal(result.total_records, 1);
    assert.equal(result.records_with_reviewed_changes, 1);
    assert.equal(result.changed_units_reviewed, 1);
});

test('unchanged baseline remains explicitly legacy-unreviewed', () => {
    const data = fixture();
    data.current[FILE] = admission.markdownSnapshot(BEFORE);
    data.admissions.records = {};
    const result = admission.validateAdmission(data);
    assert.equal(result.status, 'passed');
    assert.equal(result.legacy_unreviewed_records, 1);
    assert.equal(result.records_with_reviewed_changes, 0);
});

test('missing, stale, pending, wrong-document, and self-derived evidence fail', () => {
    const missing = fixture();
    missing.admissions.records = {};
    assert.match(admission.validateAdmission(missing).errors.join('\n'), /requires an admission receipt/);
    const stale = fixture();
    stale.admissions.records[FILE].record_sha256 = admission.hash('wrong');
    assert.match(admission.validateAdmission(stale).errors.join('\n'), /Receipt is stale/);
    const pending = fixture();
    pending.admissions.records[FILE].review.decision = 'pending';
    pending.admissions.records[FILE].review.packet_sha256 = admission.packetDigest(pending.admissions.records[FILE]);
    assert.match(admission.validateAdmission(pending).errors.join('\n'), /Pending\/rejected/);
    const wrong = fixture();
    wrong.read = () => Buffer.from(DOCUMENT.replace('Notice 226', 'Notice 227'));
    assert.match(admission.validateAdmission(wrong).errors.join('\n'), /snapshot changed/);
    const selfDerived = fixture();
    selfDerived.admissions.records[FILE].evidence.notice.snapshot_path = FILE;
    selfDerived.admissions.records[FILE].review.packet_sha256 = admission.packetDigest(selfDerived.admissions.records[FILE]);
    assert.match(admission.validateAdmission(selfDerived).errors.join('\n'), /retained under data\/admission\/sources/);
});

test('agent review cannot renew Verified', () => {
    const data = fixture();
    const current = admission.markdownSnapshot(AFTER.replace('| Verified | 2026-01-01 |', '| Verified | 2026-09-09 |'));
    const receipt = data.admissions.records[FILE];
    const key = 'section:Duty/property:Verified';
    receipt.record_sha256 = current.sha256;
    receipt.whole_record.after_sha256 = current.sha256;
    receipt.units[key] = {
        before_sha256: data.legacy.records[FILE].units[key],
        after_sha256: current.units[key].sha256,
        candidate_content: current.units[key].content,
        reason: 'Attempted freshness renewal',
        qualifications: { scope: 'Fixture only', exceptions: 'No exception change', time: 'Claims a new review time' },
        evidence: ['notice']
    };
    receipt.review.packet_sha256 = admission.packetDigest(receipt);
    data.current[FILE] = current;
    assert.match(admission.validateAdmission(data).errors.join('\n'), /cannot renew Verified/);
});

test('future retrieval timestamps and PubLedge hosted evidence fail admission', () => {
    const future = fixture();
    const evidence = future.admissions.records[FILE].evidence.notice;
    evidence.acquisition = 'primary_retrieval';
    evidence.retrieval = {
        http_status: 200,
        retrieved_at: '2026-09-10T12:00:00Z',
        final_url: evidence.official_url,
        content_type: 'text/plain'
    };
    future.admissions.records[FILE].review.packet_sha256 = admission.packetDigest(future.admissions.records[FILE]);
    assert.match(admission.validateAdmission(future).errors.join('\n'), /Retrieval timestamp cannot be in the future/);

    const hosted = fixture();
    hosted.admissions.records[FILE].evidence.notice.official_url = 'https://publedge.org/us/example/record.json';
    hosted.admissions.records[FILE].review.packet_sha256 = admission.packetDigest(hosted.admissions.records[FILE]);
    assert.match(admission.validateAdmission(hosted).errors.join('\n'), /cannot serve as primary admission evidence/);
});

test('review snapshot may bind separately retained binary original bytes without normalization', () => {
    const data = fixture();
    const rawPath = 'data/admission/sources/notice-original.bin';
    const raw = Buffer.from([0x25, 0x50, 0x44, 0x46, 0x0d, 0x0a, 0x00, 0xff]);
    const evidence = data.admissions.records[FILE].evidence.notice;
    evidence.original = { path: rawPath, sha256: admission.hash(raw) };
    data.read = candidate => candidate === SOURCE ? Buffer.from(DOCUMENT) : candidate === rawPath ? raw : assert.fail(candidate);
    data.admissions.records[FILE].review.packet_sha256 = admission.packetDigest(data.admissions.records[FILE]);
    assert.equal(admission.validateAdmission(data).status, 'passed');
});

function compileSchema(relative) {
    const schema = JSON.parse(fs.readFileSync(path.join(ROOT, relative), 'utf8'));
    const ajv = new Ajv2020({ allErrors: true, strict: true, strictRequired: false, allowUnionTypes: true });
    addFormats(ajv);
    return ajv.compile(schema);
}

test('generic published authority-issued record requires actual evidence', () => {
    const validate = compileSchema('schema/instrument.schema.json');
    const generic = {
        id: 'us-ut-example-jia-2026-999', type: 'jia', source: 'authority-issued',
        status: 'enforcing', editorial_status: 'published', jurisdiction: 'us-ut', authority: 'example-office',
        official_url: null, publication_citations: null, source_documents: null,
        authority_response: null, issuance_event: null, enacted: null
    };
    assert.equal(validate(generic), false, JSON.stringify(validate.errors));
});

test('generated record schema preserves the same issued-evidence boundary', () => {
    const validate = compileSchema('docs/schema/json/record.schema.json');
    const sample = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/us/utah/oaip/jia/2026-001/record.json'), 'utf8'));
    assert.deepEqual(Object.keys(sample.meta.admission).sort(), ['limits', 'status']);
    // The JIA draft now carries reviewed source-consistency changes; the
    // issued-evidence boundary must hold for a reviewed draft too.
    assert.equal(sample.meta.admission.status, 'reviewed-changes');
    sample.record.source = 'authority-issued';
    sample.record.status = 'enforcing';
    sample.record.editorial_status = 'published';
    sample.record.official_url = null;
    sample.record.publication_citations = null;
    sample.record.source_documents = [];
    assert.equal(validate(sample), false, JSON.stringify(validate.errors));
});

test('current admission accounting matches every emitted source collection exactly', () => {
    const result = admissionCheck.runCurrent({ root: ROOT });
    assert.deepEqual(result.errors, []);
    assert.equal(result.total_records, 54);
    assert.equal(result.legacy_unreviewed_records + result.records_with_reviewed_changes, result.total_records);

    const counts = Object.fromEntries(['containers', 'primaries', 'authorities', 'mappings'].map(name => {
        const payload = JSON.parse(fs.readFileSync(path.join(ROOT, `docs/api/v1/${name}.json`), 'utf8'));
        assert.equal(payload.meta.count, payload.items.length, `${name} count must match emitted items`);
        return [name, payload.items.length];
    }));
    assert.deepEqual(counts, { containers: 16, primaries: 32, authorities: 5, mappings: 14 });
    const ofCounts = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/api/v1/of/index.json'), 'utf8')).counts;
    assert.equal(ofCounts.instruments, counts.containers);
    assert.equal(ofCounts.authorities, counts.authorities);
});

test('an unreviewed source change blocks the build and local MCP before output', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'publedge-admission-gate-'));
    for (const entry of ['scripts', 'data', 'mcp-server.js', 'package.json', 'project.yml']) {
        fs.cpSync(path.join(ROOT, entry), path.join(root, entry), { recursive: true });
    }
    fs.appendFileSync(path.join(root, 'data/examples/instruments/us-cftc-dsio-il-2017-001.md'), '\nUnreviewed claim.\n');

    // This copied fixture has no owner Git history. Its receipt snapshot still
    // rejects unreviewed content; a production CI base cannot resolve here.
    const fixtureEnv = { ...process.env, SOURCE_ADMISSION_BASE: '' };
    const build = spawnSync(process.execPath, ['scripts/build.js'], { cwd: root, encoding: 'utf8', env: fixtureEnv });
    assert.notEqual(build.status, 0);
    assert.match(`${build.stdout}\n${build.stderr}`, /Changed\/new source information requires an admission receipt/);
    assert.equal(fs.existsSync(path.join(root, 'docs/api/v1/containers.json')), false);

    const mcp = spawnSync(process.execPath, ['mcp-server.js'], { cwd: root, encoding: 'utf8', env: fixtureEnv });
    assert.notEqual(mcp.status, 0);
    assert.match(`${mcp.stdout}\n${mcp.stderr}`, /Changed\/new source information requires an admission receipt/);
});

test('history comparison rejects a dropped accepted receipt', () => {
    const result = { status: 'passed', errors: [] };
    admissionCheck.retainPriorReceipts(result, { records: {} }, { records: { [FILE]: { record_sha256: 'accepted' } } });
    assert.equal(result.status, 'failed');
    assert.match(result.errors.join('\n'), /previously reviewed record lost its receipt/);
});

test('authority-issued promotion requires an actual issuance instrument', () => {
    const data = fixture();
    const before = BEFORE
        .replace('source: authority-issued', 'source: demonstration-remap')
        .replace('status: enacted', 'status: proposed')
        .replace('editorial_status: reviewed', 'editorial_status: draft');
    const after = before
        .replace('source: demonstration-remap', 'source: authority-issued')
        .replace('status: proposed', 'status: enforcing')
        .replace('editorial_status: draft', 'editorial_status: published');
    const previous = admission.markdownSnapshot(before);
    const current = admission.markdownSnapshot(after);
    const receipt = data.admissions.records[FILE];
    receipt.baseline_sha256 = previous.sha256;
    receipt.record_sha256 = current.sha256;
    receipt.whole_record = { before_sha256: previous.sha256, after_sha256: current.sha256 };
    receipt.evidence.notice.document_type = 'official authority instrument';
    receipt.units = {};
    for (const key of ['metadata:source', 'metadata:status', 'metadata:editorial_status']) {
        receipt.units[key] = {
            before_sha256: previous.units[key].sha256,
            after_sha256: current.units[key].sha256,
            candidate_content: current.units[key].content,
            reason: 'Bind issued status to the authority instrument',
            qualifications: { scope: 'Fixture record', exceptions: 'No wider applicability', time: 'As stated in the instrument' },
            evidence: ['notice']
        };
    }
    data.current[FILE] = current;
    data.legacy.records[FILE] = { sha256: previous.sha256, units: admission.unitHashes(previous) };
    receipt.review.packet_sha256 = admission.packetDigest(receipt);
    assert.equal(admission.validateAdmission(data).status, 'passed');

    receipt.evidence.notice.document_type = 'draft proposal';
    receipt.review.packet_sha256 = admission.packetDigest(receipt);
    assert.match(admission.validateAdmission(data).errors.join('\n'), /proposals, drafts, complaints, and press coverage are insufficient/);
    receipt.evidence.notice.document_type = 'filed complaint';
    receipt.review.packet_sha256 = admission.packetDigest(receipt);
    assert.match(admission.validateAdmission(data).errors.join('\n'), /proposals, drafts, complaints, and press coverage are insufficient/);
});

const { parseFrontmatter } = require('../scripts/lib/parse');
const { loadMarkdownDir } = require('../scripts/lib/content');
const projection = require('../scripts/lib/api-projection');
const obligationFirst = require('../scripts/lib/obligation-first');

const JIA_FILE = 'data/examples/instruments/us-ut-oaip-jia-2026-001.md';
const DRAFT_BEFORE = BEFORE
    .replace('source: authority-issued', 'source: publedge-original-draft')
    .replace('status: enacted', 'status: proposed')
    .replace('editorial_status: reviewed', 'editorial_status: draft');

// Rebind the fixture receipt to a before/after pair whose changed metadata units are
// all reviewed against the fixture notice, then return the admission result.
function admitMetadataChange(before, after, documentType = 'official authority instrument') {
    const data = fixture();
    const previous = admission.markdownSnapshot(before);
    const current = admission.markdownSnapshot(after);
    const receipt = data.admissions.records[FILE];
    receipt.baseline_sha256 = previous.sha256;
    receipt.record_sha256 = current.sha256;
    receipt.whole_record = { before_sha256: previous.sha256, after_sha256: current.sha256 };
    receipt.evidence.notice.document_type = documentType;
    receipt.units = {};
    const changed = [...new Set([...Object.keys(previous.units), ...Object.keys(current.units)])]
        .filter(key => previous.units[key]?.sha256 !== current.units[key]?.sha256);
    for (const key of changed) {
        receipt.units[key] = {
            before_sha256: previous.units[key]?.sha256 || null,
            after_sha256: current.units[key]?.sha256 || null,
            candidate_content: current.units[key]?.content ?? null,
            reason: 'Fixture metadata change',
            qualifications: { scope: 'Fixture record', exceptions: 'No wider applicability', time: 'As stated in the instrument' },
            evidence: ['notice']
        };
    }
    data.current[FILE] = current;
    data.legacy.records[FILE] = { sha256: previous.sha256, units: admission.unitHashes(previous) };
    receipt.review.packet_sha256 = admission.packetDigest(receipt);
    return admission.validateAdmission(data);
}

test('native instrument schema rejects a promoted or issued-looking PubLedge original draft', () => {
    const validate = compileSchema('schema/instrument.schema.json');
    const jia = parseFrontmatter(fs.readFileSync(path.join(ROOT, JIA_FILE), 'utf8')).frontmatter;
    assert.equal(jia.source, 'publedge-original-draft');
    assert.equal(jia.status, 'proposed');
    assert.equal(jia.editorial_status, 'draft');
    assert.equal(validate(jia), true, JSON.stringify(validate.errors));
    const mutations = {
        'unissued proposal with an issuer': record => { record.issued_by = { name: 'OAIP' }; },
        'status enforcing': record => { record.status = 'enforcing'; },
        'status enacted and editorial published': record => { record.status = 'enacted'; record.editorial_status = 'published'; },
        'proposed but carrying issuance fields': record => { record.issuance_event = 'Signed by OAIP'; record.enacted = '2026-09-01'; },
        'relabelled authority-issued and enforcing without evidence': record => { record.source = 'authority-issued'; record.status = 'enforcing'; record.editorial_status = 'published'; }
    };
    for (const [name, mutate] of Object.entries(mutations)) {
        const mutated = structuredClone(jia);
        mutate(mutated);
        assert.equal(validate(mutated), false, `${name} must fail the native schema`);
    }
});

test('admission rejects an original draft promoted to a published-like status even with a reviewed receipt', () => {
    const promoted = DRAFT_BEFORE
        .replace('status: proposed', 'status: enforcing')
        .replace('editorial_status: draft', 'editorial_status: published');
    assert.match(admitMetadataChange(DRAFT_BEFORE, promoted).errors.join('\n'), /original drafts must remain proposed/);

    const issuedLooking = DRAFT_BEFORE.replace('editorial_status: draft\n', 'editorial_status: draft\nissuance_event: Signed by Example Office\nenacted: 2026-09-01\n');
    assert.match(admitMetadataChange(DRAFT_BEFORE, issuedLooking).errors.join('\n'), /original drafts must remain proposed/);

    const editorialOnly = DRAFT_BEFORE.replace('editorial_status: draft', 'editorial_status: reviewed');
    assert.equal(admitMetadataChange(DRAFT_BEFORE, editorialOnly).status, 'passed');
});

test('a draft JIA may only become issued through an authority instrument that changes its source', () => {
    const signedOff = DRAFT_BEFORE
        .replace('source: publedge-original-draft', 'source: authority-issued')
        .replace('status: proposed', 'status: enforcing')
        .replace('editorial_status: draft', 'editorial_status: published');
    assert.equal(admitMetadataChange(DRAFT_BEFORE, signedOff).status, 'passed');
    assert.match(admitMetadataChange(DRAFT_BEFORE, signedOff, 'draft proposal').errors.join('\n'), /proposals, drafts, complaints, and press coverage are insufficient/);
    assert.match(admitMetadataChange(DRAFT_BEFORE, signedOff, 'press release').errors.join('\n'), /proposals, drafts, complaints, and press coverage are insufficient/);
});

test('aggregate exports and derived counts keep draft and demonstration labelling and never count a promoted draft as issued', () => {
    const containers = loadMarkdownDir(path.join(ROOT, 'data/examples/instruments'), { includeFile: true, parseContainer: true });
    const href = c => `/${c.id}/`;
    const options = { today: '2026-09-09', since: '2026-08-10', siteUrl: 'https://publedge.org', href };
    const summaries = containers.map(projection.containerSummary);
    assert.equal(projection.containerSummary(containers[0], { ...options, siteUrl: 'https://example.org' }).url, `https://example.org${href(containers[0])}`);
    const jia = summaries.find(item => item.id === 'us-ut-oaip-jia-2026-001');
    assert.deepEqual({ source: jia.source, status: jia.status, editorial_status: jia.editorial_status }, { source: 'publedge-original-draft', status: 'proposed', editorial_status: 'draft' });
    assert.equal(summaries.find(item => item.id === 'us-ut-oaip-rma-2025-002').source, 'demonstration-remap');
    const counts = projection.countByStatus(summaries);
    assert.equal(counts.enforcing, 9);
    assert.equal(counts.unresolved || 0, 0);
    assert.equal(summaries.find(item => item.id === 'us-ut-oaip-rma-2025-002').status, 'superseded');
    assert.equal(summaries.find(item => item.id === 'us-cfpb-ao-2022-001').status, 'withdrawn');
    assert.equal(counts.proposed, 1);
    for (const item of summaries) assert.ok(item.source && item.editorial_status, `${item.id} lost its source labelling`);

    // A promoted clone keeps its draft labelling on every aggregate surface even when status is tampered.
    const promoted = containers.map(c => structuredClone(c));
    const draft = promoted.find(c => c.id === 'us-ut-oaip-jia-2026-001');
    draft.status = 'enforcing';
    draft.effective = '2026-12-01';
    draft.modified = '2026-09-09';
    for (const item of [
        projection.containerSummary(draft),
        projection.recentlyChangedItems(promoted, options).find(item => item.record_id === draft.id)
    ]) {
        assert.equal(item.source, 'publedge-original-draft');
        assert.equal(item.editorial_status, 'draft');
    }
    // The promoted clone is not admissible, so the enforcing count stays fixed at admitted records.
    const validate = compileSchema('schema/instrument.schema.json');
    const frontmatterOf = c => Object.fromEntries(Object.entries(c).filter(([key]) => !key.startsWith('_') && !['provisions', 'timeline'].includes(key)));
    const admitted = promoted.filter(c => validate(frontmatterOf(c)));
    assert.equal(admitted.length, containers.length - 1);
    assert.equal(projection.countByStatus(admitted.map(projection.containerSummary)).enforcing, counts.enforcing);

    // Emitted docs agree with the projection.
    const emitted = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/api/v1/containers.json'), 'utf8'));
    assert.deepEqual(projection.countByStatus(emitted.items), counts);
    assert.deepEqual(emitted.items.find(item => item.id === jia.id), { ...JSON.parse(JSON.stringify(jia)), url: 'https://publedge.org/us/utah/oaip/jia/2026-001/' });
    for (const name of ['upcoming.json', 'recently_changed.json']) {
        const payload = JSON.parse(fs.readFileSync(path.join(ROOT, `docs/api/v1/${name}`), 'utf8'));
        for (const item of payload.items) assert.ok(item.source && item.editorial_status, `${name} ${item.record_id} lost its source labelling`);
    }
});

test('Obligation-First issuance determinations exclude original drafts even when they carry issuance fields', () => {
    const config = { url: 'https://publedge.org/' };
    const evidence = { kind: 'instrument', native_path: JIA_FILE, native_file_sha256: '1'.repeat(64), canonical_unit: null, canonical_sha256: '2'.repeat(64), admission_status: 'legacy-unreviewed', review_packet_sha256: null, retained_primary_sha256: null, unresolved_review_state: 'unknown', unresolved: null };
    const jia = { ...parseFrontmatter(fs.readFileSync(path.join(ROOT, JIA_FILE), 'utf8')).frontmatter, _evidence_input: evidence };
    const determinations = containers => obligationFirst.buildObligationFirstRecords(config, { containers, primaries: [], authorities: [], mappingIndex: [] }).determinations;
    assert.deepEqual(determinations([jia]), []);
    const promoted = { ...structuredClone(jia), status: 'enforcing', editorial_status: 'published', enacted: '2026-09-01', issuance_event: 'Signed by OAIP' };
    assert.deepEqual(determinations([promoted]), []);
    const instrument = obligationFirst.buildObligationFirstRecords(config, { containers: [promoted], primaries: [], authorities: [], mappingIndex: [] }).instruments[0];
    assert.equal(instrument.embodies_determination, undefined);
    assert.equal(instrument['pub:editorial_status'], 'published');
    const remap = { ...promoted, source: 'demonstration-remap', official_url: 'https://example.gov/signed-agreement' };
    assert.equal(determinations([remap]).length, 1);

    const emitted = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/api/v1/of/index.json'), 'utf8'));
    assert.equal(emitted.counts.determinations, 15);
    const ids = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/api/v1/of/determinations.json'), 'utf8')).determinations.map(record => record['pub:id']);
    assert.equal(ids.includes('us-ut-oaip-jia-2026-001-issuance'), false);
});

test('an obligation created only by a draft or proposed term keeps the draft state', () => {
    const config = { url: 'https://publedge.org/' };
    const evidence = path => ({ kind: 'instrument', native_path: path, native_file_sha256: '1'.repeat(64), canonical_unit: null, canonical_sha256: '2'.repeat(64), admission_status: 'legacy-unreviewed', review_packet_sha256: null, retained_primary_sha256: null, unresolved_review_state: 'unknown', unresolved: null });
    // The shared definition declares an operative lifecycle; only the creating term decides whether this concrete duty is issued.
    const primary = { id: 'example-duty', name: 'Example duty', group: 'requirement', lifecycle_status: 'operative', operative_status: 'operative', enforcement_status: 'enforced', _body: '## Summary\n\nExample.\n', _evidence_input: { ...evidence('data/examples/obligations/example-duty.md'), kind: 'obligation-definition' } };
    const project = container => {
        const mapping = { id: 'example-mapping', regulation: container.id, obligations: ['example-duty'], source_heading: 'Summary', _evidence_input: { ...evidence('data/examples/mapping/index.yml'), kind: 'mapping-entry' } };
        return obligationFirst.buildObligationFirstRecords(config, { containers: [container], primaries: [primary], authorities: [], mappingIndex: [mapping] }).obligations[0];
    };
    const base = { id: 'us-ut-oaip-jia-2099-001', type: 'jia', jurisdiction: 'us-ut', authority: 'utah-oaip', _evidence_input: evidence(JIA_FILE) };

    for (const status of ['draft', 'proposed']) {
        const duty = project({ ...base, status });
        assert.equal(duty.lifecycle_status, status, `${status} creator must keep the duty ${status}`);
        assert.notEqual(duty.operative_status, 'operative');
        assert.notEqual(duty.enforcement_status, 'enforced');
    }

    // Negative control: an issued creator leaves the definition's own state in place.
    const issued = project({ ...base, type: 'rma', status: 'enforcing' });
    assert.ok(!['draft', 'proposed'].includes(issued.lifecycle_status));
    assert.equal(issued.operative_status, 'operative');
    assert.equal(issued.enforcement_status, 'enforced');

    // The emitted JIA duty matches its draft term.
    const emitted = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/api/v1/of/records/utah-mental-health-chatbot-disclosure-2026q2-first-session-disclose-genai-on-first-session.json'), 'utf8'));
    assert.deepEqual([emitted.lifecycle_status, emitted.operative_status, emitted.enforcement_status], ['draft', 'future', 'unsignaled']);
});

test('a PubLedge original draft cites itself as source and its own section as locator', () => {
    const config = { url: 'https://publedge.org/' };
    const evidence = path => ({ kind: 'instrument', native_path: path, native_file_sha256: '1'.repeat(64), canonical_unit: null, canonical_sha256: '2'.repeat(64), admission_status: 'legacy-unreviewed', review_packet_sha256: null, retained_primary_sha256: null, unresolved_review_state: 'unknown', unresolved: null });
    const primary = { id: 'example-duty', name: 'Example duty', group: 'requirement', _body: '## Summary\n\nExample.\n', _evidence_input: { ...evidence('data/examples/obligations/example-duty.md'), kind: 'obligation-definition' } };
    const project = container => {
        const mapping = { id: 'example-mapping', regulation: container.id, obligations: ['example-duty'], source_heading: 'Example Section (§1-2-3)', _evidence_input: { ...evidence('data/examples/mapping/index.yml'), kind: 'mapping-entry' } };
        const records = obligationFirst.buildObligationFirstRecords(config, { containers: [container], primaries: [primary], authorities: [], mappingIndex: [mapping] });
        return { instrument: records.instruments[0], term: records.terms[0], duty: records.obligations[0] };
    };
    const base = { id: 'us-ut-oaip-jia-2099-001', type: 'jia', status: 'proposed', jurisdiction: 'us-ut', authority: 'utah-oaip', official_url: 'https://authority.example/ai/', _canonicalPath: 'us/utah/oaip/jia/2099-001/', parties: [{ name: 'Utah OAIP', role: 'interpreting_authority' }], _evidence_input: evidence(JIA_FILE) };

    const draft = project({ ...base, source: 'publedge-original-draft' });
    for (const record of [draft.instrument, draft.term, draft.duty]) assert.equal(record.source, 'https://publedge.org/us/utah/oaip/jia/2099-001/');
    for (const record of [draft.term, draft.duty]) assert.equal(record.source_locator, 'Example Section (§1-2-3)');

    // Negative control: an authority-published record keeps the authority's source.
    const remap = project({ ...base, source: 'demonstration-remap', status: 'enforcing' });
    for (const record of [remap.instrument, remap.term, remap.duty]) assert.equal(record.source, 'https://authority.example/ai/');

    const emitted = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/api/v1/of/records/utah-mental-health-chatbot-disclosure-2026q2-first-session.json'), 'utf8'));
    assert.equal(emitted.source, 'https://publedge.org/us/utah/oaip/jia/2026-001/');
    assert.equal(emitted.source_locator, 'First-Session Disclosure (§13-72a-203)');
    assert.deepEqual(emitted.anchors, ['https://everyailaw.com/term/utah-sb149-chatbot-disclosure.json'], 'the interpreted statute stays linked through the anchor');
});

const MID = AFTER.replace('| Verified | 2026-01-01 |', '| Verified | 2026-09-09 |');
const FINAL = MID.replace('Providers must comply, subject to the stated exception.', 'Providers in Section 8 must comply, subject to the stated exception.');

function unitReview(base, target, key, reason) {
    return {
        before_sha256: base.units[key] || null,
        after_sha256: target.units[key].sha256,
        candidate_content: target.units[key].content,
        reason,
        qualifications: { scope: 'Providers in Section 8', exceptions: 'The stated exception remains', time: 'January 1, 2027' },
        evidence: ['notice']
    };
}

// Human review renews Verified; an agent successor later edits only the body text.
function successionFixture() {
    const data = fixture();
    const legacyUnits = data.legacy.records[FILE].units;
    const legacySha = data.legacy.records[FILE].sha256;
    const mid = admission.markdownSnapshot(MID);
    const final = admission.markdownSnapshot(FINAL);
    const evidence = data.admissions.records[FILE].evidence;
    const prior = {
        record_sha256: mid.sha256,
        baseline_sha256: legacySha,
        whole_record: { before_sha256: legacySha, after_sha256: mid.sha256 },
        review: { actor_type: 'human', actor: 'test-human', reviewed_at: '2026-09-09T12:00:00Z', decision: 'source-consistency-reviewed', human_approved: true, scope: 'Scope correction and Verified renewal' },
        unresolved: ['Current applicability remains outside this fixture'],
        evidence: structuredClone(evidence),
        units: {
            'section:Duty/property:Scope': unitReview({ units: legacyUnits }, mid, 'section:Duty/property:Scope', 'Remove unsupported universal scope'),
            'section:Duty/property:Verified': unitReview({ units: legacyUnits }, mid, 'section:Duty/property:Verified', 'Human renewal')
        }
    };
    prior.review.packet_sha256 = admission.packetDigest(prior);
    const midUnits = admission.unitHashes(mid);
    const successor = {
        record_sha256: final.sha256,
        baseline_sha256: mid.sha256,
        whole_record: { before_sha256: mid.sha256, after_sha256: final.sha256 },
        supersedes: { packet_sha256: prior.review.packet_sha256, reason: 'Body text correction after the human review', receipt: prior },
        review: { actor_type: 'agent', actor: 'test-reviewer', reviewed_at: '2026-09-10T12:00:00Z', decision: 'source-consistency-reviewed', scope: 'Body text only' },
        unresolved: ['Current applicability remains outside this fixture'],
        evidence: structuredClone(evidence),
        units: { 'section:Duty/text': unitReview({ units: midUnits }, final, 'section:Duty/text', 'Carry the Section 8 boundary into the body') }
    };
    successor.review.packet_sha256 = admission.packetDigest(successor);
    data.current[FILE] = final;
    data.admissions.records[FILE] = successor;
    data.now = new Date('2026-09-10T13:00:00Z');
    return { data, prior, successor };
}
const reseal = receipt => { receipt.review.packet_sha256 = admission.packetDigest(receipt); };

test('an agent successor reviews only its own changes and keeps the human review of untouched units', () => {
    const { data, prior } = successionFixture();
    const result = admission.validateAdmission(data);
    assert.equal(result.status, 'passed', result.errors.join('\n'));
    assert.equal(result.changed_units_reviewed, 3, 'two superseded unit reviews plus one successor review');
    const effective = admission.effectiveUnitReviews(data.admissions.records[FILE]);
    assert.deepEqual(Object.keys(effective).sort(), ['section:Duty/property:Scope', 'section:Duty/property:Verified', 'section:Duty/text']);
    assert.equal(effective['section:Duty/property:Verified'].receipt, prior);
    assert.equal(effective['section:Duty/text'].receipt.review.actor_type, 'agent');
});

test('an agent successor still cannot renew Verified', () => {
    const { data, successor } = successionFixture();
    const renewed = admission.markdownSnapshot(FINAL.replace('| Verified | 2026-09-09 |', '| Verified | 2026-09-10 |'));
    const midUnits = admission.unitHashes(admission.markdownSnapshot(MID));
    successor.record_sha256 = renewed.sha256;
    successor.whole_record.after_sha256 = renewed.sha256;
    successor.units['section:Duty/text'] = unitReview({ units: midUnits }, renewed, 'section:Duty/text', 'Body');
    successor.units['section:Duty/property:Verified'] = unitReview({ units: midUnits }, renewed, 'section:Duty/property:Verified', 'Attempted renewal');
    reseal(successor);
    data.current[FILE] = renewed;
    assert.match(admission.validateAdmission(data).errors.join('\n'), /cannot renew Verified/);
});

test('a successor must embed the superseded receipt verbatim and carry its unresolved items', () => {
    const tampered = successionFixture();
    tampered.successor.supersedes.receipt.review.scope = 'Rewritten history';
    reseal(tampered.successor);
    assert.match(admission.validateAdmission(tampered.data).errors.join('\n'), /Superseded packet binding is stale|Review packet changed/);
    const dropped = successionFixture();
    dropped.successor.unresolved = [];
    reseal(dropped.successor);
    assert.match(admission.validateAdmission(dropped.data).errors.join('\n'), /carry forward every unresolved item/);
    const unbound = successionFixture();
    unbound.successor.baseline_sha256 = unbound.data.legacy.records[FILE].sha256;
    reseal(unbound.successor);
    assert.match(admission.validateAdmission(unbound.data).errors.join('\n'), /Wrong historical input binding/);
});

test('history comparison rejects a rewritten receipt and accepts a successor that embeds it', () => {
    const { prior, successor } = successionFixture();
    const rewritten = structuredClone(prior);
    rewritten.review.actor = 'someone-else';
    const failed = { status: 'passed', errors: [] };
    admissionCheck.retainPriorReceipts(failed, { records: { [FILE]: rewritten } }, { records: { [FILE]: prior } });
    assert.equal(failed.status, 'failed');
    assert.match(failed.errors.join('\n'), /rewritten instead of superseded/);
    const passed = { status: 'passed', errors: [] };
    admissionCheck.retainPriorReceipts(passed, { records: { [FILE]: successor } }, { records: { [FILE]: prior } });
    assert.equal(passed.status, 'passed', passed.errors.join('\n'));
});

test('the history comparison reads accepted receipts larger than one MiB', t => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'publedge-large-receipt-history-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    fs.cpSync(path.join(ROOT, 'data'), path.join(root, 'data'), { recursive: true });
    const filename = path.join(root, 'data/admission/receipts.json');
    const current = fs.readFileSync(filename);
    const history = JSON.parse(current);
    const removedPath = 'data/examples/instruments/history-only.md';
    history.records[removedPath] = { padding: 'x'.repeat(1024 * 1024) };
    fs.writeFileSync(filename, JSON.stringify(history));
    const git = (...args) => {
        const result = spawnSync('git', args, { cwd: root, encoding: 'utf8' });
        assert.equal(result.status, 0, result.stderr);
    };
    git('init', '--quiet');
    git('add', '--', 'data/admission/receipts.json');
    git('-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgsign=false',
        '-c', 'core.hooksPath=/dev/null', 'commit', '--quiet', '-m', 'Large historical receipt fixture');
    fs.writeFileSync(filename, current);
    const result = admissionCheck.run({ root, base: 'HEAD' });
    assert.deepEqual(result.errors, [`${removedPath}: previously reviewed record lost its receipt`]);
});

test('retirement rejects reactivation and unrelated legacy disappearance', () => {
    const plan = require('../data/admission/sources/publedge-catalog/retirements-2026-12-29.json');
    const legacy = require('../data/admission/legacy.json');
    assert.equal(Object.keys(plan.files).length, 9);
    for (const [file, sha256] of Object.entries(plan.files)) {
        assert.equal(legacy.records[file].sha256, sha256);
        const input = {current:{[file]:{sha256}}, legacy:{...legacy,records:{[file]:{sha256}}},
            admissions:{version:1,records:{}}};
        assert.match(admission.validateAdmission(input).errors.join(), /retired source reintroduced/);
        input.current = {};
        input.legacy.records[file].sha256 = '0'.repeat(64);
        assert.match(admission.validateAdmission(input).errors.join(), /legacy record removal/);
    }
});

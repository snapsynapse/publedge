#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { DOCS_DIR, loadProjectData, readJson, reportFailures } = require('./lib/eval-kit');
const { buildObligationFirstRecords } = require('./lib/obligation-first');

function fixtureEvidence(id) {
    return {
        kind: 'instrument',
        native_path: `tests/fixtures/${id}.json`,
        native_file_sha256: '1'.repeat(64),
        canonical_unit: null,
        canonical_sha256: '2'.repeat(64),
        admission_status: 'legacy-unreviewed',
        review_packet_sha256: null,
        retained_primary_sha256: null,
        unresolved_review_state: 'unknown',
        unresolved: null
    };
}

const failures = [];
const apiDir = path.join(DOCS_DIR, 'api', 'v1', 'of');
const recordsDir = path.join(apiDir, 'records');
const companionDirs = {
    authorities: 'authority',
    parties: 'party',
    instruments: 'instrument',
    terms: 'term',
    obligations: 'obligation',
    determinations: 'determination'
};

function localId(record) {
    return record && record['pub:id'];
}

function requireJson(file, label) {
    if (!fs.existsSync(file)) {
        failures.push(`missing ${label}: ${path.relative(DOCS_DIR, file)}`);
        return null;
    }
    return readJson(file);
}

function stableJson(value) {
    return JSON.stringify(value, null, 2);
}

const index = requireJson(path.join(apiDir, 'index.json'), 'Obligation-First index');
const recordsById = new Map();
const expectedFlatFiles = new Set();
const recordsByKind = {};

if (index) {
    for (const [kind, fileName] of Object.entries(index.files || {})) {
        const aggregate = requireJson(path.join(apiDir, fileName), `${kind} aggregate`);
        const records = aggregate ? aggregate[kind] || [] : [];
        recordsByKind[kind] = records;
        if (index.counts?.[kind] !== records.length) {
            failures.push(`${kind} count is ${index.counts?.[kind]}, expected ${records.length}`);
        }

        for (const record of records) {
            if (!localId(record)) {
                failures.push(`${kind} aggregate record missing local id for ${record['@id'] || '(missing @id)'}`);
                continue;
            }
            if (recordsById.has(record['@id'])) {
                failures.push(`duplicate @id in aggregate records: ${record['@id']}`);
            }
            recordsById.set(record['@id'], record);
            expectedFlatFiles.add(`${localId(record)}.json`);

            const flatFile = path.join(recordsDir, `${localId(record)}.json`);
            const flatRecord = requireJson(flatFile, `flat record for ${localId(record)}`);
            if (flatRecord && stableJson(flatRecord) !== stableJson(record)) {
                failures.push(`flat record differs from aggregate record: ${path.relative(DOCS_DIR, flatFile)}`);
            }

            const companionDir = kind === 'tombstones' ? new URL(record['@id']).pathname.split('/')[1] : companionDirs[kind];
            if (companionDir) {
                const companionFile = path.join(DOCS_DIR, companionDir, `${localId(record)}.json`);
                const companionRecord = requireJson(companionFile, `companion record for ${localId(record)}`);
                if (companionRecord && stableJson(companionRecord) !== stableJson(record)) {
                    failures.push(`companion record differs from aggregate record: ${path.relative(DOCS_DIR, companionFile)}`);
                }
            }
        }
    }
}

if (fs.existsSync(recordsDir)) {
    for (const fileName of fs.readdirSync(recordsDir).filter(name => name.endsWith('.json'))) {
        if (!expectedFlatFiles.has(fileName)) {
            failures.push(`stale or unindexed flat record: ${path.relative(DOCS_DIR, path.join(recordsDir, fileName))}`);
        }
    }
}

for (const term of recordsByKind.terms || []) {
    for (const obligationId of term.creates || []) {
        const obligation = recordsById.get(obligationId);
        if (!obligation) {
            failures.push(`${localId(term)} creates missing obligation ${obligationId}`);
            continue;
        }
        if (!(obligation.created_by || []).includes(term['@id'])) {
            failures.push(`${localId(term)} creates ${localId(obligation)}, but created_by does not point back`);
        }
        if (!obligation['pub:primary_id']) {
            failures.push(`${localId(obligation)} missing pub:primary_id`);
        }
        if (!localId(obligation).startsWith(`${localId(term)}-`)) {
            failures.push(`${localId(obligation)} is not concrete to creating term ${localId(term)}`);
        }
    }
}

for (const obligation of recordsByKind.obligations || []) {
    if (!obligation['pub:lifecycle_status']) {
        failures.push(`${localId(obligation)} missing pub:lifecycle_status`);
    }
}

for (const instrument of recordsByKind.instruments || []) {
    if (!instrument['pub:editorial_status']) {
        failures.push(`${localId(instrument)} missing pub:editorial_status`);
    }
}

// Stable identifiers survive the editorial correction of their historical labels.
for (const id of ['high-risk-ai-impact-assessment', 'high-risk-ai-consumer-notice-correction-and-appeal', 'high-risk-ai-reasonable-care-against-algorithmic-discrimination']) {
    const record = recordsById.get(`https://publedge.org/obligation/sb24-205-never-operative-obligations-${id}.json`);
    if (!record || record['pub:lifecycle_status'] !== 'superseded' || record.enforcement_status !== 'unknown' || !record.content?.includes('operative history remains unresolved')) {
        failures.push(`${id}: projected lifecycle/history qualification missing`);
    }
}
const delayAct = recordsById.get('https://publedge.org/instrument/us-co-legislature-statute-2025-sb25b-004.json');
if (delayAct?.enacted !== '2025-08-28' || delayAct?.effective !== '2025-11-25') {
    failures.push('SB25B-004: signature must not replace the evidenced act commencement date');
}

if (delayAct?.enforcement_status !== 'unknown' || !delayAct.notes?.includes('only to the effective-date amendment')) {
    failures.push('SB25B-004: delay cannot imply enforcement of the underlying duties');
}
const cure = recordsById.get('https://publedge.org/obligation/sb26-189-admt-act-obligations-admt-60-day-cure-period.json');
if (cure?.['@type'] !== 'of:Permission' || !cure.source_locator?.includes('6-1-1706(3)') ||
    !/January 1, 2027.*deems cure possible.*Attorney General may bring an action.*sixty days after receipt.*knowing or repeated.*can demonstrate.*court may consider.*January 1, 2030.*no new private right/.test(cure.content)) {
    failures.push('SB26-189: preserve the authorized actor, conditions, timing and exception');
}

const jiaTerm = recordsById.get('https://publedge.org/term/utah-mental-health-chatbot-disclosure-2026q2-first-session.json');
if (!jiaTerm) {
    failures.push('missing Utah mental-health chatbot JIA term');
} else if (!jiaTerm.anchors?.includes('https://everyailaw.com/term/utah-sb149-chatbot-disclosure.json')) {
    failures.push('Utah mental-health chatbot JIA term missing EveryAILaw term anchor');
} else if (!Array.isArray(jiaTerm['@type']) || !jiaTerm['@type'].includes('of:Term') || !jiaTerm['@type'].includes('gist:ContractTerm')) {
    failures.push('Utah mental-health chatbot JIA term must assert both of:Term and gist:ContractTerm');
}

for (const term of recordsByKind.terms || []) {
    const parent = recordsById.get(term.parent_instrument);
    const types = Array.isArray(term['@type']) ? term['@type'] : [term['@type']];
    if (['jia', 'rma'].includes(parent?.kind) && !types.includes('gist:ContractTerm')) {
        failures.push(`${localId(term)} is contractual but lacks gist:ContractTerm`);
    }
    if (!['jia', 'rma'].includes(parent?.kind) && types.includes('gist:ContractTerm')) {
        failures.push(`${localId(term)} is not contractual but asserts gist:ContractTerm`);
    }
}

const jiaObligation = recordsById.get('https://publedge.org/obligation/utah-mental-health-chatbot-disclosure-2026q2-first-session-disclose-genai-on-first-session.json');
if (!jiaObligation) {
    failures.push('missing Utah mental-health chatbot concrete disclosure obligation');
} else if (!jiaObligation.anchors?.includes('https://everyailaw.com/obligation-category/transparency.json')) {
    failures.push('Utah mental-health chatbot disclosure obligation missing EveryAILaw transparency category anchor');
}

const { containers } = loadProjectData();
const issuanceContainers = containers.filter(container =>
    container.enacted &&
    container.official_url &&
    container.issuance_event &&
    !['proposed', 'draft'].includes(container.status)
);
const expectedDeterminationIds = new Set(
    issuanceContainers.map(container => `https://publedge.org/determination/${container.id}-issuance.json`)
);

if ((recordsByKind.determinations || []).length !== issuanceContainers.length) {
    failures.push(`expected ${issuanceContainers.length} evidenced issuance determinations, found ${(recordsByKind.determinations || []).length}`);
}

for (const container of issuanceContainers) {
    const determinationId = `https://publedge.org/determination/${container.id}-issuance.json`;
    const instrumentId = `https://publedge.org/instrument/${container.id}.json`;
    const determination = recordsById.get(determinationId);
    const instrument = recordsById.get(instrumentId);
    if (!determination) {
        failures.push(`missing evidenced issuance determination for ${container.id}`);
        continue;
    }
    if (determination.disposition !== 'issued') {
        failures.push(`${localId(determination)} disposition must be issued`);
    }
    if ((determination.decides || []).length !== 0) {
        failures.push(`${localId(determination)} administrative issuance must not decide allegations`);
    }
    if (!determination.resulting_instrument?.includes(instrumentId)) {
        failures.push(`${localId(determination)} resulting_instrument does not identify ${container.id}`);
    }
    if (determination.issued_date !== container.enacted) {
        failures.push(`${localId(determination)} issued_date does not match enacted evidence`);
    }
    if (determination.source !== container.official_url) {
        failures.push(`${localId(determination)} source does not match official issuance evidence`);
    }
    if (!instrument || stableJson(determination.jurisdiction) !== stableJson(instrument.jurisdiction)) {
        failures.push(`${localId(determination)} jurisdiction does not match its resulting instrument`);
    }
}

for (const determination of recordsByKind.determinations || []) {
    if (!expectedDeterminationIds.has(determination['@id'])) {
        failures.push(`${localId(determination)} has no evidenced, non-draft issuance source`);
    }
}

const proposedJiaDetermination = recordsById.get('https://publedge.org/determination/us-ut-oaip-jia-2026-001-issuance.json');
if (proposedJiaDetermination) {
    failures.push('proposed Utah mental-health chatbot JIA must not publish an issuance determination');
}

// Synthetic records check the binding independently of approved corpus baselines.
// These statuses exercise serialization only and make no legal-history assertion.
const fixtureInstruments = buildObligationFirstRecords({ url: 'https://publedge.org/' }, {
    containers: [
        {
            id: 'fixture-successor', type: 'statute', status: 'enacted',
            supersedes: 'fixture-predecessor',
            describesSameEntityAs: ['https://example.com/instrument/successor.json'],
            of_notes: 'Explicit source qualification.',
            _evidence_input: fixtureEvidence('fixture-successor')
        },
        {
            id: 'fixture-predecessor', type: 'statute', status: 'superseded',
            lifecycle_status: 'repealed', operative_status: 'unknown',
            _evidence_input: fixtureEvidence('fixture-predecessor')
        },
        { id: 'fixture-default', type: 'statute', status: 'enforcing', _evidence_input: fixtureEvidence('fixture-default') }
    ],
    authorities: [], primaries: [], mappingIndex: []
}).instruments;
const [successorFixture, predecessorFixture, defaultFixture] = fixtureInstruments;
if (stableJson(successorFixture.supersedes) !== stableJson(['https://publedge.org/instrument/fixture-predecessor.json'])) {
    failures.push('source supersedes must identify the predecessor with its canonical Instrument URI');
}
if (stableJson(successorFixture.describesSameEntityAs) !== stableJson(['https://example.com/instrument/successor.json']) ||
    Object.hasOwn(successorFixture, 'sameAs')) {
    failures.push('source correspondence must survive as describesSameEntityAs without becoming sameAs');
}
if (successorFixture.notes !== 'Explicit source qualification.') {
    failures.push('source OF notes must survive projection');
}
if (predecessorFixture.lifecycle_status !== 'repealed' || predecessorFixture.operative_status !== 'unknown' ||
    predecessorFixture['pub:status'] !== 'superseded') {
    failures.push('explicit OF lifecycle and operative statuses must preserve the independent native status');
}
if (defaultFixture.lifecycle_status !== 'in-force' || defaultFixture.operative_status !== 'operative' ||
    defaultFixture['pub:status'] !== 'enforcing') {
    failures.push('instruments without OF status overrides must retain existing native-status mapping');
}
if (['supersedes', 'describesSameEntityAs', 'notes'].some(field => Object.hasOwn(defaultFixture, field))) {
    failures.push('instruments without explicit source relations or notes must not acquire them');
}

// Positive and negative controls for definitions reused across different instruments.
function checkPosition(id, required, forbidden) {
    const row = recordsById.get('https://publedge.org/obligation/' + id + '.json');
    if (!row || !row.source_locator || required.some(pattern => !pattern.test(row.content)) ||
        forbidden.some(pattern => pattern.test(row.content))) failures.push(id + ': wrong instrument scope');
}
checkPosition('sb149-learning-lab-and-ai-defense-learning-lab-agreement-participation',
    [/24 months/, /one 12-month extension/, /relevant agencies/, /demonstrate eligibility/, /Office may grant/], [/36 months/, /joint interpretation/i]);
checkPosition('hb320-joint-interpretation-agreements-learning-lab-agreement-participation',
    [/joint interpretation/i, /two extensions/], [/one 12-month extension/]);
checkPosition('hb452-mental-health-chatbot-stack-disclose-genai-on-first-session',
    [/before access/, /seven days/, /asks or prompts/, /conspicuously/], [/30 minutes/, /consumer transaction/]);
checkPosition('utah-mental-health-chatbot-disclosure-2026q2-first-session-disclose-genai-on-first-session',
    [/Proposed interpretation/, /30 minutes/, /not a statutory requirement/], [/regulated occupation/]);
for (const topic of ['disclose-genai-on-request', 'disclose-genai-high-risk-proactive']) {
    checkPosition('sb226-disclosure-and-ai-defense-' + topic, [/Chapter 75/, /Chapter 77/, /October 15/], [/30 minutes/]);
}
for (const name of ['ElizaChat', 'Dentacor', 'Doctronic', 'Legion']) {
    const prefix = name.toLowerCase() + '-rma-obligations-';
    const others = ['ElizaChat', 'Dentacor', 'Doctronic', 'Legion'].filter(v => v !== name).map(v => new RegExp(v));
    checkPosition(prefix + 'rma-monthly-report-to-oaip', [new RegExp(name), /monthly/], others);
    checkPosition(prefix + 'rma-data-security-63a-19-102',
        name === 'Legion' ? [/Proposal/, /does not expressly incorporate/] : [/§63A-19-102/], others);
    checkPosition(prefix + 'rma-no-advertising-reference',
        name === 'Legion' ? [/endorsement/, /prior written/] : [/without written/], others);
    if (name === 'Legion' || name === 'Doctronic') {
        checkPosition(prefix + 'telehealth-compliance-per-proposal',
            name === 'Legion' ? [/§4/, /portable records/] : [/Part 2B/, /Part 3B/], others);
    }
}
checkPosition('legion-rma-obligations-rma-monthly-report-to-oaip', [/6\.H\.2\(b\) separately/, /without assigning them a monthly deadline/], []);
checkPosition('legion-rma-obligations-ai-authorized-rx-renewal', [/ten automated refills/, /whichever comes first/], []);

// The historical classification is a continuity constraint only.
for (const [id, type, locator, required, forbidden] of [
    ['sb149-learning-lab-and-ai-defense-ai-defense-elimination', 'Restriction', 'Enrolled SB 149 §13-2-12(2)', [/no defense/, /Consumer Protection/], [/criminal/i]],
    ['sb226-disclosure-and-ai-defense-ai-defense-elimination', 'Restriction', 'Enrolled SB 226 §13-75-102', [/no defense/, /Consumer Protection/], [/criminal/i]],
    ['hb452-mental-health-chatbot-stack-chatbot-safety-policy-filing', 'Requirement', '§58-60-118(2)–(7)', [/affirmative defense/, /administrative or civil/, /neither bars enforcement/, /fee is discretionary/], [/Consumer Protection/]],
    ['dentacor-rma-obligations-dentacor-58-69-5-enforcement-forborne', 'Permission', 'Schedule A §15.D', [/forgo enforcement/, /authorized conduct/, /does not itself authorize/], []],
    ['doctronic-rma-obligations-named-prescriber-enforcement-forborne', 'Permission', 'Schedule A §15.D', [/employed or contracted/, /without direct interaction/, /solely/], [/affiliated professional entity/]],
    ['legion-rma-obligations-named-prescriber-enforcement-forborne', 'Permission', 'Schedule A §16.D', [/affiliated professional entity/, /employed or contracted/, /complies with/, /without direct interaction/], []]
]) {
    checkPosition(id, required, forbidden);
    const row = recordsById.get('https://publedge.org/obligation/' + id + '.json');
    if (row?.['@type'] !== 'of:' + type || row['pub:group'] !== type.toLowerCase() || row.source_locator !== locator)
        failures.push(id + ': historical operator or instrument locator changed');
}

reportFailures('eval-obligation-first-binding', failures);

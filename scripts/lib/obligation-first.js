'use strict';

const fs = require('fs');
const path = require('path');

const OF_CONTEXT = 'https://obligationfirst.org/v1/context.jsonld';

function siteBase(config) {
    return String(config.url || 'https://publedge.org/').replace(/\/$/, '');
}

function recordContext(config) {
    const vocab = `${siteBase(config)}/vocab/`;
    return [OF_CONTEXT, {
        pub: vocab,
        admission_status: 'pub:admissionStatus',
        projection_basis: 'pub:projectionBasis',
        source_review_conflicts: 'pub:sourceReviewConflicts',
        'pub:evidence_inputs': {
            '@id': vocab + 'evidence_inputs',
            '@context': {
                // An individual input can have a different status from the projection.
                admission_status: 'pub:inputAdmissionStatus',
                canonical_sha256: 'pub:canonicalSha256',
                canonical_unit: 'pub:canonicalUnit',
                native_file_sha256: 'pub:nativeFileSha256',
                native_path: 'pub:nativePath',
                retained_primary_sha256: 'pub:retainedPrimarySha256',
                review_packet_sha256: 'pub:reviewPacketSha256',
                unresolved: 'pub:unresolved',
                unresolved_review_state: 'pub:unresolvedReviewState'
            }
        }
    }];
}

function ofUri(config, kind, id) { return `${siteBase(config)}/${kind}/${id}.json`; }
function authorityUri(config, id) { return ofUri(config, 'authority', id); }
function instrumentUri(config, id) { return ofUri(config, 'instrument', id); }
function termUri(config, id) { return ofUri(config, 'term', id); }
function obligationUri(config, id) { return ofUri(config, 'obligation', id); }
function determinationUri(config, id) { return ofUri(config, 'determination', id); }
function partyUri(config, id) { return ofUri(config, 'party', id); }

function concreteObligationId(termId, obligationId) { return `${termId}-${obligationId}`; }
function localId(record) { return record['pub:id']; }

function compact(value) {
    return Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined && item !== null));
}

function validEvidenceInput(input) {
    const digest = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
    const kinds = new Set(['authority', 'instrument', 'mapping-entry', 'obligation-definition']);
    const required = ['kind', 'native_path', 'native_file_sha256', 'canonical_unit', 'canonical_sha256', 'admission_status', 'review_packet_sha256', 'retained_primary_sha256', 'unresolved_review_state', 'unresolved'];
    if (!input || required.some(field => !Object.hasOwn(input, field))) return false;
    if (!input || !kinds.has(input.kind) || typeof input.native_path !== 'string' || !input.native_path.trim() || !digest(input.native_file_sha256) || !digest(input.canonical_sha256)) return false;
    if (!(input.canonical_unit === null || (typeof input.canonical_unit === 'string' && input.canonical_unit.length))) return false;
    if (input.admission_status === 'legacy-unreviewed') {
        return input.review_packet_sha256 === null && input.retained_primary_sha256 === null && input.unresolved_review_state === 'unknown' && input.unresolved === null;
    }
    if (input.admission_status !== 'reviewed-changes' || !digest(input.review_packet_sha256)) return false;
    if (!(input.retained_primary_sha256 === null || (Array.isArray(input.retained_primary_sha256) && input.retained_primary_sha256.length && input.retained_primary_sha256.every(digest)))) return false;
    if (!Array.isArray(input.unresolved) || input.unresolved.some(item => typeof item !== 'string' || !item.trim())) return false;
    return input.unresolved.length ? input.unresolved_review_state === 'declared' : input.unresolved_review_state === 'none-declared';
}

function withEvidenceBoundary(record, inputs) {
    if (!Array.isArray(inputs) || !inputs.length || inputs.some(input => !validEvidenceInput(input))) {
        throw new Error(`Missing exact native evidence input for ${record['@id'] || record['pub:id'] || 'record'}`);
    }
    const hasLegacy = inputs.some(input => input.admission_status === 'legacy-unreviewed');
    const unresolved = [...new Set(inputs.flatMap(input => input.unresolved || []))];
    const hasDeclaredUnresolved = inputs.some(input => input.unresolved_review_state === 'declared');
    const hasUnknown = inputs.some(input => input.unresolved_review_state === 'unknown');
    return {
        ...record,
        evidence_type: hasLegacy ? 'legacy-unreviewed-source-reference' : 'reviewed-source-reference',
        projection_basis: 'native-record-projection',
        admission_status: hasLegacy ? 'legacy-unreviewed' : 'source-consistency-reviewed-changes',
        source_review_conflicts: null,
        'pub:source_review_unresolved': unresolved.length ? unresolved : null,
        'pub:source_review_state': hasUnknown && hasDeclaredUnresolved ? 'known-and-unknown' : hasDeclaredUnresolved ? 'declared' : hasUnknown ? 'unknown' : 'none-declared',
        'pub:evidence_inputs': inputs
    };
}

function slugify(value) {
    return String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function normalizeStatus(status) {
    const map = {
        proposed: 'proposed',
        draft: 'draft',
        enacted: 'enacted',
        published: 'enacted',
        enforcing: 'in-force',
        'phased-enforcement': 'in-force',
        expired: 'sunset',
        terminated: 'sunset',
        superseded: 'superseded',
        withdrawn: 'withdrawn',
        'never-operative': 'inactive',
        // Retained sources cannot support any lifecycle value; see status_unresolved.
        unresolved: 'unknown'
    };
    return map[status] || 'unknown';
}

function normativeForce(record) {
    if (['jia', 'rma'].includes(record.type)) return 'contractual';
    if (record.type === 'statute') return 'binding';
    if (['advisory-opinion', 'interpretive-letter', 'no-action-letter'].includes(record.type)) return 'nonbinding';
    return 'unknown';
}

function operativeStatus(status, force) {
    if (status === 'unresolved') return 'unknown';
    if (status === 'proposed' || status === 'draft') return 'future';
    if (status === 'expired' || status === 'terminated' || status === 'superseded' || status === 'never-operative') return 'inactive';
    if (status === 'enforcing') return 'operative';
    if (force === 'nonbinding') return 'not-applicable';
    return 'unknown';
}

function enforcementStatus(record, force = normativeForce(record)) {
    if (record.status === 'unresolved') return 'unknown';
    if (record.status === 'proposed' || record.status === 'draft') return 'unsignaled';
    if (['expired', 'terminated', 'withdrawn', 'superseded'].includes(record.status)) return 'not-enforceable';
    if (force === 'nonbinding') return 'not-enforceable';
    if (record.status === 'enforcing') return 'enforceable';
    return 'unknown';
}

function obligationType(group) {
    const map = {
        requirement: 'of:Requirement',
        restriction: 'of:Restriction',
        permission: 'of:Permission'
    };
    return map[String(group || '').toLowerCase()] || 'of:Obligation';
}

function firstSection(body, heading) {
    const escaped = heading.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const match = String(body || '').match(new RegExp(`## ${escaped}\\n\\n([\\s\\S]*?)(?=\\n## |$)`));
    return match ? match[1].trim().replace(/\s+/g, ' ') : '';
}

function provisionSummary(provision) {
    const requirements = (provision.requirements || [])
        .map(row => [row.requirement, row.details].filter(Boolean).join(': '))
        .filter(Boolean);
    return requirements.length ? requirements.join(' ') : provision.name || provision.source_heading || provision.id;
}

function sourceOwnedAnchors(mapping) {
    const hasTermAnchors = Object.hasOwn(mapping, 'term_anchors');
    const hasObligationAnchors = Object.hasOwn(mapping, 'obligation_anchors');
    if ((hasTermAnchors && !Array.isArray(mapping.term_anchors)) || (hasObligationAnchors && !Array.isArray(mapping.obligation_anchors))) {
        throw new Error(`Mapping ${mapping.id} anchors must be lists`);
    }
    const termAnchors = hasTermAnchors ? mapping.term_anchors : [];
    const obligationAnchors = hasObligationAnchors ? mapping.obligation_anchors : [];
    const all = [...termAnchors, ...obligationAnchors];
    if (!all.length) return { termAnchors: [], obligationAnchors: [] };
    if (mapping.anchor_relation !== 'related-not-equivalent') throw new Error(`Mapping ${mapping.id} anchor relation must preserve relatedness without equivalence`);
    let sourceUrl;
    try { sourceUrl = new URL(mapping.anchor_source_url); } catch { throw new Error(`Mapping ${mapping.id} anchor source must be an absolute URL`); }
    if (sourceUrl.protocol !== 'https:' || sourceUrl.username || sourceUrl.password || sourceUrl.hostname.startsWith('www.') || !String(mapping.anchor_source_locator || '').trim() || !String(mapping.anchor_qualification || '').trim()) {
        throw new Error(`Mapping ${mapping.id} anchors require a qualified source URL, locator, and qualification; source admission owns primary-source eligibility`);
    }
    for (const [kind, targets] of [['term', termAnchors], ['obligation', obligationAnchors]]) for (const target of targets) {
        let url;
        try { url = new URL(target); } catch { throw new Error(`Mapping ${mapping.id} anchor is not an absolute URL`); }
        const typedPath = kind === 'term' ? /^\/term\/[a-z0-9-]+\.json$/ : /^\/(?:obligation|obligation-category)\/[a-z0-9-]+\.json$/;
        if (url.origin !== 'https://everyailaw.com' || url.username || url.password || url.search || url.hash || !typedPath.test(url.pathname)) {
            throw new Error(`Mapping ${mapping.id} ${kind} anchor target is not an exact typed EveryAILaw JSON record`);
        }
    }
    return { termAnchors: [...new Set(termAnchors)], obligationAnchors: [...new Set(obligationAnchors)] };
}

function buildLookups(data) {
    const containersById = new Map(data.containers.map(item => [item.id, item]));
    const primariesById = new Map(data.primaries.map(item => [item.id, item]));
    const authoritiesById = new Map(data.authorities.map(item => [item.id, item]));
    const provisionDetails = new Map();
    for (const container of data.containers) {
        for (const provision of container.provisions || []) {
            const mapping = data.mappingIndex.find(item => item.regulation === container.id && item.source_heading === provision.name);
            if (mapping) provisionDetails.set(mapping.id, { container, provision });
        }
    }
    return { containersById, primariesById, authoritiesById, provisionDetails };
}

function typedJurisdiction(ref) {
    return ref ? { '@type': 'of:Jurisdiction', territorial_scope: [ref] } : undefined;
}

function instrumentCitation(container) {
    const cites = container.publication_citations;
    if (!Array.isArray(cites) || cites.length === 0) return undefined;
    const first = cites[0];
    if (first && typeof first === 'object') return first.cite || first.url;
    return typeof first === 'string' ? first : undefined;
}

function provenance(config, source, locator, verified, citation) {
    return compact({
        source,
        source_locator: locator,
        source_citation: citation,
        evidence_type: source ? 'published-source' : 'editorial-record',
        verified,
        asserted_by_adopter: `${siteBase(config)}/`
    });
}

// A PubLedge original draft is published by PubLedge, not by the authority it
// names. Its text's provenance is the draft record itself; the statute it
// interprets stays linked through source-owned anchors, and the locator names
// the draft's own section rather than a statutory section.
function isOriginalDraft(container) {
    return container?.source === 'publedge-original-draft';
}

function recordSource(config, container) {
    if (!isOriginalDraft(container)) return container?.official_url;
    return container._canonicalPath ? `${siteBase(config)}/${container._canonicalPath}` : undefined;
}

function recordLocator(container, provision, mapping) {
    return isOriginalDraft(container) ? mapping.source_heading : provision.sections || mapping.source_heading;
}

function partyId(container, party, index) {
    return `${container.id}-${slugify(party.name || party.role || `party-${index + 1}`)}`;
}

function partyKind(name) {
    return /\b(office|legislature|division|department|commission|authority|board|llc|llp|inc\.?|corp\.?|company|association|health|oaip|dopl|publedge)\b/i.test(name || '')
        ? 'organization'
        : 'unknown';
}

function buildPartyRecords(config, data) {
    const byId = new Map();
    for (const container of data.containers) {
        for (const [index, party] of (container.parties || []).entries()) {
            const id = partyId(container, party, index);
            const kind = partyKind(party.name);
            byId.set(id, withEvidenceBoundary(compact({
                '@context': recordContext(config),
                '@type': 'of:Party',
                '@id': partyUri(config, id),
                'pub:id': id,
                name: party.name,
                party_kind: kind,
                entity: kind === 'organization' ? { '@type': 'gist:Organization', name: party.name } : undefined,
                roles: party.role ? [party.role] : undefined,
                ...provenance(config, recordSource(config, container), undefined, container.last_verified, instrumentCitation(container))
            }), [container._evidence_input]));
        }
    }
    return [...byId.values()];
}

function containerPartyUris(config, container) {
    return (container.parties || []).map((party, index) => partyUri(config, partyId(container, party, index)));
}

function containerActorRoles(config, container) {
    return (container.parties || [])
        .map((party, index) => party.role ? { party: partyUri(config, partyId(container, party, index)), role: party.role } : undefined)
        .filter(Boolean);
}

function termTypes(container) {
    return ['jia', 'rma'].includes(container?.type)
        ? ['of:Term', 'gist:ContractTerm']
        : 'of:Term';
}

function buildAuthorityRecords(config, data) {
    return data.authorities.map(authority => withEvidenceBoundary(compact({
        '@context': recordContext(config),
        '@type': 'of:Authority',
        '@id': authorityUri(config, authority.id),
        'pub:id': authority.id,
        organization: {
            '@type': 'gist:GovernmentOrganization',
            name: authority.name || authority.id
        },
        jurisdiction: typedJurisdiction(authority.jurisdiction),
        territorial_scope: authority.jurisdiction ? [authority.jurisdiction] : undefined,
        sameAs: authority.wikidata_qid ? [`https://wikidata.org/wiki/${authority.wikidata_qid}`] : undefined,
        ...provenance(config, authority.website, undefined, authority.last_verified)
    }), [authority._evidence_input]));
}

function buildInstrumentRecords(config, data, determinations) {
    const termsByInstrument = new Map();
    for (const mapping of data.mappingIndex) {
        if (!termsByInstrument.has(mapping.regulation)) termsByInstrument.set(mapping.regulation, []);
        termsByInstrument.get(mapping.regulation).push(termUri(config, mapping.id));
    }
    const determinationByInstrument = new Map(determinations.map(record => [record.resulting_instrument[0], record['@id']]));
    return data.containers.map(container => {
        const force = normativeForce(container);
        const instrumentId = instrumentUri(config, container.id);
        // Commencement of a delay amendment supplies no assertion that the
        // underlying duties were enforceable on that date or at the cutoff.
        const delay = container.id === 'us-co-legislature-statute-2025-sb25b-004';
        return withEvidenceBoundary(compact({
            '@context': recordContext(config),
            '@type': 'of:Instrument',
            '@id': instrumentId,
            'pub:id': container.id,
            title: container.title || container.name || container.id,
            short_title: container.title || container.name || container.id,
            supersedes: container.supersedes ? [].concat(container.supersedes).map(id => instrumentUri(config, id)) : undefined,
            describesSameEntityAs: container.describesSameEntityAs || undefined,
            notes: delay ? 'Operative refers only to the effective-date amendment. Its commencement does not establish enforcement of the affected duties.' : container.of_notes || undefined,
            issuedBy: container.issued_by ? [authorityUri(config, container.authority)] : undefined,
            parties: containerPartyUris(config, container).length ? containerPartyUris(config, container) : undefined,
            actor_roles: containerActorRoles(config, container).length ? containerActorRoles(config, container) : undefined,
            kind: container.type || 'instrument',
            normative_force: force,
            enacted: container.enacted || undefined,
            effective: container.effective || undefined,
            lifecycle_status: container.lifecycle_status || normalizeStatus(container.status),
            operative_status: container.operative_status || operativeStatus(container.status, force),
            enforcement_status: delay ? 'unknown' : container.enforcement_status || enforcementStatus(container, force),
            hasTerm: termsByInstrument.get(container.id) || [],
            resulting_instrument: undefined,
            embodies_determination: determinationByInstrument.has(instrumentId) ? [determinationByInstrument.get(instrumentId)] : undefined,
            jurisdiction: typedJurisdiction(container.jurisdiction),
            territorial_scope: container.jurisdiction ? [container.jurisdiction] : undefined,
            citation: instrumentCitation(container),
            ...provenance(config, recordSource(config, container), undefined, container.last_verified, instrumentCitation(container)),
            'pub:status': container.status,
            'pub:editorial_status': container.editorial_status,
            'pub:canonical_url': container._canonicalPath ? `${siteBase(config)}/${container._canonicalPath}` : undefined
        }), [container._evidence_input]);
    });
}

function buildTermRecords(config, data) {
    const { provisionDetails, containersById } = buildLookups(data);
    return data.mappingIndex.map(mapping => {
        const detail = provisionDetails.get(mapping.id);
        const provision = detail ? detail.provision : mapping;
        const container = containersById.get(mapping.regulation);
        const anchors = sourceOwnedAnchors(mapping).termAnchors;
        const exactTerms = container?.terms || [];
        const force = container ? normativeForce(container) : 'unknown';
        const sourceStatus = provision.status || container?.status;
        return withEvidenceBoundary(compact({
            '@context': recordContext(config),
            '@type': termTypes(container),
            '@id': termUri(config, mapping.id),
            'pub:id': mapping.id,
            text: exactTerms.length === 1 ? exactTerms[0].text : undefined,
            summary: exactTerms.length === 1 ? undefined : provisionSummary({ ...provision, ...mapping }),
            section: provision.sections || mapping.source_heading,
            parent_instrument: instrumentUri(config, mapping.regulation),
            creates: (mapping.obligations || []).map(id => obligationUri(config, concreteObligationId(mapping.id, id))),
            anchors: anchors.length ? anchors : undefined,
            lifecycle_status: normalizeStatus(sourceStatus),
            operative_status: container?.operative_status || operativeStatus(sourceStatus, force),
            enforcement_status: container?.enforcement_status || enforcementStatus({ status: sourceStatus, type: container?.type }, force),
            effective: /^\d{4}-\d{2}-\d{2}$/.test(provision.effective || '') ? provision.effective : undefined,
            jurisdiction: typedJurisdiction(container?.jurisdiction),
            ...provenance(config, recordSource(config, container), recordLocator(container, provision, mapping), provision.verified || container?.last_verified, instrumentCitation(container || {})),
            'pub:source_heading': mapping.source_heading,
            'pub:source_file': mapping.source_file
        }), [container._evidence_input, mapping._evidence_input]);
    });
}

// Shared definitions compare instruments. A concrete claim must retain the
// version, actor and limits of the instrument linked by its creating Term.
function scopedPosition(mapping, primary, container, provision) {
    const id = primary.id;
    const summary = firstSection(primary._body, 'Summary');
    const position = (content, locator, title = primary.name) =>
        ({ content, locator, title });
    const fallback = position(summary, recordLocator(container, provision, mapping), primary.name || id);
    const qualification = mapping.obligation_qualification;
    if (isOriginalDraft(container) && id === 'disclose-genai-on-first-session') {
        if (container.terms?.length !== 1 || !container.terms[0].text) throw new Error('Missing exact draft disclosure');
        return position(container.terms[0].text, mapping.source_heading, 'Proposed first-access and resumption disclosure');
    }
    if (mapping.regulation === 'us-co-legislature-statute-2026-sb26-189' && id === 'admt-60-day-cure-period') {
        // The authorized act in subsection (3)(b) belongs to the AG.
        // Subsection (3)(d) separately permits a court to consider mitigation.
        return position(
            'For consequential decisions made from January 1, 2027, the Attorney General must give notice to a developer or deployer if the Attorney General deems cure possible. The Attorney General may bring an action if the violation remains uncured sixty days after receipt. A cure period is unnecessary for a knowing or repeated violation that the Attorney General finds and can demonstrate. For violations discovered during enforcement, a court may consider timely cure after written notice in mitigation of monetary relief. Subsection (3) is repealed January 1, 2030. Part 17 creates no new private right of action.',
            'Signed SB 26-189, § 1, C.R.S. § 6-1-1706(3)(a)–(d), (f) and (4), and act § 5',
            'Attorney General action after notice and opportunity to cure'
        );
    }
    // The six historical types remain for identifier continuity. The scoped
    // wording distinguishes defenses and forbearance from independent duties.
    const civil = 'For a violation of a statute administered and enforced by the Division of Consumer Protection under §13-2-1, it is no defense that generative AI made the statement, undertook the act or furthered the violation. This rule does not establish the underlying violation.';
    switch (mapping.regulation) {
    case 'us-ut-legislature-statute-2024-sb149':
        if (id === 'ai-defense-elimination') return position(civil, 'Enrolled SB 149 §13-2-12(2)', 'Civil defense limitation');
        if (id === 'learning-lab-agreement-participation') {
            return position('As enacted, a participant using or seeking to use AI in Utah may apply under Office rules and must demonstrate eligibility under §13-70-303. The Office may grant temporary mitigation by agreement with the participant and relevant agencies. Requirements outside express waivers or modifications remain applicable. The initial term is at most 12 months. A participant may request one 12-month extension at least 30 days before the initial 12-month period ends. The Office decides the request before expiration. Maximum total duration is 24 months.',
                'Enrolled SB 149 §§13-70-302–303, 13-70-305', 'Regulatory mitigation agreement as enacted');
        }
        break;
    case 'us-ut-legislature-statute-2025-sb226':
        if (id === 'ai-defense-elimination') return position(civil, 'Enrolled SB 226 §13-75-102', 'Civil defense limitation');
        if (id === 'disclose-genai-on-request' || id === 'disclose-genai-high-risk-proactive') {
            if (!qualification) throw new Error('Missing SB 226 locator qualification');
            return position(qualification + ' ' + summary, 'Enrolled SB 226 §§13-75-101, 103, 104 and 106. See Chapter 77 locator qualification.');
        }
        break;
    case 'us-ut-oaip-rma-2025-001':
        if (id === 'dentacor-58-69-5-enforcement-forborne') return position(summary + ' This forbearance does not itself authorize other conduct.', 'Schedule A §15.D');
        break;
    case 'us-ut-legislature-statute-2025-hb452':
        if (id === 'chatbot-safety-policy-filing') {
            return position('Filing is a condition of an affirmative defense, not a free-standing mandate. In administrative or civil actions alleging violations of §58-1-501(1) or (2), the supplier must show it created, maintained and implemented the written policy specified in subsection (3), maintains the documentation in (2)(b), filed with the division as specified in (4), and complied with the policy when the alleged violation occurred. An annual fee is discretionary. This neither bars enforcement nor licenses a chatbot as a therapist.',
                '§58-60-118(2)–(7)', 'Safety policy conditions for the affirmative defense');
        }
        if (id === 'disclose-genai-on-first-session') {
            if (!qualification) throw new Error('Missing HB 452 disclosure qualification');
            return position('A mental health chatbot supplier must cause the chatbot to clearly and conspicuously disclose to the Utah user that the chatbot is AI and not human before access, at the start of an interaction if the user has not accessed the chatbot in the previous seven days, and whenever the user asks or prompts about AI use.', 'HB 452 §5, §13-72a-203(1)–(2)', 'Mental health chatbot disclosure triggers');
        }
        break;
    }
    if (mapping.regulation === 'us-ut-oaip-rma-2026-002') {
        // The extension has its own Schedules A and B. Never fall back to first-term text.
        const claims = {
            'ai-authorized-rx-renewal': position('Doctronic Inc. may deploy AI for routine refills of existing provider-prescribed medications under established treatment plans, limited to the Proposal. Each subsequent phase needs prior written Office approval. OAIP reports Phase 1 with practitioner authorization of every request.', '§§19.A–F, 20.B–C and OAIP register'),
            'telehealth-compliance-per-proposal': position('Schedule B protocols govern the specified exceptions to Utah Code §26B-4-704. Subsection (5) does not apply to the AI. Doctronic Inc. must maintain portable electronic records or allow prompt download or sharing on request.', '§20.A'),
            'rma-monthly-report-to-oaip': position('Doctronic Inc. must send downloadable monthly reports to ai@utah.gov. Quarterly and annual reporting are separate. The final report is due at least 30 days before expiration.', '§§6.H, 20.E.2–4'),
            'rma-hold-harmless-state': position('Doctronic Inc. must hold the Office, Division and their agents, officers and employees harmless for claims, liabilities, damages, losses or expenses arising from services and technology under the Proposal enabled by the mitigation. Section 8 survives termination or expiration.', '§§8, 17')
        };
        if (!claims[id]) throw new Error('Missing Doctronic extension claim for ' + id);
        return claims[id];
    }
    const participant = {
        'us-ut-oaip-rma-2024-001': 'ElizaChat',
        'us-ut-oaip-rma-2025-001': 'Dentacor',
        'us-ut-oaip-rma-2025-002': 'Doctronic',
        'us-ut-oaip-rma-2026-001': 'Legion'
    }[mapping.regulation];
    if (!participant) return fallback;
    const legion = participant === 'Legion';
    const rx = legion || participant === 'Doctronic';
    const location = fallback.locator;
    if (id === 'rma-monthly-report-to-oaip') {
        const topics = {
            ElizaChat: 'app demonstration findings, complaints, impacts and technology assessments',
            Dentacor: 'pilot demographics, efficacy, incidents, complaints and hygienist observations without protected health information',
            Doctronic: 'acceptance and denial counts, AI and physician agreement rates, trends and complaints',
            Legion: 'acceptance and denial counts, AI and clinician agreement rates, user complaint information and redacted samples'
        };
        return position(participant + ' must report monthly to OAIP. Topics include ' + topics[participant] + '.' +
                (legion ? ' Section 6.H.2(b) separately addresses reported user complaints and known adverse health outcomes from renewals, without assigning them a monthly deadline.' : ''), legion ? '§6.H.1–2' : location);
    }
    if (id === 'rma-data-security-63a-19-102') {
        if (legion) return position('The participant must follow Proposal and Office security requirements and apply reasonable safeguards and general cybersecurity practices. The agreement does not expressly incorporate §63A-19-102.', '§6.E–F', 'Legion data security safeguards');
        return position(participant + (rx ? ' must apply §63A-19-102 policies as if it were a governmental entity.' : ' must comply with the data security requirements in §63A-19-102.'), location);
    }
    if (id === 'rma-no-advertising-reference') {
        if (legion) return position('Legion may engage in publicity consistent with the agreement’s scope and purpose. Statements implying or reasonably suggesting State or Office endorsement in advertising, media or promotional materials require prior written Office approval.', '§6.D.1', 'Approval for publicity implying endorsement');
        return position(participant + ' may not reference participation in advertising ' + (rx ? 'or media or ' : 'or ') + 'promotional materials without written Office approval.', location);
    }
    if (rx && id === 'named-prescriber-enforcement-forborne') {
        const actor = legion
            ? 'an affiliated professional entity or provider employed or contracted by the participant who complies with this agreement and any agreement with the participant'
            : 'a provider employed or contracted by the participant';
        return position('The Division will forgo enforcement of the provisions listed in the cited subsection against ' + actor + ' solely for acting as named prescriber in reliance on the participant’s AI for prescription renewals, without direct interaction with a patient or another health care provider. This is limited forbearance.',
            legion ? 'Schedule A §16.D' : 'Schedule A §15.D');
    }
    if (rx && id === 'telehealth-compliance-per-proposal') {
        const specific = legion ? 'Proposal §4 applies to subsections (2)(b), (2)(c), (4) and (2)(e). Section 17.B separately requires portable records or prompt download or sharing on request.' : 'Proposal Part 2B applies to subsections (2)(b), (2)(c) and (4), and Part 3B to (2)(e). The AI technology is exempt from the patient records requirement in (2)(f).';
        return position('The participant’s AI must follow Utah Code §26B-4-704 subject to the agreement’s exceptions. Following the specified protocols satisfies the corresponding requirements. ' + specific + ' Subsection (5) does not apply to the AI technology.', legion ? 'Schedule A §17.A–B' : 'Schedule A §16.A');
    }
    if (legion && id === 'ai-authorized-rx-renewal') return position(summary + ' The Proposal limits this to eligible maintenance psychiatric medications for stable patients, subject to formulary exclusions, review and escalation requirements. No new prescriptions, dose changes or switching. Provider review is required after ten automated refills or six months, whichever comes first.', 'Schedule A §16.A and Schedule B');
    return fallback;
}

function buildObligationRecords(config, data) {
    const { primariesById, provisionDetails, containersById } = buildLookups(data);
    const records = [];
    for (const mapping of data.mappingIndex) {
        const container = containersById.get(mapping.regulation);
        const force = container ? normativeForce(container) : 'unknown';
        for (const obligationId of mapping.obligations || []) {
            const primary = primariesById.get(obligationId) || { id: obligationId, name: obligationId };
            const detail = provisionDetails.get(mapping.id);
            const provision = detail ? detail.provision : {};
            const recordId = concreteObligationId(mapping.id, obligationId);
            const claim = scopedPosition(mapping, primary, container, provision);
            // A concrete obligation created only by a draft or proposed term is
            // itself unissued: the term's state overrides the definition's
            // generic lifecycle so a draft-derived duty never reads as operative.
            const termStatus = provision.status || container?.status;
            const draftCreated = ['draft', 'proposed'].includes(normalizeStatus(termStatus));
            // A shared definition may remain operative under another agreement.
            const termControls = container?.type === 'rma' && (container.status === 'superseded' ||
                (container.supersedes && container.status === 'enforcing' && primary.lifecycle_status === 'operative'));
            const lifecycle = termControls || draftCreated ? termStatus : primary.lifecycle_status || termStatus;
            // A duty created by an instrument whose present status is unresolved
            // cannot be projected as operative or enforceable from its definition.
            const instrumentUnresolved = container?.status === 'unresolved';
            const definitionStatusApplies = !draftCreated && !instrumentUnresolved && !termControls;
            records.push(withEvidenceBoundary(compact({
                '@context': recordContext(config),
                '@type': obligationType(primary.group),
                '@id': obligationUri(config, recordId),
                'pub:id': recordId,
                title: claim.title,
                content: claim.content,
                created_by: [termUri(config, mapping.id)],
                applicability: provision.scope ? [`scope:${provision.scope}`] : undefined,
                anchors: sourceOwnedAnchors(mapping).obligationAnchors.length ? sourceOwnedAnchors(mapping).obligationAnchors : undefined,
                lifecycle_status: normalizeStatus(lifecycle),
                operative_status: (definitionStatusApplies ? primary.operative_status : undefined) || container?.operative_status || operativeStatus(instrumentUnresolved ? 'unresolved' : lifecycle, force),
                enforcement_status: (definitionStatusApplies ? primary.enforcement_status : undefined) || container?.enforcement_status || enforcementStatus({ status: instrumentUnresolved ? 'unresolved' : lifecycle, type: container?.type }, force),
                jurisdiction: typedJurisdiction(container?.jurisdiction),
                ...provenance(config, recordSource(config, container), claim.locator, container?.last_verified && (primary.last_verified || provision.verified || container.last_verified), instrumentCitation(container || {})),
                'pub:primary_id': obligationId,
                'pub:group': primary.group || undefined,
                'pub:status': primary.status || undefined,
                'pub:lifecycle_status': primary.lifecycle_status || undefined,
                'pub:search_terms': primary.search_terms || []
            }), [container._evidence_input, mapping._evidence_input, primary._evidence_input]));
        }
    }
    return records;
}

function buildDeterminationRecords(config, data) {
    return data.containers
        .filter(container => container.source !== 'publedge-original-draft' && container.enacted && container.official_url && container.issuance_event && !['proposed', 'draft'].includes(container.status))
        .map(container => withEvidenceBoundary({
            '@context': recordContext(config),
            '@type': 'of:Determination',
            '@id': determinationUri(config, `${container.id}-issuance`),
            'pub:id': `${container.id}-issuance`,
            issued_date: container.enacted,
            issuedBy: [authorityUri(config, container.authority)],
            jurisdiction: typedJurisdiction(container.jurisdiction),
            decides: [],
            disposition: 'issued',
            resulting_instrument: [instrumentUri(config, container.id)],
            notes: `Issuance record for ${container.title || container.name || container.id}.`,
            ...provenance(config, container.official_url, undefined, container.last_verified, instrumentCitation(container))
        }, [container._evidence_input]));
}

const retired = require('../../data/admission/sources/publedge-catalog/retirements-2026-12-29.json');

function retirementNotices(config) {
    return Object.entries(retired.identifiers).map(([id, former_type]) => ({
        '@context': [OF_CONTEXT, { pub: siteBase(config) + '/vocab/' }],
        '@id': id,
        '@type': 'of:Tombstone',
        'pub:id': path.basename(id, '.json'),
        former_type,
        deprecated: true,
        notes: 'Example retired from PubLedge on ' + retired.date + '. No replacement.'
    }));
}

function buildObligationFirstRecords(config, data) {
    const determinations = buildDeterminationRecords(config, data);
    return {
        authorities: buildAuthorityRecords(config, data),
        parties: buildPartyRecords(config, data),
        instruments: buildInstrumentRecords(config, data, determinations),
        terms: buildTermRecords(config, data),
        obligations: buildObligationRecords(config, data),
        determinations
    };
}

function writeJson(file, value) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
}

// Supplement to the v0.2.1 baseline. The withdrawal predates that snapshot.
const reviewedRemoval = Object.freeze({
    id: 'https://publedge.org/determination/us-ut-oaip-jia-2026-001-issuance.json',
    former_type: 'of:Determination',
    reviewed: '2026-12-21',
    reviewer: 'Sam Rogers',
    reason: 'Unsupported issuance withdrawn for a proposed draft. The Instrument is not a successor.',
    replacement_status: 'none',
    evidence: ['v0.1.3', 'e605387d11073867d0d5d7ffcadb61c0036945c3', '5c3baff9ee73e984e03754d22b0f8e889a3092b3']
});

function writeObligationFirstRecords(config, recordsByKind, docsDir, generated) {
    recordsByKind = { ...recordsByKind, tombstones: retirementNotices(config) };
    const stems = new Set();
    for (const rows of Object.values(recordsByKind)) {
        for (const row of rows) {
            if (stems.has(localId(row))) throw new Error('Duplicate flat record identifier: ' + localId(row));
            stems.add(localId(row));
        }
        if (rows.some(row => row['@id'] === reviewedRemoval.id)) {
            throw new Error('Reserved withdrawn issuance identifier: ' + reviewedRemoval.id);
        }
    }
    if (!generated) throw new Error('writeObligationFirstRecords requires a deterministic generated timestamp');
    const apiDir = path.join(docsDir, 'api', 'v1', 'of');
    const recordsDir = path.join(apiDir, 'records');
    fs.rmSync(apiDir, { recursive: true, force: true });
    fs.mkdirSync(recordsDir, { recursive: true });
    const files = {};
    const counts = {};
    for (const [kind, records] of Object.entries(recordsByKind)) {
        files[kind] = `${kind}.json`;
        counts[kind] = records.length;
        writeJson(path.join(apiDir, `${kind}.json`), { '@context': OF_CONTEXT, generated, [kind]: records });
        for (const record of records) writeJson(path.join(recordsDir, `${localId(record)}.json`), record);
    }
    writeJson(path.join(apiDir, 'index.json'), { '@context': OF_CONTEXT, generated, files, counts });

    const companionDirs = {
        authorities: 'authority',
        parties: 'party',
        instruments: 'instrument',
        terms: 'term',
        obligations: 'obligation',
        determinations: 'determination'
    };
    for (const [kind, records] of Object.entries(recordsByKind)) {
        for (const record of records) {
            const dir = kind === 'tombstones' ? new URL(record['@id']).pathname.split('/')[1] : companionDirs[kind];
            if (!Object.values(companionDirs).includes(dir)) throw new Error('Invalid companion type');
            writeJson(path.join(docsDir, dir, `${localId(record)}.json`), record);
        }
    }
}

module.exports = {
    reviewedRemoval,
    OF_CONTEXT,
    buildObligationFirstRecords,
    writeObligationFirstRecords,
    authorityUri,
    instrumentUri,
    termUri,
    obligationUri,
    determinationUri,
    partyUri,
    sourceOwnedAnchors,
    withEvidenceBoundary
};

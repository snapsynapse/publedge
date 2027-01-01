#!/usr/bin/env node
'use strict';

/**
 * PubLedge-specific build extensions.
 * Runs after scripts/build.js (the KaC template generator).
 * Adds: reference HTML copy, template library pages, static artifact copy,
 * feed rename, sitemap/llms/agents extension to cover PubLedge content types.
 * Zero dependencies.
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { composeDisclaimer } = require('./lib/disclaimer');
const { isOriginalDraft } = require('./lib/content');
const { parseFrontmatter } = require('./lib/parse');
const { deriveBuildClock } = require('./lib/build-clock');
const { loadPublicationState } = require('./lib/publication-state');

const ROOT = path.join(__dirname, '..');
const DOCS_DIR = path.join(ROOT, process.env.KAC_OUTPUT_DIR || 'docs');
const SITE_URL = 'https://publedge.org/';
const BUILD_CLOCK = deriveBuildClock(ROOT);
const PACKAGE_VERSION = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf-8')).version;
const PUBLICATION = loadPublicationState(ROOT, { checkHosted: false });
const PUBLIC_MCP = PUBLICATION.publicIdentity;
const SOURCE_CANDIDATE = PUBLICATION.state.source_candidate;

function ensureDir(d) { fs.mkdirSync(d, { recursive: true }); }

function copyRecursive(src, dst, shouldSkip = () => false) {
    if (shouldSkip(src)) return 0;
    if (!fs.existsSync(src)) return 0;
    const stat = fs.statSync(src);
    if (stat.isDirectory()) {
        ensureDir(dst);
        let n = 0;
        for (const entry of fs.readdirSync(src)) {
            n += copyRecursive(path.join(src, entry), path.join(dst, entry), shouldSkip);
        }
        return n;
    }
    ensureDir(path.dirname(dst));
    fs.copyFileSync(src, dst);
    return 1;
}

function escapeHTML(s) {
    return String(s == null ? '' : s)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// Minimal Markdown → HTML: headings, paragraphs, fenced code, inline code,
// bold, italic, links, unordered lists. Sufficient for PubLedge templates.
function mdToHtml(md) {
    const lines = md.split('\n');
    const out = [];
    let inCode = false;
    let inList = false;
    let paraBuf = [];

    function flushPara() {
        if (paraBuf.length === 0) return;
        const text = inline(paraBuf.join(' ').trim());
        if (text) out.push(`<p>${text}</p>`);
        paraBuf = [];
    }
    function closeList() { if (inList) { out.push('</ul>'); inList = false; } }

    function inline(s) {
        s = escapeHTML(s);
        s = s.replace(/`([^`]+)`/g, (_, c) => `<code>${c}</code>`);
        s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
        s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
        s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
        s = s.replace(/\{\{([a-zA-Z0-9_]+)\}\}/g, '<code class="tpl-var">{{$1}}</code>');
        return s;
    }

    for (const raw of lines) {
        if (raw.startsWith('```')) {
            flushPara(); closeList();
            if (!inCode) { out.push('<pre><code>'); inCode = true; }
            else { out.push('</code></pre>'); inCode = false; }
            continue;
        }
        if (inCode) { out.push(escapeHTML(raw)); continue; }

        if (/^#{1,6}\s/.test(raw)) {
            flushPara(); closeList();
            const level = raw.match(/^#+/)[0].length;
            const text = inline(raw.replace(/^#+\s+/, ''));
            out.push(`<h${level}>${text}</h${level}>`);
            continue;
        }
        if (/^\s*[-*]\s+/.test(raw)) {
            flushPara();
            if (!inList) { out.push('<ul>'); inList = true; }
            out.push(`<li>${inline(raw.replace(/^\s*[-*]\s+/, ''))}</li>`);
            continue;
        }
        if (raw.trim() === '') {
            flushPara(); closeList();
            continue;
        }
        closeList();
        paraBuf.push(raw);
    }
    flushPara(); closeList();
    if (inCode) out.push('</code></pre>');
    return out.join('\n');
}

// Kept in sync with project.yml `nav:` and `footer_nav:` blocks.
// Hand-authored reference/template pages use this shell; config-driven
// pages (containers/primaries/matrix/etc.) get the same nav via build.js
// and the same footer-nav via patchFooterNav() below.
const NAV_PRIMARY = [
    { label: 'Registry', href: 'instruments.html' },
    { label: 'Templates', href: 'templates/' },
    { label: 'Obligations', href: 'obligations.html' },
    { label: 'Matrix', href: 'matrix.html' },
    { label: 'About', href: 'about/' },
];

const FOOTER_NAV = [
    { heading: 'Products & Services', links: [
        { label: 'All Legal Instruments', href: 'instruments.html' },
        { label: 'Obligations', href: 'obligations.html' },
        { label: 'Coverage Matrix', href: 'matrix.html' },
        { label: 'Enforcement Calendar (ICS)', href: 'calendar.ics' },
    ]},
    { heading: 'About & Contact', links: [
        { label: 'About this project', href: 'about/' },
        { label: 'Definitions', href: 'definitions/' },
        { label: 'Prior Art', href: 'reference/prior-art/' },
        { label: 'Vocabulary', href: 'reference/vocabulary/' },
    ]},
    { heading: 'Part of the PAICE legal graph', links: [
        { label: 'EveryAILaw — AI obligation registry', href: 'https://everyailaw.com/' },
        { label: 'AI Incident Law — public-record corpus of alleged AI incidents', href: 'https://aiincidentlaw.org/' },
        { label: 'Obligation-First — shared upper schema (implemented here)', href: 'https://obligationfirst.org/' },
        { label: 'PAICE portfolio', href: 'https://paice.foundation/' },
    ]},
    { heading: 'External references', links: [
        { label: 'gist (Semantic Arts)', href: 'https://semanticarts.com/gist/' },
    ]},
];

function isAbsoluteHref(href) { return /^(https?:)?\/\//.test(href); }

function renderPrimaryNav(relRoot) {
    return NAV_PRIMARY.map(l =>
        `<a href="${isAbsoluteHref(l.href) ? l.href : relRoot + l.href}" class="site-nav-link">${escapeHTML(l.label)}</a>`
    ).join('\n');
}

function renderFooterNav(relRoot) {
    const sections = FOOTER_NAV.map(s => {
        const items = s.links.map(l => {
            const href = isAbsoluteHref(l.href) ? l.href : relRoot + l.href;
            return `<a href="${href}">${escapeHTML(l.label)}</a>`;
        }).join('\n');
        return `<div class="footer-section"><strong>${escapeHTML(s.heading)}</strong>\n${items}\n</div>`;
    }).join('\n');
    return `<nav class="footer-nav" aria-label="Footer navigation">\n${sections}\n</nav>`;
}

function renderSiteFooter(relRoot) {
    return `<footer class="site-footer">
<p class="footer-meta">&copy; ${BUILD_CLOCK.year} <a href="https://paice.foundation">PAICE.work PBC</a> · <a href="${relRoot}reference/disclaimer/">Not legal advice</a> · <a href="${relRoot}MANIFEST.yaml">MANIFEST.yaml</a> · <a href="https://github.com/snapsynapse/publedge">GitHub</a></p>
<p class="footer-built">PubLedge recordkeeping protocol</p>
<p class="footer-built"><a href="${relRoot}design/publication-state.json">Provider observations</a></p>
</footer>`;
}

function pageShell({ title, canonicalPath, relRoot, bodyHtml, description }) {
    const canonical = `${SITE_URL}${canonicalPath}`;
    const desc = description || 'PubLedge — open recordkeeping protocol for fact-specific written interpretations.';
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHTML(title)} · PubLedge</title>
<meta name="description" content="${escapeHTML(desc)}">
<meta name="theme-color" content="#1a1a2e">
<link rel="canonical" href="${canonical}">
<meta property="og:title" content="${escapeHTML(title)} · PubLedge">
<meta property="og:description" content="${escapeHTML(desc)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${SITE_URL}imgs/og.png">
<link rel="stylesheet" href="${relRoot}assets/styles.css">
<script src="${relRoot}assets/theme.js"></script>
</head>
<body>
<header class="site-header">
<h1><a href="${relRoot}index.html">PubLedge</a></h1>
<nav class="site-nav" aria-label="Main navigation">
${renderPrimaryNav(relRoot)}
</nav>
</header>
<main>
${bodyHtml}
</main>
${renderFooterNav(relRoot)}
${renderSiteFooter(relRoot)}
</body>
</html>`;
}

// ---------------------------------------------------------------------------
// 1. Copy reference/**/*.html and about/**/*.html verbatim into docs/
// ---------------------------------------------------------------------------
function copyReferenceHtml() {
    const srcRef = path.join(ROOT, 'reference');
    const dstRef = path.join(DOCS_DIR, 'reference');
    const nRef = copyRecursive(srcRef, dstRef);
    const srcAbout = path.join(ROOT, 'about');
    const dstAbout = path.join(DOCS_DIR, 'about');
    const nAbout = fs.existsSync(srcAbout) ? copyRecursive(srcAbout, dstAbout) : 0;

    // Redirect stub at /reference/protocol/ — page content moved to /about/
    const oldProtocolDir = path.join(DOCS_DIR, 'reference', 'protocol');
    if (!fs.existsSync(oldProtocolDir)) fs.mkdirSync(oldProtocolDir, { recursive: true });
    fs.writeFileSync(path.join(oldProtocolDir, 'index.html'),
        `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>Moved</title>` +
        `<link rel="canonical" href="/about/"><meta name="robots" content="noindex">` +
        `<meta http-equiv="refresh" content="0; url=/about/">` +
        `<script>window.location.replace("/about/");</script></head>` +
        `<body><p>This page has moved to <a href="/about/">/about/</a>.</p></body></html>`);

    // Redirect stub at /pattern.html — generic KaC pattern page merged into /about/
    fs.writeFileSync(path.join(DOCS_DIR, 'pattern.html'),
        `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>Moved</title>` +
        `<link rel="canonical" href="/about/"><meta name="robots" content="noindex">` +
        `<meta http-equiv="refresh" content="0; url=/about/">` +
        `<script>window.location.replace("/about/");</script></head>` +
        `<body><p>This page has moved to <a href="/about/">/about/</a>.</p></body></html>`);

    console.log(`  Reference pages copied: ${nRef + nAbout}`);
    return nRef + nAbout;
}

// ---------------------------------------------------------------------------
// 2. Render _templates/**/*.md → /template/<slug>/ + /templates/ index
// ---------------------------------------------------------------------------
function renderTemplates() {
    const srcDir = path.join(ROOT, '_templates');
    if (!fs.existsSync(srcDir)) return [];

    const templates = [];
    function walk(dir) {
        for (const entry of fs.readdirSync(dir)) {
            const p = path.join(dir, entry);
            const st = fs.statSync(p);
            if (st.isDirectory()) {
                if (entry === 'drafts') continue;
                walk(p);
            } else if (entry.endsWith('.md')) {
                const md = fs.readFileSync(p, 'utf8');
                const { frontmatter: meta, body } = parseFrontmatter(md);
                if (!meta.slug) continue;
                templates.push({ meta, body, path: p });
            }
        }
    }
    walk(srcDir);

    for (const t of templates) {
        const slug = t.meta.slug;
        const dir = path.join(DOCS_DIR, 'template', slug);
        ensureDir(dir);

        const variables = Array.isArray(t.meta.variables) ? t.meta.variables : [];
        const varRows = variables.map(v => {
            if (typeof v === 'object') {
                const name = v.name || Object.keys(v)[0];
                const desc = v.description || v[name] || '';
                return `<tr><td><code class="tpl-var">{{${escapeHTML(name)}}}</code></td><td>${escapeHTML(desc)}</td></tr>`;
            }
            return `<tr><td><code class="tpl-var">{{${escapeHTML(v)}}}</code></td><td></td></tr>`;
        }).join('');

        const bodyHtml = `
<article class="template-detail">
<p><a href="../../templates/">← All templates</a></p>
<h1>${escapeHTML(t.meta.title || slug)}</h1>
<dl class="template-meta">
<dt>Template ID</dt><dd><code>${escapeHTML(t.meta.id || '')}</code></dd>
<dt>Kind</dt><dd>${escapeHTML((t.meta.kind || '').toUpperCase())}</dd>
<dt>Jurisdiction</dt><dd>${escapeHTML(t.meta.jurisdiction || '')}</dd>
<dt>Legal status</dt><dd>${escapeHTML(t.meta.status || '')}</dd>
<dt>Editorial status</dt><dd>${escapeHTML(t.meta.editorial_status || '')}</dd>
${(() => { const d = composeDisclaimer(t.meta.source, t.meta.status, t.meta.disclaimer); return d.text ? `<dt>Disclaimer</dt><dd>${escapeHTML(d.text)}</dd>` : ''; })()}
</dl>
${varRows ? `<h2>Variables</h2><table class="template-vars"><thead><tr><th>Variable</th><th>Description</th></tr></thead><tbody>${varRows}</tbody></table>` : ''}
<h2>Template body</h2>
<div class="template-body">
${mdToHtml(t.body)}
</div>
<p><a href="../../_templates/${path.relative(srcDir, t.path).replace(/\\/g, '/')}">View raw markdown source</a></p>
</article>`;

        fs.writeFileSync(path.join(dir, 'index.html'), pageShell({
            title: t.meta.title || slug,
            canonicalPath: `template/${slug}/`,
            relRoot: '../../',
            bodyHtml,
            description: (t.meta.title || '') + ' — PubLedge template.'
        }));
    }

    // Index page
    const byKind = {};
    for (const t of templates) {
        const kind = (t.meta.kind || 'other').toLowerCase();
        (byKind[kind] = byKind[kind] || []).push(t);
    }
    const kindOrder = ['jia', 'rma', 'other'];
    const sections = kindOrder.filter(k => byKind[k]).map(k => {
        const items = byKind[k].map(t => {
            return `<li><a href="../template/${escapeHTML(t.meta.slug)}/">${escapeHTML(t.meta.title || t.meta.slug)}</a> <span class="muted">— ${escapeHTML(t.meta.jurisdiction || '')} · ${escapeHTML(t.meta.status || '')}</span></li>`;
        }).join('\n');
        return `<section><h2>${k.toUpperCase()} templates</h2><ul>${items}</ul></section>`;
    }).join('\n');

    ensureDir(path.join(DOCS_DIR, 'templates'));
    // This separate process runs after build.js. Consume its canonical public
    // projection instead of reloading native records and rebuilding their URLs.
    const registryDrafts = JSON.parse(fs.readFileSync(path.join(DOCS_DIR, 'api/v1/containers.json'), 'utf8')).items.filter(isOriginalDraft);
    const registryDraftItems = registryDrafts.map(c => `<li><a href="${escapeHTML(c.url)}">${escapeHTML(c.name)}</a></li>`).join('');
    const indexBody = `
<h1>PubLedge Templates</h1>
<p>Suggested prior-art templates for Joint Interpretation Agreements (JIAs) and Regulatory Mitigation Agreements (RMAs) under Utah Code Title 13 Chapter 72 Part 4. Not official OAIP output.</p>
${sections || '<p>No templates published.</p>'}
<section>
<h2>Proposed templates in the registry (unissued)</h2>
<p>Authored by PubLedge for discussion. OAIP has not issued these proposals.</p>
<ul>${registryDraftItems}</ul>
</section>
<p><a href="../about/">← Back to protocol</a></p>`;
    fs.writeFileSync(path.join(DOCS_DIR, 'templates', 'index.html'), pageShell({
        title: 'Templates',
        canonicalPath: 'templates/',
        relRoot: '../',
        bodyHtml: indexBody,
        description: 'PubLedge JIA and RMA template library — Utah Chapter 72 Part 4.'
    }));

    console.log(`  Template pages: ${templates.length} detail + 1 index`);
    return templates;
}

// ---------------------------------------------------------------------------
// 3. Copy static artifacts: MANIFEST, LICENSEs, prose .md, imgs/
// ---------------------------------------------------------------------------
function copyStatics() {
    const files = ['MANIFEST.yaml', 'LICENSE', 'LICENSE-APACHE', 'LICENSE-CC-BY-4.0',
        'PROTOCOL.md', 'PRIOR-ART.md', 'ROADMAP.md', 'INTENT.md', 'ATTRIBUTION.md', 'README.md',
        'CONTRIBUTING.md', 'VERIFICATION.md'];
    let n = 0;
    for (const f of files) {
        const src = path.join(ROOT, f);
        if (fs.existsSync(src)) {
            fs.copyFileSync(src, path.join(DOCS_DIR, f));
            n++;
        }
    }
    // imgs/
    const imgsN = copyRecursive(path.join(ROOT, 'imgs'), path.join(DOCS_DIR, 'imgs'));
    const faviconSrc = path.join(ROOT, 'imgs', 'logo.svg');
    if (fs.existsSync(faviconSrc)) fs.copyFileSync(faviconSrc, path.join(DOCS_DIR, 'favicon.svg'));
    // Expose raw template + data directories for citation integrity
    const tplN = copyRecursive(path.join(ROOT, '_templates'), path.join(DOCS_DIR, '_templates'));
    const admissionRoot = path.join(ROOT, 'data', 'admission');
    const dataN = copyRecursive(
        path.join(ROOT, 'data'),
        path.join(DOCS_DIR, 'data'),
        (src) => src === admissionRoot || src.startsWith(`${admissionRoot}${path.sep}`),
    );
    const schemaN = copyRecursive(path.join(ROOT, 'schema'), path.join(DOCS_DIR, 'schema'));
    const vendorN = copyRecursive(path.join(ROOT, 'vendor'), path.join(DOCS_DIR, 'vendor'));
    const assetsN = copyRecursive(path.join(ROOT, 'assets'), path.join(DOCS_DIR, 'assets'));
    const publicationFiles = [
        'publication-state.json',
        'PUBLISHED-MCP-0.2.2.snapshot.json',
        'PUBLISHED-MCP-0.2.3.snapshot.json',
        'PUBLISHED-MCP-0.2.4.snapshot.json',
        'PUBLISHED-MCP-0.2.5.snapshot.json',
        'PUBLISHED-MCP-1.0.0.snapshot.json',
        'PUBLICATION-PROVIDERS-2026-09-09.snapshot.json',
        'PUBLICATION-PROVIDERS-2026-09-12.snapshot.json',
        'PUBLICATION-PROVIDERS-2026-09-12-v0.2.4.snapshot.json',
        'PUBLICATION-PROVIDERS-2026-09-12-v0.2.5.snapshot.json',
        'PUBLICATION-PROVIDERS-2026-12-31-v1.0.0.snapshot.json'
    ];
    for (const filename of publicationFiles) {
        const src = path.join(ROOT, 'design', filename);
        const dst = path.join(DOCS_DIR, 'design', filename);
        ensureDir(path.dirname(dst));
        fs.copyFileSync(src, dst);
    }
    const jsonContextSrc = path.join(ROOT, 'schema', 'context.jsonld');
    const jsonContextDst = path.join(DOCS_DIR, 'schema', 'json', 'context.jsonld');
    if (fs.existsSync(jsonContextSrc)) {
        ensureDir(path.dirname(jsonContextDst));
        fs.copyFileSync(jsonContextSrc, jsonContextDst);
    }
    console.log(`  Static artifacts: ${n} top-level, ${imgsN} imgs, ${tplN} template sources, ${dataN} data files, ${schemaN} schema files, ${vendorN} vendor files, ${assetsN} asset files`);
}

// ---------------------------------------------------------------------------
// 4. Rename docs/index.xml → docs/feed.xml; patch references in llms.txt and agents.json
// ---------------------------------------------------------------------------
function renameFeed() {
    const old = path.join(DOCS_DIR, 'index.xml');
    const neu = path.join(DOCS_DIR, 'feed.xml');
    if (fs.existsSync(old)) {
        let rss = fs.readFileSync(old, 'utf8');
        rss = rss.replace(/index\.xml/g, 'feed.xml');
        fs.writeFileSync(neu, rss);
        fs.unlinkSync(old);
    }

    const llms = path.join(DOCS_DIR, 'llms.txt');
    if (fs.existsSync(llms)) {
        let txt = fs.readFileSync(llms, 'utf8');
        txt = txt.replace(/index\.xml/g, 'feed.xml');
        fs.writeFileSync(llms, txt);
    }
    const agents = path.join(DOCS_DIR, 'agents.json');
    if (fs.existsSync(agents)) {
        let txt = fs.readFileSync(agents, 'utf8');
        txt = txt.replace(/index\.xml/g, 'feed.xml');
        fs.writeFileSync(agents, txt);
    }
    console.log('  Feed: index.xml → feed.xml');
}

// ---------------------------------------------------------------------------
// 5. Extend sitemap + llms.txt + agents.json with PubLedge content types
// ---------------------------------------------------------------------------
function extendDiscovery(templates) {
    const newPaths = [
        'about/',
        'reference/',
        'reference/prior-art/',
        'reference/registry/',
        'reference/vocabulary/',
        'reference/verify/',
        'schema/json/',
        'templates/'
    ];
    for (const t of templates) newPaths.push(`template/${t.meta.slug}/`);

    // Sitemap
    const smPath = path.join(DOCS_DIR, 'sitemap.xml');
    if (fs.existsSync(smPath)) {
        let sm = fs.readFileSync(smPath, 'utf8');
        const today = BUILD_CLOCK.date;
        const inserts = newPaths.map(p => `  <url><loc>${SITE_URL}${p}</loc><lastmod>${today}</lastmod></url>`).join('\n');
        sm = sm.replace('</urlset>', inserts + '\n</urlset>');
        fs.writeFileSync(smPath, sm);
    }

    // llms.txt — append PubLedge-specific sections
    const llmsPath = path.join(DOCS_DIR, 'llms.txt');
    if (fs.existsSync(llmsPath)) {
        let txt = fs.readFileSync(llmsPath, 'utf8');
        const addendum = [
            '',
            '## Protocol',
            '',
            `- [Protocol specification](${SITE_URL}about/): PubLedge entity model, frontmatter, identifier rules, integrity mechanism.`,
            `- [Authority response](${SITE_URL}about/#authority-response): Optional authority annotation field for concurrence, dispute, clarification, no-comment, or official supersession.`,
            `- [Protocol source (Markdown)](${SITE_URL}PROTOCOL.md)`,
            `- [Prior art survey](${SITE_URL}reference/prior-art/): Utah Sandbox, SEC No-Action, IRS PLRs, CFPB Advisory, Utah Court Forms.`,
            `- [Prior art source (Markdown)](${SITE_URL}PRIOR-ART.md)`,
            `- [Vocabulary mapping](${SITE_URL}reference/vocabulary/): PubLedge entities bound to gist classes.`,
            `- [Verification guide](${SITE_URL}reference/verify/): What the current SHA-256 manifest proves, its limits, and how to recompute a source hash.`,
            `- [Roadmap](${SITE_URL}ROADMAP.md)`,
            `- [Project intent](${SITE_URL}INTENT.md)`,
            `- [Attribution](${SITE_URL}ATTRIBUTION.md)`,
            `- [Manifest (SHA-256 hashes)](${SITE_URL}MANIFEST.yaml)`,
            '',
            '## Templates',
            '',
            `- [Template library index](${SITE_URL}templates/)`,
            ...templates.map(t => `- [${t.meta.title || t.meta.slug}](${SITE_URL}template/${t.meta.slug}/): ${(t.meta.kind || '').toUpperCase()} · ${t.meta.jurisdiction || ''}`),
            ''
        ].join('\n');
        fs.writeFileSync(llmsPath, txt.trimEnd() + '\n' + addendum);
    }

    // agents.json — add protocol + templates capabilities
    const agentsPath = path.join(DOCS_DIR, 'agents.json');
    if (fs.existsSync(agentsPath)) {
        const j = JSON.parse(fs.readFileSync(agentsPath, 'utf8'));
        j.capabilities = j.capabilities || [];
        j.capabilities.push({
            id: 'protocol-spec',
            name: 'PubLedge Protocol Specification',
            description: 'Entity model, frontmatter contract, integrity mechanism.',
            url: `${SITE_URL}about/`
        });
        j.capabilities.push({
            id: 'template-library',
            name: 'JIA and RMA Template Library',
            description: `${templates.length} fill-in templates for Utah Chapter 72 Part 4.`,
            url: `${SITE_URL}templates/`
        });
        j.capabilities.push({
            id: 'integrity-verification',
            name: 'Source Integrity Verification',
            description: 'Recompute SHA-256 values to compare canonical source files with the current unsigned manifest; external timestamp evidence is optional and not supplied by PubLedge.',
            url: `${SITE_URL}reference/verify/`
        });
        j.capabilities.push({
            id: 'mcp-server',
            name: 'MCP Server',
            description: `Published read-only MCP ${PUBLIC_MCP.version} with ${PUBLIC_MCP.tools.count} tools. Run: npx -y ${PUBLIC_MCP.package}`,
            url: `${SITE_URL}.well-known/mcp.json`,
            published_artifact: `https://registry.npmjs.org/publedge/-/publedge-${PUBLIC_MCP.version}.tgz`,
            ...(SOURCE_CANDIDATE ? { source_candidate: `https://github.com/snapsynapse/publedge/blob/main/mcp-server.js` } : {}),
            publication_state: `${SITE_URL}design/publication-state.json`,
            published_tools: PUBLIC_MCP.tools.names
        });
        j.content = j.content || {};
        j.content.templates = templates.map(t => ({
            id: t.meta.id,
            slug: t.meta.slug,
            title: t.meta.title,
            kind: t.meta.kind,
            jurisdiction: t.meta.jurisdiction,
            status: t.meta.status,
            url: `${SITE_URL}template/${t.meta.slug}/`
        }));
        j.integrity = { manifest: `${SITE_URL}MANIFEST.yaml` };
        fs.writeFileSync(agentsPath, JSON.stringify(j, null, 2));
    }

    console.log(`  Discovery extended: +${newPaths.length} sitemap entries, +protocol/templates sections in llms.txt and agents.json`);
}

// ---------------------------------------------------------------------------
// 5a. Split monolithic sitemap.xml into a sitemap index + per-section files
// ---------------------------------------------------------------------------
function splitSitemap() {
    const smPath = path.join(DOCS_DIR, 'sitemap.xml');
    if (!fs.existsSync(smPath)) return;
    const xml = fs.readFileSync(smPath, 'utf8');

    // Extract loc + lastmod pairs
    const urlRe = /<url>\s*<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>\s*<\/url>/g;
    const entries = [];
    let m;
    while ((m = urlRe.exec(xml)) !== null) entries.push({ loc: m[1], lastmod: m[2] });
    if (!entries.length) return;

    const today = BUILD_CLOCK.date;
    const baseUrl = SITE_URL.replace(/\/$/, '') + '/';
    const stripBase = (loc) => loc.replace(baseUrl, '').replace(/^https?:\/\/[^/]+\//, '');

    const buckets = {
        records: [],
        authorities: [],
        statutes: [],
        reference: [],
        templates: [],
        bridges: [],
        meta: []
    };
    for (const e of entries) {
        const p = stripBase(e.loc);
        if (/^us\/[^/]+\/[^/]+\/[^/]+\/[^/]+\/?$/.test(p) && !/statute\//.test(p)) buckets.records.push(e);
        else if (/^us\/[^/]+\/[^/]+\/statute\//.test(p)) buckets.statutes.push(e);
        else if (/^authority\//.test(p) || p === 'authorities.html') buckets.authorities.push(e);
        else if (/^(reference\/|PROTOCOL\.md|PRIOR-ART\.md|ROADMAP\.md|INTENT\.md|ATTRIBUTION\.md|MANIFEST\.yaml|schema\/)/.test(p)) buckets.reference.push(e);
        else if (/^(template\/|templates\/?$)/.test(p)) buckets.templates.push(e);
        else if (/^(requires\/|compare\/|applies-to\/)/.test(p)) buckets.bridges.push(e);
        else buckets.meta.push(e);
    }

    function emit(name, list) {
        if (!list.length) return null;
        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${list.map(e => `  <url><loc>${e.loc}</loc><lastmod>${e.lastmod}</lastmod></url>`).join('\n')}\n</urlset>\n`;
        fs.writeFileSync(path.join(DOCS_DIR, name), xml);
        return name;
    }

    const emitted = [];
    for (const [key, list] of Object.entries(buckets)) {
        const name = `sitemap-${key}.xml`;
        if (emit(name, list)) emitted.push({ name, count: list.length });
    }

    // Replace sitemap.xml with a sitemap index pointing at section files
    const index = `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${emitted.map(e => `  <sitemap><loc>${baseUrl}${e.name}</loc><lastmod>${today}</lastmod></sitemap>`).join('\n')}\n</sitemapindex>\n`;
    fs.writeFileSync(smPath, index);

    console.log(`  Sitemap split: index + ${emitted.map(e => `${e.name} (${e.count})`).join(', ')}`);
}

// ---------------------------------------------------------------------------
// 5b. Additional feed formats: JSON Feed 1.1 + Atom 1.0
// ---------------------------------------------------------------------------
function emitAdditionalFeeds() {
    // Source: recently_changed.json (already written by build.js)
    const rcPath = path.join(DOCS_DIR, 'api', 'v1', 'recently_changed.json');
    if (!fs.existsSync(rcPath)) return;
    const rc = JSON.parse(fs.readFileSync(rcPath, 'utf8'));
    const items = (rc.items || rc.containers || rc.records || []).slice(0, 20);

    const baseUrl = SITE_URL.replace(/\/$/, '') + '/';
    const siteName = 'PubLedge';
    const updated = BUILD_CLOCK.instant;

    // JSON Feed 1.1
    const jf = {
        version: 'https://jsonfeed.org/version/1.1',
        title: `${siteName} — Recently Changed Records`,
        home_page_url: baseUrl,
        feed_url: `${baseUrl}feed.json`,
        description: 'Most recently changed records in the PubLedge registry.',
        language: 'en',
        items: items.map(it => ({
            id: it.url || it.id,
            url: it.url || `${baseUrl}`,
            title: it.title || it.name || it.id,
            content_text: `${it.summary || it.description || (it.title || it.id)}. Source: ${it.source || 'unknown'}; status: ${it.status || 'unknown'}.`,
            date_modified: it.last_changed || it.lastmod || it.updated || updated,
            tags: it.tags || undefined
        }))
    };
    fs.writeFileSync(path.join(DOCS_DIR, 'feed.json'), JSON.stringify(jf, null, 2));

    // Atom 1.0
    const esc = (s) => (s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const atomEntries = items.map(it => {
        const id = it.url || `${baseUrl}${it.id || ''}`;
        const title = it.title || it.name || it.id || '';
        const updatedAt = it.last_changed || it.lastmod || it.updated || updated;
        const summary = `${it.summary || it.description || title}. Source: ${it.source || 'unknown'}; status: ${it.status || 'unknown'}.`;
        return `  <entry>
    <id>${esc(id)}</id>
    <title>${esc(title)}</title>
    <link href="${esc(id)}"/>
    <updated>${esc(updatedAt)}</updated>
    <summary>${esc(summary)}</summary>
  </entry>`;
    }).join('\n');
    const atom = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>${siteName} — Recently Changed Records</title>
  <subtitle>Most recently changed records in the PubLedge registry.</subtitle>
  <link href="${baseUrl}" rel="alternate"/>
  <link href="${baseUrl}atom.xml" rel="self"/>
  <id>${baseUrl}</id>
  <updated>${updated}</updated>
  <author><name>PubLedge</name></author>
${atomEntries}
</feed>
`;
    fs.writeFileSync(path.join(DOCS_DIR, 'atom.xml'), atom);

    console.log(`  Additional feeds emitted: feed.json (${items.length} items), atom.xml (${items.length} items)`);
}

// ---------------------------------------------------------------------------
// 5c. JSON Schema for record.json payloads — referenced via $schema
// ---------------------------------------------------------------------------
function writeRecordSchema() {
    const schemaDir = path.join(DOCS_DIR, 'schema', 'json');
    ensureDir(schemaDir);
    const schema = {
        '$schema': 'https://json-schema.org/draft/2020-12/schema',
        '$id': `${SITE_URL}schema/json/record.schema.json`,
        'title': 'PubLedge record.json',
        'description': 'JSON shape returned by the `.json` endpoint on each PubLedge record page.',
        'type': 'object',
        'required': ['@context', 'meta', 'record', 'jsonld'],
        'properties': {
            '@context': { 'type': 'string', 'format': 'uri' },
            'meta': {
                'type': 'object',
                'required': ['canonical_url', 'generated', 'admission'],
                'properties': {
                    'canonical_url': { 'type': 'string', 'format': 'uri' },
                    'generated': { 'type': 'string', 'format': 'date-time' },
                    'schema': { 'type': ['string', 'null'] },
                    'admission': {
                        'type': 'object',
                        'required': ['status', 'limits'],
                        'properties': {
                            'status': { 'type': 'string', 'enum': ['legacy-unreviewed', 'reviewed-changes'] },
                            'limits': { 'type': 'string', 'minLength': 1 }
                        },
                        'additionalProperties': false
                    }
                },
                'additionalProperties': true
            },
            'record': {
                'type': 'object',
                'required': ['id', 'type', 'source', 'authority', 'jurisdiction', 'url', 'status', 'editorial_status'],
                'properties': {
                    'id': { 'type': 'string', 'description': 'Stable identifier matching the record frontmatter id.' },
                    'legacy_id': { 'type': ['string', 'null'] },
                    'official_ref': { 'type': ['string', 'null'] },
                    'instance': { 'type': ['string', 'null'] },
                    'slug': { 'type': ['string', 'null'] },
                    'title': { 'type': ['string', 'null'] },
                    'type': { 'type': ['string', 'null'], 'enum': ['rma', 'jia', 'statute', 'advisory-opinion', 'interpretive-letter', 'private-letter-ruling', 'no-action-letter'] },
                    'source': { 'type': 'string', 'enum': ['authority-issued', 'demonstration-remap', 'publedge-original-draft', 'authoritative-reference'] },
                    'jurisdiction': { 'type': ['string', 'null'], 'description': 'ISO-like jurisdiction (e.g. us-ut, us).' },
                    'authority': { 'type': ['string', 'null'], 'description': 'Authority slug (e.g. utah-oaip, cfpb, cftc-dsio).' },
                    'url': { 'type': ['string', 'null'], 'format': 'uri' },
                    'issued_by': { 'type': ['object', 'string', 'array', 'null'] },
                    'author_or_proponent': {'type': ['string', 'null']},
                    'intended_authority': {'type': ['string', 'null']},
                    'intended_authority_url': {'type': ['string', 'null'], 'format': 'uri'},
                    'issuance_event': { 'type': ['string', 'null'] },
                    'enacted': { 'type': ['string', 'null'], 'format': 'date' },
                    'effective': { 'type': ['string', 'null'], 'format': 'date' },
                    'term_start': { 'type': ['string', 'null'], 'format': 'date' },
                    'term_end': { 'type': ['string', 'null'], 'format': 'date' },
                    'commencement_date_trigger': { 'type': ['string', 'null'] },
                    'operational_observation': { 'type': ['string', 'null'] },
                    'official_url': { 'type': ['string', 'null'], 'format': 'uri' },
                    'obligation_kind': { 'type': ['array', 'string', 'null'], 'items': { 'type': 'string', 'enum': ['requirement', 'restriction', 'permission'] } },
                    'reliance_scope': { 'type': ['string', 'null'], 'enum': ['public', 'similarly-situated-third-parties', 'requesting-party-only'] },
                    'parties': { 'type': ['array', 'string', 'null'] },
                    'statute_anchors': { 'type': ['array', 'null'], 'items': { 'type': ['object', 'string'] } },
                    'publication_citations': { 'type': ['array', 'null'], 'items': { 'type': ['object', 'string'] } },
                    'terms': { 'type': ['array', 'string', 'null'] },
                    'status': { 'type': ['string', 'null'], 'enum': ['proposed', 'enacted', 'enforcing', 'phased-enforcement', 'pending-replacement', 'unresolved', 'expired', 'superseded', 'withdrawn', 'terminated'] },
                    'status_unresolved': {
                        'type': 'object',
                        'description': 'Present only when status is unresolved: the last evidenced status, the open question, retained evidence paths, and the last source check.',
                        'required': ['since', 'last_evidenced_status', 'question', 'last_checked', 'evidence'],
                        'properties': {
                            'since': { 'type': 'string', 'format': 'date' },
                            'last_evidenced_status': { 'type': 'string' },
                            'question': { 'type': 'string' },
                            'last_checked': { 'type': 'string', 'format': 'date' },
                            'evidence': { 'type': 'array', 'items': { 'type': 'string' }, 'minItems': 1 }
                        },
                        'additionalProperties': false
                    },
                    'editorial_status': { 'type': ['string', 'null'], 'enum': ['draft', 'reviewed', 'published'] },
                    'supersedes': { 'type': ['string', 'null'] },
                    'superseded_by': { 'type': ['string', 'null'] },
                    'authority_response': {
                        'type': ['array', 'null'],
                        'items': {
                            'type': 'object',
                            'required': ['from', 'date', 'position'],
                            'properties': {
                                'from': { 'type': 'string' },
                                'date': { 'type': 'string', 'format': 'date' },
                                'position': { 'type': 'string', 'enum': ['concurs', 'disputes', 'clarifies', 'declines-to-comment', 'superseded-by-official'] },
                                'statement': { 'type': ['string', 'null'] },
                                'source': { 'type': ['string', 'null'], 'format': 'uri' },
                                'signature': { 'type': ['string', 'null'] }
                            },
                            'additionalProperties': true,
                            'anyOf': [
                                { 'required': ['statement'] },
                                { 'required': ['source'] }
                            ]
                        }
                    },
                    'last_verified': { 'type': ['string', 'null'], 'format': 'date' },
                    'timeline': { 'type': 'array', 'items': { 'type': 'object' } },
                    'source_documents': { 'type': 'array', 'items': { 'type': 'object' } }
                },
                'additionalProperties': true,
                'allOf': [
                    {
                        'if': {
                            'allOf': [
                                { 'properties': { 'source': { 'const': 'authority-issued' } }, 'required': ['source'] },
                                {
                                    'anyOf': [
                                        { 'properties': { 'editorial_status': { 'const': 'published' } }, 'required': ['editorial_status'] },
                                        { 'properties': { 'status': { 'const': 'enforcing' } }, 'required': ['status'] }
                                    ]
                                }
                            ]
                        },
                        'then': {
                            'required': ['official_url', 'publication_citations', 'source_documents', 'issuance_event', 'enacted'],
                            'properties': {
                                'official_url': { 'type': 'string', 'format': 'uri' },
                                'publication_citations': { 'type': 'array', 'minItems': 1 },
                                'source_documents': { 'type': 'array', 'minItems': 1 },
                                'issuance_event': { 'type': 'string', 'minLength': 1 },
                                'enacted': { 'type': 'string', 'format': 'date' }
                            }
                        }
                    },
                    {
                        'if': {
                            'properties': {
                                'source': { 'const': 'publedge-original-draft' },
                                'status': { 'not': { 'const': 'proposed' } }
                            },
                            'required': ['source', 'status']
                        },
                        'then': { 'not': {} }
                    },
                    {
                        'if': {
                            'properties': { 'source': { 'const': 'publedge-original-draft' } },
                            'required': ['source']
                        },
                        'then': {
                            'properties': {
                                'issued_by': { 'type': 'null' },
                                'issuance_event': { 'type': 'null' },
                                'enacted': { 'type': 'null' }
                            }
                        }
                    }
                ]
            },
            'jsonld': {
                'type': 'object',
                'required': ['@context', '@type'],
                'additionalProperties': true
            }
        },
        'additionalProperties': true
    };
    fs.writeFileSync(path.join(schemaDir, 'record.schema.json'), JSON.stringify(schema, null, 2));
    const bodyHtml = `<h1>PubLedge schemas</h1>
<p>Machine-readable contracts for PubLedge source records and generated representations.</p>
<ul>
<li><a href="/schema/instrument.schema.json"><code>instrument.schema.json</code></a>: polymorphic JSON Schema 2020-12 contract for instrument frontmatter.</li>
<li><a href="/schema/obligation-record.schema.json"><code>obligation-record.schema.json</code></a>: contract for obligation editorial and lifecycle frontmatter.</li>
<li><a href="/schema/json/record.schema.json"><code>record.schema.json</code></a>: contract for each generated <code>record.json</code>.</li>
<li><a href="/schema/json/context.jsonld"><code>context.jsonld</code></a>: JSON-LD context binding PubLedge terms to gist.</li>
<li><a href="/schema/jia.schema.json"><code>jia.schema.json</code></a> and <a href="/schema/rma.schema.json"><code>rma.schema.json</code></a>: compatibility schemas retained for existing references.</li>
</ul>`;
    fs.writeFileSync(path.join(schemaDir, 'index.html'), pageShell({
        title: 'Schemas',
        canonicalPath: 'schema/json/',
        relRoot: '../../',
        bodyHtml,
        description: 'JSON Schema and JSON-LD contracts for PubLedge records.'
    }));
    console.log('  Schema index + record.schema.json written at /schema/json/');
}

function writeMcpDiscovery() {
    const dir = path.join(DOCS_DIR, '.well-known');
    ensureDir(dir);
    const discovery = {
        publication_state: `${SITE_URL}design/publication-state.json`,
        mcpServers: {
            publedge: {
                command: 'npx',
                args: ['-y', PUBLIC_MCP.package],
                description: `Published read-only PubLedge ${PUBLIC_MCP.version} with ${PUBLIC_MCP.tools.count} tools.`,
                published_version: PUBLIC_MCP.version,
                ...(SOURCE_CANDIDATE ? { source_candidate: { version: SOURCE_CANDIDATE.version, status: SOURCE_CANDIDATE.status } } : {}),
                protocol_versions: PUBLICATION.snapshot.runtime.protocol_versions,
                tools: PUBLIC_MCP.tools.names
            }
        }
    };
    fs.writeFileSync(path.join(dir, 'mcp.json'), JSON.stringify(discovery, null, 2));
    console.log('  MCP discovery written at /.well-known/mcp.json');
}

// Obligation-First NamingProfile (obligation-first >= 0.6.0). Declares the IRI
// scheme PubLedge actually mints for each entity type it publishes under
// /api/v1/of/, plus the crosswalk fields it supplies. Descriptive, not
// aspirational: the regex patterns below are derived from the published
// records, so `npm run validate:of` and this file cannot disagree silently.
// PubLedge mints no Proceeding or Allegation records, so those types are absent.
const OF_NAMING_PROFILE_VERSION = '2.0.3';
const OF_SPEC_APPLIES_TO = 'obligation-first >=1.0.0 <1.0.1';
const OF_SPEC_VERSION_RANGE = '>=1.0.0 <1.0.1';

function ofEntityProfile(segment, crosswalks) {
    const space = `${SITE_URL}${segment}/`;
    return {
        'void:uriSpace': space,
        'void:uriRegexPattern': `^${space.replace(/[.]/g, '\\$&')}[a-z0-9-]+\\.json$`,
        uriTemplate: `${space}{slug}.json`,
        crosswalks
    };
}

function writeNamingProfile() {
    const dir = path.join(DOCS_DIR, '.well-known');
    ensureDir(dir);

    const profile = {
        '@context': 'https://obligationfirst.org/v1/context.jsonld',
        '@type': 'of:NamingProfile',
        profileVersion: OF_NAMING_PROFILE_VERSION,
        appliesTo: OF_SPEC_APPLIES_TO,
        adopter: SITE_URL,
        entities: {
            Authority: ofEntityProfile('authority', ['sameAs']),
            Party: ofEntityProfile('party', []),
            Instrument: ofEntityProfile('instrument', ['citation']),
            Term: ofEntityProfile('term', ['section']),
            Obligation: ofEntityProfile('obligation', []),
            Determination: ofEntityProfile('determination', []),
            Tombstone: {
                'void:uriSpace': SITE_URL,
                'void:uriRegexPattern': `^${SITE_URL.replace(/[.]/g, '\\$&')}(?:authority|instrument|term|obligation|determination)/[a-z0-9-]+\\.json$`,
                crosswalks: []
            }
        }
    };

    const filename = 'obligation-first-naming-profile.jsonld';
    const bytes = Buffer.from(`${JSON.stringify(profile, null, 2)}\n`, 'utf8');
    fs.writeFileSync(path.join(dir, filename), bytes);

    const manifest = [
        `profile-path: /.well-known/${filename}`,
        `profile-version: ${OF_NAMING_PROFILE_VERSION}`,
        `profile-sha256: ${crypto.createHash('sha256').update(bytes).digest('hex')}`,
        `profile-bytes: ${bytes.length}`,
        `adopter: ${SITE_URL}`,
        'spec: obligation-first',
        `spec-version-range: ${OF_SPEC_VERSION_RANGE}`,
        `canonical-url: ${SITE_URL}.well-known/${filename}`,
        ''
    ].join('\n');
    fs.writeFileSync(path.join(dir, 'obligation-first-naming-profile-manifest.txt'), manifest);

    console.log(`  Obligation-First naming profile written at /.well-known/${filename}`);
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// 6. Accessibility post-processing — patch KaC-generated HTML to add
//    proper <main> landmark and make scrollable <pre> keyboard-focusable.
// ---------------------------------------------------------------------------
function patchA11y() {
    function walk(dir, fn) {
        for (const entry of fs.readdirSync(dir)) {
            const p = path.join(dir, entry);
            const st = fs.statSync(p);
            if (st.isDirectory()) walk(p, fn);
            else fn(p);
        }
    }
    let patched = 0;
    walk(DOCS_DIR, (p) => {
        if (!p.endsWith('.html')) return;
        let html = fs.readFileSync(p, 'utf8');
        const orig = html;

        // 1. KaC pages: div#main-content → main#main-content
        html = html.replace(
            /<div(\s+[^>]*?)\sid="main-content"([^>]*)>/,
            '<main$1 id="main-content"$2>'
        );
        if (html !== orig) {
            html = html.replace(/<\/div>(\s*(?:<footer|<\/body))/, '</main>$1');
        }

        // 2. Keyboard-focusable scrollable <pre>
        html = html.replace(/<pre(?![^>]*tabindex)/g, '<pre tabindex="0"');

        // 3. Hand-authored reference/*/index.html: link global stylesheet,
        //    rebrand legacy palette, enforce WCAG link distinguishability.
        const isReference = /\/reference\/[^/]+\/index\.html$/.test(p);
        if (isReference) {
            // Compute depth-to-root for asset link.
            const rel = path.relative(DOCS_DIR, p).split(path.sep);
            const depth = rel.length - 1;
            const up = '../'.repeat(depth);
            // Inject <link> to global stylesheet BEFORE the page's inline <style>
            // so the inline rules win on conflicts (letting us preserve the
            // hand-crafted prose layout) but fonts + colors inherit globally.
            if (!html.includes('assets/styles.css')) {
                html = html.replace(
                    /(\n\s*<style>)/,
                    `\n<link rel="stylesheet" href="${up}assets/styles.css">$1`
                );
            }
            // Rebrand legacy palette to civic navy. Light mode keeps dark link;
            // dark mode needs a light link for WCAG contrast on dark bg.
            html = html.replace(/--accent-bg:\s*#0f3460/g, '--accent-bg: #0f2e5c');
            html = html.replace(
                /(:root\s*\{\s*[^}]*?)--accent:\s*#4fc3f7/,
                '$1--accent: #1e4c8a'
            );
            html = html.replace(
                /(@media\s*\([^)]*prefers-color-scheme:\s*dark[^)]*\)\s*\{\s*:root\s*\{\s*[^}]*?)--accent:\s*#4fc3f7/,
                '$1--accent: #7fb0e8'
            );
            // Any residual #4fc3f7 (cyan) → dark-mode friendly light blue.
            html = html.replace(/#4fc3f7/g, '#7fb0e8');
            // Make the inline dark-mode :root rule respect the .light-mode class
            // so the manual toggle works the same as on generator pages.
            html = html.replace(
                /(@media\s*\([^)]*prefers-color-scheme:\s*dark[^)]*\)\s*\{\s*):root(\s*\{)/,
                '$1:root:not(.light-mode)$2'
            );
            const a11yBlock = `
  /* a11y patch — underline prose links for WCAG 1.4.1 */
  main a, article a, p a, li a, dd a, td a, th a, blockquote a { text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 2px; }
  .crumbs a, nav a, .chip, .views a { text-decoration: none; }
  pre { overflow-x: auto; }`;
            html = html.replace(/(<\/style>)/, a11yBlock + '\n$1');
        }

        if (html !== orig) { fs.writeFileSync(p, html); patched++; }
    });
    console.log(`  Accessibility patches: ${patched} HTML files`);
}

// ---------------------------------------------------------------------------
// 6. Inject footer-nav + tidy footer on every build.js-emitted HTML page.
//    Hand-authored pages already get this via pageShell(); config-driven
//    pages (containers.html, matrix.html, detail bridges…) get it here.
// ---------------------------------------------------------------------------
function patchFooterNav() {
    function walk(dir, fn) {
        for (const entry of fs.readdirSync(dir)) {
            const p = path.join(dir, entry);
            const st = fs.statSync(p);
            if (st.isDirectory()) walk(p, fn);
            else fn(p);
        }
    }
    let patched = 0;
    walk(DOCS_DIR, (p) => {
        if (!p.endsWith('.html')) return;
        let html = fs.readFileSync(p, 'utf8');
        if (html.includes('class="footer-nav"')) return; // already has it

        // Compute depth to repo root.
        const rel = path.relative(DOCS_DIR, p).split(path.sep);
        const depth = Math.max(0, rel.length - 1);
        const relRoot = '../'.repeat(depth);

        const footerNav = renderFooterNav(relRoot);
        const siteFooter = renderSiteFooter(relRoot);

        // Replace the KaC generator footer with ours (if present).
        const genericFooterRe = /<footer[^>]*>[\s\S]*?<\/footer>/;
        if (genericFooterRe.test(html)) {
            html = html.replace(genericFooterRe, `${footerNav}\n${siteFooter}`);
            fs.writeFileSync(p, html);
            patched++;
        }
    });
    console.log(`  Footer navigation patched: ${patched} pages`);
}

console.log('PubLedge build extras:');
copyReferenceHtml();
const templates = renderTemplates();
copyStatics();
renameFeed();
extendDiscovery(templates);
splitSitemap();
emitAdditionalFeeds();
writeRecordSchema();
writeMcpDiscovery();
writeNamingProfile();
patchA11y();
patchFooterNav();
console.log('PubLedge extras complete.');

const fs = require('fs');
const path = require('path');
const matter = require('gray-matter');
const { marked } = require('marked');

// Custom Math Extension for Marked
const mathExtension = {
    name: 'math',
    level: 'inline',
    start(src) { return src.indexOf('$'); },
    tokenizer(src, tokens) {
        const blockMatch = /^\$\$([\s\S]+?)\$\$/.exec(src);
        if (blockMatch) {
            return {
                type: 'math',
                raw: blockMatch[0],
                text: blockMatch[1].trim(),
                displayMode: true
            };
        }
        const inlineMatch = /^\$([^$\n]+)\$/.exec(src);
        if (inlineMatch) {
            return {
                type: 'math',
                raw: inlineMatch[0],
                text: inlineMatch[1].trim(),
                displayMode: false
            };
        }
    },
    renderer(token) {
        return token.displayMode ? `\\[ ${token.text} \\]` : `\\( ${token.text} \\)`;
    }
};
marked.use({ extensions: [mathExtension] });

// Custom renderer to add IDs to headings for anchor links
const renderer = new marked.Renderer();
renderer.heading = function ({ text, depth }) {
    const slug = text
        .toLowerCase()
        .replace(/<[^>]*>/g, '')     // strip HTML tags
        .replace(/[^\w\s-]/g, '')    // remove special characters
        .replace(/\s+/g, '-')        // spaces to hyphens
        .replace(/-+/g, '-')         // collapse multiple hyphens
        .trim();
    return `<h${depth} id="${slug}">${text}</h${depth}>\n`;
};
// Local SVG and GIF diagrams get a generated dark twin (see darkSvg / darkGif);
// CSS shows the one matching the current theme.
renderer.image = function ({ href, title, text }) {
    const titleAttr = title ? ` title="${title}"` : '';
    let img = `<img src="${href}" alt="${text}"${titleAttr}>`;
        if (/^(\.\.\/)*assets\/.*\.(svg|gif)$/.test(href)) {
            const darkHref = href.replace(/\.(svg|gif)$/, '.dark.$1');
            img = `<img src="${href}" alt="${text}"${titleAttr} class="img-light" loading="lazy">` +
                `<img src="${darkHref}" alt="${text}"${titleAttr} class="img-dark" loading="lazy">`;
        }
        if (title) {
            return `<figure>${img}<figcaption>${title}</figcaption></figure>\n`;
        }
        return `${img}\n`;
    };
    // An italic line on its own, or right under an image, is a caption:
    //   *Table 1: ...*   or   ![alt](src)\n*Caption*
    renderer.paragraph = function ({ tokens }) {
        const parts = tokens.filter(t => !(t.type === 'text' && !t.raw.trim()));
        const last = parts[parts.length - 1];
        const isCaption = last && last.type === 'em' &&
            parts.slice(0, -1).every(t => t.type === 'image');
        if (!isCaption) {
            return `<p>${this.parser.parseInline(tokens)}</p>\n`;
        }
        const images = this.parser.parseInline(parts.slice(0, -1));
        return `${images}<p class="caption">${this.parser.parseInline([last])}</p>\n`;
    };
    marked.setOptions({ renderer });

    // ========================================
    // Configuration
    // ========================================
    const SITE_URL = 'https://alexgherghe.com';
    const SITE_NAME = 'Alexandru Gherghe';
    const AUTHOR_NAME = 'Alexandru Gherghe';

    const POSTS_DIR = path.join(__dirname, 'posts');
    const TEMPLATES_DIR = path.join(__dirname, 'templates');
    const DIST_DIR = path.join(__dirname, 'dist');
    const CSS_DIR = path.join(__dirname, 'css');
    const JS_DIR = path.join(__dirname, 'js');
    const ASSETS_DIR = path.join(__dirname, 'assets');

    // Topics are the broad subjects posts are browsed by. A post's tags list
    // its topics first (primary topic first), then specific subject tags.
    const TOPICS = [
        { id: 'ai', label: 'AI' },
        { id: 'security', label: 'Security' },
        { id: 'engineering', label: 'Engineering' },
        { id: 'systems', label: 'Systems' },
        { id: 'networking', label: 'Networking' },
        { id: 'databases', label: 'Databases' }
    ];
    const FALLBACK_TOPIC = 'engineering';
    const HOME_POST_LIMIT = 9;

    // ========================================
    // Utilities
    // ========================================

    /** Read a template file */
    function readTemplate(name) {
        return fs.readFileSync(path.join(TEMPLATES_DIR, name), 'utf-8');
    }

    /** Estimate reading time in minutes */
    function readingTime(text) {
        const wordsPerMinute = 200;
        const words = text.trim().split(/\s+/).length;
        return Math.max(1, Math.ceil(words / wordsPerMinute));
    }

    /** Escape special characters for HTML attributes and meta tags */
    function escapeHtml(str) {
        if (!str) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    }

    /** Parse date into consistent ISO YYYY-MM-DD and formatted string */
    function parseDate(date) {
        if (!date) return { iso: '', formatted: '' };
        if (typeof date === 'string') {
            const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);
            if (match) {
                const year = parseInt(match[1], 10);
                const month = parseInt(match[2], 10) - 1;
                const day = parseInt(match[3], 10);
                const d = new Date(Date.UTC(year, month, day));
                return {
                    iso: `${match[1]}-${match[2]}-${match[3]}`,
                    formatted: d.toLocaleDateString('en-US', {
                        timeZone: 'UTC',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                    })
                };
            }
        }
        const d = new Date(date);
        if (!isNaN(d.getTime())) {
            const iso = d.toISOString().split('T')[0];
            return {
                iso,
                formatted: d.toLocaleDateString('en-US', {
                    timeZone: 'UTC',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                })
            };
        }
        return { iso: '', formatted: '' };
    }

    /** Format a date as "Month DD, YYYY" (fallback) */
    function formatDate(date) {
        return parseDate(date).formatted;
    }

    /** Extract first image URL from raw markdown */
    function extractFirstImage(rawContent) {
        const imgMatch = /!\[.*?\]\(([^)\s]+)(?:\s+["'].*?["'])?\)/.exec(rawContent);
        if (!imgMatch) return null;
        let imgPath = imgMatch[1].trim();
        if (imgPath.startsWith('http://') || imgPath.startsWith('https://')) {
            return imgPath;
        }
        while (imgPath.startsWith('../') || imgPath.startsWith('./')) {
            imgPath = imgPath.replace(/^\.\.?\//, '');
        }
        if (imgPath.startsWith('/')) {
            imgPath = imgPath.slice(1);
        }
        return `${SITE_URL}/${imgPath}`;
    }

    /** Generate Open Graph and Twitter Card tags */
    function generateMetaTags({ title, description, url, type = 'website', image, post }) {
        const lines = [
            `<!-- Open Graph / Facebook -->`,
            `<meta property="og:type" content="${type}">`,
            `<meta property="og:url" content="${url}">`,
            `<meta property="og:title" content="${escapeHtml(title)}">`,
            `<meta property="og:description" content="${escapeHtml(description)}">`,
            `<meta property="og:site_name" content="${SITE_NAME}">`
        ];

        if (image) {
            lines.push(`<meta property="og:image" content="${image}">`);
        }

        if (post) {
            if (post.dateIso) {
                lines.push(`<meta property="article:published_time" content="${post.dateIso}">`);
            }
            lines.push(`<meta property="article:author" content="${AUTHOR_NAME}">`);
            if (post.tags && Array.isArray(post.tags)) {
                for (const tag of post.tags) {
                    lines.push(`<meta property="article:tag" content="${escapeHtml(tag)}">`);
                }
            }
        }

        lines.push(`\n  <!-- Twitter -->`);
        lines.push(`<meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}">`);
        lines.push(`<meta name="twitter:title" content="${escapeHtml(title)}">`);
        lines.push(`<meta name="twitter:description" content="${escapeHtml(description)}">`);
        if (image) {
            lines.push(`<meta name="twitter:image" content="${image}">`);
        }

        return lines.join('\n  ');
    }

    /** Structured Data JSON-LD for Home */
    function homeJsonLd() {
        const data = {
            '@context': 'https://schema.org',
            '@graph': [
                {
                    '@type': 'WebSite',
                    '@id': `${SITE_URL}/#website`,
                    'url': `${SITE_URL}/`,
                    'name': SITE_NAME,
                    'description': 'Alexandru Gherghe — Software Engineer. Blog, tutorials, and articles about software engineering and AI.',
                    'publisher': {
                        '@id': `${SITE_URL}/#person`
                    }
                },
                {
                    '@type': 'Person',
                    '@id': `${SITE_URL}/#person`,
                    'name': AUTHOR_NAME,
                    'url': `${SITE_URL}/`,
                    'jobTitle': 'Software Engineer',
                    'sameAs': [
                        'https://github.com/AlexGherghe',
                        'https://www.linkedin.com/in/alexandru-lucian-gherghe/'
                    ]
                }
            ]
        };
        return `<script type="application/ld+json">\n  ${JSON.stringify(data, null, 2).replace(/\n/g, '\n  ')}\n  </script>`;
    }

    /** Structured Data JSON-LD for Blog */
    function blogJsonLd() {
        const data = {
            '@context': 'https://schema.org',
            '@type': 'CollectionPage',
            'name': `Blog — ${SITE_NAME}`,
            'url': `${SITE_URL}/blog.html`,
            'description': 'Articles, tutorials, and deep dives into software engineering by Alexandru Gherghe.',
            'author': {
                '@type': 'Person',
                'name': AUTHOR_NAME,
                'url': `${SITE_URL}/`
            }
        };
        return `<script type="application/ld+json">\n  ${JSON.stringify(data, null, 2).replace(/\n/g, '\n  ')}\n  </script>`;
    }

    /** Structured Data JSON-LD for an Article */
    function articleJsonLd(post) {
        const data = {
            '@context': 'https://schema.org',
            '@type': 'BlogPosting',
            'headline': post.title,
            'description': post.excerpt,
            'author': {
                '@type': 'Person',
                'name': AUTHOR_NAME,
                'url': `${SITE_URL}/`
            },
            'publisher': {
                '@type': 'Person',
                'name': AUTHOR_NAME,
                'url': `${SITE_URL}/`
            },
            'datePublished': post.dateIso,
            'dateModified': post.dateIso,
            'mainEntityOfPage': {
                '@type': 'WebPage',
                '@id': `${SITE_URL}/articles/${post.slug}.html`
            }
        };
        if (post.tags && post.tags.length > 0) {
            data.keywords = post.tags;
        }
        if (post.image) {
            data.image = post.image;
        }
        return `<script type="application/ld+json">\n  ${JSON.stringify(data, null, 2).replace(/\n/g, '\n  ')}\n  </script>`;
    }

    /** Generate XML Sitemap */
    function generateSitemap(posts) {
        const urls = [
            `  <url>\n    <loc>${SITE_URL}/</loc>\n    <changefreq>weekly</changefreq>\n    <priority>1.0</priority>\n  </url>`,
            `  <url>\n    <loc>${SITE_URL}/blog.html</loc>\n    <changefreq>daily</changefreq>\n    <priority>0.9</priority>\n  </url>`
        ];

        for (const post of posts) {
            const lastmod = post.dateIso ? `\n    <lastmod>${post.dateIso}</lastmod>` : '';
            urls.push(`  <url>\n    <loc>${SITE_URL}/articles/${post.slug}.html</loc>${lastmod}\n    <changefreq>monthly</changefreq>\n    <priority>0.8</priority>\n  </url>`);
        }

        return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
    }

    /** Generate robots.txt */
    function generateRobotsTxt() {
        return `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`;
    }

    /** Map a post's tags to topic ids, primary topic first */
    function topicsFor(tags) {
        const ids = [];
        for (const tag of tags) {
            const topic = TOPICS.find(t => t.label === tag);
            if (topic && !ids.includes(topic.id)) ids.push(topic.id);
        }
        return ids.length ? ids : [FALLBACK_TOPIC];
    }

    function topicLabel(id) {
        return TOPICS.find(t => t.id === id).label;
    }

    /** Format a date as "Oct 24, 2026" for compact meta lines */
    function shortDate(iso) {
        if (!iso) return '';
        const [y, m, d] = iso.split('-').map(Number);
        return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', {
            timeZone: 'UTC', year: 'numeric', month: 'short', day: 'numeric'
        });
    }

    /** Generate a slug from the markdown filename */
    function slug(filename) {
        return filename
            .replace(/^\d{4}-\d{2}-\d{2}-/, '') // Remove date prefix
            .replace(/\.md$/, '');               // Remove extension
    }

    /** Copy a directory recursively */
    function copyDir(src, dest) {
        if (!fs.existsSync(src)) return;
        fs.mkdirSync(dest, { recursive: true });
        for (const entry of fs.readdirSync(src)) {
            const srcPath = path.join(src, entry);
            const destPath = path.join(dest, entry);
            if (fs.statSync(srcPath).isDirectory()) {
                copyDir(srcPath, destPath);
            } else {
                fs.copyFileSync(srcPath, destPath);
            }
        }
    }

    // ========================================
    // Dark-mode SVG diagrams
    // ========================================
    // Diagrams are drawn for a white page. For dark mode every hex color is
    // remapped: neutrals swap ends of a ramp between the dark card background
    // and the light text color, pale fills become dark tints of the same hue,
    // and saturated strokes/text are lightened so they stay readable.
    // <mask> contents are left alone: there white/black mean show/hide.
    const DARK_SVG_BG = [0x17, 0x1a, 0x20];   // --bg-card (dark)
    const DARK_SVG_FG = [0xec, 0xee, 0xf2];   // --text-primary (dark)

    function rgbToHsl([r, g, b]) {
        r /= 255; g /= 255; b /= 255;
        const max = Math.max(r, g, b), min = Math.min(r, g, b);
        const l = (max + min) / 2;
        if (max === min) return [0, 0, l];
        const d = max - min;
        const sat = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        let h;
        if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
        else if (max === g) h = (b - r) / d + 2;
        else h = (r - g) / d + 4;
        return [h / 6, sat, l];
    }

    function hslToRgb([h, sat, l]) {
        if (sat === 0) return [l, l, l].map(v => Math.round(v * 255));
        const hue = (p, q, t) => {
            if (t < 0) t += 1;
            if (t > 1) t -= 1;
            if (t < 1 / 6) return p + (q - p) * 6 * t;
            if (t < 1 / 2) return q;
            if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
            return p;
        };
        const q = l < 0.5 ? l * (1 + sat) : l + sat - l * sat;
        const p = 2 * l - q;
        return [hue(p, q, h + 1 / 3), hue(p, q, h), hue(p, q, h - 1 / 3)].map(v => Math.round(v * 255));
    }

        function darkRgb(rgb) {
            const [hue, sat, l] = rgbToHsl(rgb);
            const chroma = (Math.max(...rgb) - Math.min(...rgb)) / 255;
            if (chroma < 0.08) {
                // white -> card background, black -> text color
                return DARK_SVG_BG.map((bg, i) => Math.round(bg + (DARK_SVG_FG[i] - bg) * (1 - l)));
            } else if (l >= 0.75) {
                return hslToRgb([hue, Math.min(sat, 0.35), 0.15 + (1 - l) * 0.3]);
            } else {
                return hslToRgb([hue, Math.min(sat, 0.8), 0.6 + l * 0.2]);
            }
        }

        function darkColor(hex) {
            let h = hex.slice(1);
            if (h.length === 3) h = h.split('').map(c => c + c).join('');
            const rgb = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
            const out = darkRgb(rgb);
            return '#' + out.map(v => v.toString(16).padStart(2, '0')).join('');
        }

        function darkGif(buf) {
            const out = Buffer.from(buf);
            const remapPalette = (offset, count) => {
                for (let i = 0; i < count; i++) {
                    const idx = offset + i * 3;
                    const [r, g, b] = darkRgb([out[idx], out[idx + 1], out[idx + 2]]);
                    out[idx] = r;
                    out[idx + 1] = g;
                    out[idx + 2] = b;
                }
            };
            const packed = out[10];
            let pos = 13;
            if (packed & 0x80) {
                const gctSize = 1 << ((packed & 0x07) + 1);
                remapPalette(pos, gctSize);
                pos += 3 * gctSize;
            }
            while (pos < out.length) {
                const b = out[pos];
                if (b === 0x21) {
                    pos += 2;
                    while (pos < out.length && out[pos] !== 0) pos += 1 + out[pos];
                    pos += 1;
                } else if (b === 0x2C) {
                    const ipacked = out[pos + 9];
                    pos += 10;
                    if (ipacked & 0x80) {
                        const lctSize = 1 << ((ipacked & 0x07) + 1);
                        remapPalette(pos, lctSize);
                        pos += 3 * lctSize;
                    }
                    pos += 1; // LZW min code size
                    while (pos < out.length && out[pos] !== 0) pos += 1 + out[pos];
                    pos += 1;
                } else {
                    break;
                }
            }
            return out;
        }

        function darkSvg(svg) {
            return svg
                .split(/(<mask[\s\S]*?<\/mask>)/)
                .map(part => part.startsWith('<mask')
                    ? part
                    : part.replace(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g, darkColor))
                .join('');
        }

        /** Write a .dark.svg / .dark.gif next to every SVG and GIF under dir */
        function writeDarkSvgs(dir) {
            if (!fs.existsSync(dir)) return;
            for (const entry of fs.readdirSync(dir)) {
                const full = path.join(dir, entry);
                if (fs.statSync(full).isDirectory()) {
                    writeDarkSvgs(full);
                } else if (entry.endsWith('.svg') && !entry.endsWith('.dark.svg')) {
                    const dark = darkSvg(fs.readFileSync(full, 'utf-8'));
                    fs.writeFileSync(full.replace(/\.svg$/, '.dark.svg'), dark);
                } else if (entry.endsWith('.gif') && !entry.endsWith('.dark.gif')) {
                    const dark = darkGif(fs.readFileSync(full));
                    fs.writeFileSync(full.replace(/\.gif$/, '.dark.gif'), dark);
                }
            }
        }

        /** Wrap content with the base template */
        function wrapInBase(content, options = {}) {
            const base = readTemplate('base.html');
            const cacheBust = Date.now().toString(36);
            return base
                .replace(/\{\{title\}\}/g, options.title || 'Alexandru Gherghe')
                .replace(/\{\{meta_description\}\}/g, options.description || 'Alexandru Gherghe — Software Engineer. Blog, tutorials, and articles about software engineering and AI.')
                .replace(/\{\{canonical_url\}\}/g, options.canonicalUrl || `${SITE_URL}/`)
                .replace(/\{\{og_meta\}\}/g, options.ogMeta || '')
                .replace(/\{\{structured_data\}\}/g, options.structuredData || '')
                .replace(/\{\{root\}\}/g, options.root || '')
                .replace(/\{\{head_extra\}\}/g, options.headExtra || '')
                .replace(/\{\{cache_bust\}\}/g, cacheBust)
                .replace(/\{\{nav_home_active\}\}/g, options.activeNav === 'home' ? 'active' : '')
                .replace(/\{\{nav_blog_active\}\}/g, options.activeNav === 'blog' ? 'active' : '')
                .replace(/\{\{content\}\}/g, () => content);
        }

        // ========================================
        // Post-process code blocks
        // ========================================
        const COPY_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>`;
        const CHECK_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;
        const CHEVRON_ICON = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>`;

        // ========================================
        // Generate Table of Contents HTML
        // ========================================
        // Desktop: a sticky "On this page" column beside the article.
        // Mobile: a collapsible "In this article" panel above the body.
        function generateTOC(htmlContent) {
            const headingRegex = /<h([23]) id="([^"]+)">([\s\S]*?)<\/h[23]>/g;
            const headings = [];
            let match;

            while ((match = headingRegex.exec(htmlContent)) !== null) {
                headings.push({
                    level: parseInt(match[1]),
                    id: match[2],
                    text: match[3].replace(/<[^>]*>/g, '') // Strip any inner HTML tags
                });
            }

            if (headings.length < 2) return ''; // Don't show TOC for very short articles

            const sections = headings.filter(h => h.level === 2).length || headings.length;
            const tocItems = headings.map(h => {
                const indent = h.level === 3 ? ' toc__link--sub' : '';
                return `<li><a href="#${h.id}" class="toc__link${indent}" data-target="${h.id}">${h.text}</a></li>`;
            }).join('\n            ');

            return `
    <!-- Table of Contents -->
    <nav class="toc" id="toc" aria-label="Table of contents">
        <button class="toc__toggle" id="toc-toggle" aria-expanded="false" aria-controls="toc-list">
            <span class="toc__title">In this article · ${sections} sections</span>
            <span class="toc__toggle-label">Show</span>
        </button>
        <p class="toc__heading">On this page</p>
        <ol class="toc__list" id="toc-list">
            ${tocItems}
        </ol>
    </nav>`;
        }

        function postProcessCodeBlocks(html) {
            // Match entire <pre><code class="language-xxx">...content...</code></pre> blocks
            // Using [\s\S]*? for non-greedy match across newlines
            return html.replace(
                /<pre><code class="language-(\w+)">([\s\S]*?)<\/code><\/pre>/g,
                (match, lang, content) => {
                    if (lang === 'mermaid') {
                        const decoded = content.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&quot;/g, '"');
                        return `<div class="mermaid">\n${decoded}\n</div>`;
                    }
                    const displayLang = lang.charAt(0).toUpperCase() + lang.slice(1);
                    return `<div class="code-block" data-lang="${lang}">
  <div class="code-block__header">
    <span class="code-block__lang">${displayLang}</span>
    <button class="code-block__copy" aria-label="Copy code">
      <span class="code-block__copy-icon">${COPY_ICON}</span>
      <span class="code-block__copy-check">${CHECK_ICON}</span>
      <span class="code-block__copy-text">Copy</span>
    </button>
  </div>
  <div class="code-block__body">
    <pre class="line-numbers"><code class="language-${lang}">${content}</code></pre>
  </div>
  <button class="code-block__expand" aria-label="Expand code">
    <span>Show more</span>
    ${CHEVRON_ICON}
  </button>
</div>`;
                }
            );
        }

        // ========================================
        // Parse all posts
        // ========================================
        function parsePosts() {
            if (!fs.existsSync(POSTS_DIR)) return [];

            const files = fs.readdirSync(POSTS_DIR)
                .filter(f => f.endsWith('.md'))
                .sort()
                .reverse(); // Newest first

            return files.map(file => {
                const raw = fs.readFileSync(path.join(POSTS_DIR, file), 'utf-8');
                const { data, content } = matter(raw);
                const htmlContent = postProcessCodeBlocks(marked(content));
                const dateInfo = parseDate(data.date);
                const topics = topicsFor(data.tags || []);

                return {
                    topic: topics[0],
                    topics,
                    title: data.title || 'Untitled',
                    date: data.date,
                    dateIso: dateInfo.iso,
                    dateFormatted: dateInfo.formatted,
                    tags: data.tags || [],
                    excerpt: data.excerpt || '',
                    image: extractFirstImage(content),
                    slug: slug(file),
                    content: htmlContent,
                    readingTime: readingTime(content)
                };
            });
        }

        // ========================================
        // Generate a post card HTML
        // ========================================
        function postCard(post, root = '', { hidden = false } = {}) {
            return `
    <a href="${root}articles/${post.slug}.html" class="post-card topic--${post.topic}" data-topic="${post.topic}" data-topics="${post.topics.join(' ')}"${hidden ? ' hidden' : ''}>
      <span class="post-card__topic"><span class="topic-dot" aria-hidden="true"></span><span class="post-card__topic-label">${topicLabel(post.topic)}</span></span>
      <h3 class="post-card__title">${post.title}</h3>
      <p class="post-card__excerpt">${post.excerpt}</p>
      <span class="post-card__meta"><time datetime="${post.dateIso}">${shortDate(post.dateIso)}</time> · ${post.readingTime} min</span>
    </a>
  `;
        }

        /** Topic filter chips; hidden until main.js wires them up */
        function topicFilter(posts) {
            const chip = (id, label, count, pressed) => `
      <button type="button" class="topic-chip topic--${id}" data-topic="${id}" data-label="${label}" aria-pressed="${pressed}">
        ${id === 'all' ? '' : '<span class="topic-dot" aria-hidden="true"></span>'}${label}
        <span class="topic-chip__count">${count}</span>
      </button>`;
            const chips = [chip('all', 'All', posts.length, true)];
            for (const topic of TOPICS) {
                const count = posts.filter(p => p.topics.includes(topic.id)).length;
                if (count) chips.push(chip(topic.id, topic.label, count, false));
            }
            return `<div class="topic-filter" role="group" aria-label="Filter by topic" hidden>${chips.join('')}
    </div>`;
        }

        /** "More in <topic>" links at the end of an article */
        function relatedPosts(post, posts) {
            const related = posts
                .filter(p => p.slug !== post.slug && p.topics.includes(post.topic))
                .slice(0, 3);
            if (!related.length) return '';

            const items = related.map(p => `
        <a href="${p.slug}.html" class="related__card">
          <span class="related__title">${p.title}</span>
          <span class="related__meta">${p.readingTime} min</span>
        </a>`).join('');

            return `
    <section class="related topic--${post.topic}" aria-labelledby="related-title">
      <h2 class="related__heading" id="related-title">More in <span class="topic-text">${topicLabel(post.topic)}</span></h2>
      <div class="related__grid">${items}
      </div>
    </section>`;
        }

        // ========================================
        // Build pages
        // ========================================
        function build() {
            console.log('🔨 Building site...\n');

            // Clean & create dist
            if (fs.existsSync(DIST_DIR)) {
                fs.rmSync(DIST_DIR, { recursive: true });
            }
            fs.mkdirSync(DIST_DIR, { recursive: true });
            fs.mkdirSync(path.join(DIST_DIR, 'articles'), { recursive: true });

            // Copy static assets
            copyDir(CSS_DIR, path.join(DIST_DIR, 'css'));
            copyDir(JS_DIR, path.join(DIST_DIR, 'js'));
            copyDir(ASSETS_DIR, path.join(DIST_DIR, 'assets'));
            writeDarkSvgs(path.join(DIST_DIR, 'assets'));

            // Parse posts
            const posts = parsePosts();
            console.log(`📝 Found ${posts.length} post(s)`);

            // Generate post cards HTML
            // The home page renders every card so the topic filter can reach older
            // posts, but only the newest few are visible until a topic is picked.
            const allPostCards = posts.map(p => postCard(p)).join('\n');
            const homePostCards = posts
                .map((p, i) => postCard(p, '', { hidden: i >= HOME_POST_LIMIT }))
                .join('\n');
            const filterHtml = topicFilter(posts);

            // --- Home page ---
            const homeCanonical = `${SITE_URL}/`;
            const homeTitle = 'Alexandru Gherghe — Software Engineer';
            const homeDesc = 'Alexandru Gherghe — Software Engineer. Blog, tutorials, and articles about software engineering and AI.';
            const homeTemplate = readTemplate('home.html');
            const homeContent = homeTemplate
                .replace('{{filter}}', () => filterHtml)
                .replace('{{posts}}', () => homePostCards)
                .replace('{{limit}}', HOME_POST_LIMIT)
                .replace(/\{\{post_count\}\}/g, posts.length);
            const homePage = wrapInBase(homeContent, {
                title: homeTitle,
                description: homeDesc,
                canonicalUrl: homeCanonical,
                ogMeta: generateMetaTags({
                    title: homeTitle,
                    description: homeDesc,
                    url: homeCanonical,
                    type: 'website'
                }),
                structuredData: homeJsonLd(),
                root: '',
                activeNav: 'home'
            });
            fs.writeFileSync(path.join(DIST_DIR, 'index.html'), homePage);
            console.log('✅ index.html');

            // --- Blog page ---
            const blogCanonical = `${SITE_URL}/blog.html`;
            const blogTitle = 'Blog — Alexandru Gherghe';
            const blogDesc = 'Articles, tutorials, and deep dives into software engineering by Alexandru Gherghe.';
            const blogTemplate = readTemplate('blog.html');
            const blogContent = blogTemplate
                .replace('{{filter}}', () => filterHtml)
                .replace('{{posts}}', () => allPostCards)
                .replace(/\{\{post_count\}\}/g, posts.length);
            const blogPage = wrapInBase(blogContent, {
                title: blogTitle,
                description: blogDesc,
                canonicalUrl: blogCanonical,
                ogMeta: generateMetaTags({
                    title: blogTitle,
                    description: blogDesc,
                    url: blogCanonical,
                    type: 'website'
                }),
                structuredData: blogJsonLd(),
                root: '',
                activeNav: 'blog'
            });
            fs.writeFileSync(path.join(DIST_DIR, 'blog.html'), blogPage);
            console.log('✅ blog.html');

            // --- Article pages ---
            const articleTemplate = readTemplate('article.html');

            // Prism.js CDN for syntax highlighting
            const prismHead = `
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/themes/prism-tomorrow.min.css">
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/plugins/line-numbers/prism-line-numbers.min.css">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.8/dist/katex.min.css">
  <script defer src="https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/prism.min.js"></script>
  <script defer src="https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/plugins/line-numbers/prism-line-numbers.min.js"></script>
  <script defer src="https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/components/prism-python.min.js"></script>
  <script defer src="https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/components/prism-json.min.js"></script>
  <script defer src="https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/components/prism-java.min.js"></script>
  <script defer src="https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/components/prism-javascript.min.js"></script>
  <script defer src="https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/components/prism-bash.min.js"></script>
  <script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.8/dist/katex.min.js"></script>
  <script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.8/dist/contrib/auto-render.min.js" onload="renderMathInElement(document.body);"></script>
  <script type="module">
    import mermaid from 'https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.esm.min.mjs';
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    mermaid.initialize({
      startOnLoad: true,
      theme: isLight ? 'default' : 'dark',
      themeVariables: isLight ? {
        fontFamily: "'Inter', sans-serif"
      } : {
        fontFamily: "'Inter', sans-serif",
        darkMode: true,
        background: '#171A20',
        mainBkg: '#1C2027',
        textColor: '#ECEEF2',
        lineColor: '#7FA6FF',
        primaryColor: '#1C2027',
        primaryTextColor: '#f8fafc',
        primaryBorderColor: '#7FA6FF',
        secondaryColor: '#1C2027',
        secondaryTextColor: '#f8fafc',
        secondaryBorderColor: '#7FA6FF',
        tertiaryColor: '#13161B',
        tertiaryTextColor: '#cbd5e1',
        tertiaryBorderColor: '#2E333D',
        actorBkg: '#1C2027',
        actorBorder: '#7FA6FF',
        actorTextColor: '#f8fafc',
        actorLineColor: '#8E94A0',
        signalColor: '#A9C3FF',
        signalTextColor: '#e2e8f0',
        labelBoxBkgColor: '#1C2027',
        labelBoxBorderColor: '#7FA6FF',
        labelTextColor: '#f8fafc',
        noteBkgColor: '#1C2027',
        noteTextColor: '#A9C3FF',
        noteBorderColor: '#7FA6FF',
        activationBkgColor: '#1C2027',
        activationBorderColor: '#7FA6FF',
        sequenceNumberColor: '#0F1115'
      }
    });
  </script>`;

            for (const post of posts) {
                // Generate TOC from post content
                const tocHtml = generateTOC(post.content);

                const articleContent = articleTemplate
                    .replace(/\{\{root\}\}/g, '../')
                    .replace(/\{\{topic\}\}/g, post.topic)
                    .replace('{{topic_label}}', topicLabel(post.topic))
                    .replace('{{title}}', post.title)
                    .replace('{{date_iso}}', post.dateIso)
                    .replace('{{date}}', shortDate(post.dateIso))
                    .replace('{{reading_time}}', post.readingTime)
                    .replace('{{tags}}', post.tags.join(', '))
                    .replace('{{layout_class}}', tocHtml ? '' : ' article-layout--no-toc')
                    .replace('{{toc}}', () => tocHtml)
                    .replace('{{content}}', () => post.content)
                    .replace('{{related}}', () => relatedPosts(post, posts));

                const articleCanonical = `${SITE_URL}/articles/${post.slug}.html`;
                const articleTitle = `${post.title} — Alexandru Gherghe`;
                const articleDesc = post.excerpt;

                const articlePage = wrapInBase(articleContent, {
                    title: articleTitle,
                    description: articleDesc,
                    canonicalUrl: articleCanonical,
                    ogMeta: generateMetaTags({
                        title: articleTitle,
                        description: articleDesc,
                        url: articleCanonical,
                        type: 'article',
                        image: post.image,
                        post
                    }),
                    structuredData: articleJsonLd(post),
                    root: '../',
                    headExtra: prismHead,
                    activeNav: 'blog'
                });

                const outPath = path.join(DIST_DIR, 'articles', `${post.slug}.html`);
                fs.writeFileSync(outPath, articlePage);
                console.log(`✅ articles/${post.slug}.html`);
            }

            // --- Sitemap ---
            const sitemapContent = generateSitemap(posts);
            fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), sitemapContent);
            console.log('✅ sitemap.xml');

            // --- Robots.txt ---
            const robotsContent = generateRobotsTxt();
            fs.writeFileSync(path.join(DIST_DIR, 'robots.txt'), robotsContent);
            console.log('✅ robots.txt');

            // --- CNAME for GitHub Pages ---
            fs.writeFileSync(path.join(DIST_DIR, 'CNAME'), 'alexgherghe.com\n');
            console.log('✅ CNAME');

            console.log('\n🚀 Build complete! Output in dist/');
        }

        // Run
        build();


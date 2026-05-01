/**
 * Parser Service
 *
 * Uses Cheerio to extract structured opportunity data from raw HTML.
 * Supports multiple scraper types via a strategy pattern – each source
 * can specify its own parsing logic based on the scraperType field.
 */

const cheerio = require('cheerio');
const logger = require('../middleware/logger');

const OPPORTUNITY_KEYWORDS = [
  'admit card',
  'answer key',
  'application',
  'apply',
  'corrigendum',
  'exam',
  'examination',
  'interview',
  'job',
  'latest news',
  'merit list',
  'notification',
  'notice',
  'post',
  'recruitment',
  'result',
  'vacancy',
];

function normalizeText(value) {
  return (value || '').replace(/\s+/g, ' ').trim();
}

function isValidHref(href) {
  if (!href) return false;
  const lower = href.toLowerCase().trim();
  return !(
    lower.startsWith('#') ||
    lower.startsWith('javascript:') ||
    lower.startsWith('mailto:') ||
    lower.startsWith('tel:')
  );
}

function extractDate(text) {
  const normalized = normalizeText(text);
  if (!normalized) return null;

  const patterns = [
    /\b\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}\b/,
    /\b\d{4}[\/\-]\d{1,2}[\/\-]\d{1,2}\b/,
    /\b\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4}\b/,
    /\b[A-Za-z]{3,9}\s+\d{1,2},\s*\d{4}\b/,
  ];

  for (const pattern of patterns) {
    const match = normalized.match(pattern);
    if (match) return match[0];
  }

  return null;
}

function isLikelyOpportunity(title, href = '', context = '') {
  const t = normalizeText(title).toLowerCase();
  if (!t || t.length < 8) return false;

  const noiseTitles = new Set([
    'home',
    'contact',
    'contact us',
    'about',
    'about us',
    'login',
    'register',
    'read more',
    'view more',
    'next',
    'previous',
  ]);
  if (noiseTitles.has(t)) return false;

  const blob = `${t} ${normalizeText(href).toLowerCase()} ${normalizeText(context).toLowerCase()}`;
  const hasKeyword = OPPORTUNITY_KEYWORDS.some((keyword) => blob.includes(keyword));
  const hasYear = /\b20\d{2}\b/.test(blob);
  const hasRelevantFile = /\.pdf(\?|$)/i.test(href);

  return hasKeyword || hasYear || hasRelevantFile;
}

function dedupeOpportunities(opportunities) {
  const seen = new Set();
  const unique = [];

  for (const opp of opportunities) {
    const key = `${normalizeText(opp.title).toLowerCase()}|${normalizeText(opp.link).toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(opp);
  }

  return unique;
}

function extractFromAnchors($, selector) {
  const opportunities = [];

  $(selector).each((_, el) => {
    const $anchor = $(el);
    const href = $anchor.attr('href') || '';
    if (!isValidHref(href)) return;

    const title = normalizeText($anchor.text() || $anchor.attr('title'));
    const $container = $anchor.closest('tr, li, article, .views-row, .card, .entry, .post');
    const contextText = normalizeText(($container.length ? $container.text() : $anchor.parent().text()) || '');
    const date = extractDate(contextText);

    if (!isLikelyOpportunity(title, href, contextText)) return;

    opportunities.push({
      title,
      link: href,
      date,
    });
  });

  return dedupeOpportunities(opportunities);
}

/**
 * Parser strategies indexed by scraperType.
 *
 * Each strategy is a function that receives a Cheerio instance ($)
 * and returns an array of extracted opportunity objects.
 *
 * To add a new source type, register a new strategy here.
 */
const parserStrategies = {
  /**
   * Generic parser – works on pages with a list/table of links.
   * Extracts anchor tags within common listing containers.
   */
  generic: ($) => {
    const selectors = [
      'table a',
      'ul.listing a',
      'ul li a',
      '.content-area a',
      '.content a',
      '.main-content a',
      '.view-content a',
      '#content a',
      '.list-group-item a',
      'div.post a, div.entry a',
      'main a',
      'article a',
    ];

    for (const selector of selectors) {
      const opportunities = extractFromAnchors($, selector);
      if (opportunities.length > 0) return opportunities;
    }

    return extractFromAnchors($, 'a[href]');
  },

  /**
   * UPSC-style parser – targets the official UPSC website structure.
   * Typically has a table with notification details.
   */
  upsc: ($) => {
    const opportunities = [];

    // UPSC uses tables to list notifications
    $('table tr').each((index, row) => {
      // Skip header row
      if (index === 0) return;

      const $row = $(row);
      const cells = $row.find('td');

      if (cells.length >= 2) {
        const $link = $(cells[0]).find('a').length
          ? $(cells[0]).find('a').first()
          : $(cells[1]).find('a').first();

        const title = $link.text().trim() || $(cells[0]).text().trim();
        const link = $link.attr('href') || '';
        const date = $(cells[cells.length - 1]).text().trim() || null;

        if (isLikelyOpportunity(title, link, $row.text())) {
          opportunities.push({ title, link, date });
        }
      }
    });

    if (opportunities.length > 0) return dedupeOpportunities(opportunities);

    const selector = [
      'main a[href*="/examinations/"]',
      'main a[href*="/recruitment"]',
      'main a[href*="/notification"]',
      '#content a[href*="/examinations/"]',
      '.content-area a[href*="/examinations/"]',
      '.view-content a',
      'table a',
    ].join(', ');

    return extractFromAnchors($, selector);
  },

  /**
   * SSC-style parser – targets the SSC website structure.
   */
  ssc: ($) => {
    const selector = [
      'table a',
      '.content-wrapper a',
      '.region-content a',
      '.latest-news a',
      'a[href*="/Portal/"]',
      'a[href*="SSCFileServer"]',
      'main a',
    ].join(', ');

    return extractFromAnchors($, selector);
  },
};

/**
 * Parse opportunities from raw HTML using the specified scraper type.
 *
 * @param {string} html - Raw HTML content
 * @param {string} scraperType - Strategy identifier ('generic', 'upsc', 'ssc')
 * @param {string} baseUrl - Base URL for resolving relative links
 * @returns {Array<{ title: string, link: string, date: string|null }>}
 */
function parseOpportunities(html, scraperType = 'generic', baseUrl = '') {
  const $ = cheerio.load(html);

  // Select the parser strategy, falling back to generic
  const parser = parserStrategies[scraperType] || parserStrategies.generic;

  if (!parserStrategies[scraperType]) {
    logger.warn(`[Parser] Unknown scraperType "${scraperType}", falling back to generic`);
  }

  let opportunities = parser($);

  // Resolve relative URLs to absolute
  opportunities = dedupeOpportunities(
    opportunities
      .map((opp) => ({
        ...opp,
        link: resolveUrl(opp.link, baseUrl),
        title: normalizeText(opp.title),
      }))
      .filter((opp) => opp.title && opp.link)
  );

  logger.info(`[Parser] Extracted ${opportunities.length} opportunities using "${scraperType}" parser`);

  return opportunities;
}

/**
 * Resolve a potentially relative URL against a base URL.
 *
 * @param {string} href - The href to resolve
 * @param {string} baseUrl - The base URL of the source
 * @returns {string} Absolute URL
 */
function resolveUrl(href, baseUrl) {
  if (!href) return '';
  if (href.startsWith('http://') || href.startsWith('https://')) return href;
  if (href.startsWith('//')) return 'https:' + href;

  try {
    return new URL(href, baseUrl).href;
  } catch {
    // If URL resolution fails, return as-is
    return href;
  }
}

/**
 * Register a custom parser strategy at runtime.
 *
 * @param {string} name - Strategy identifier
 * @param {Function} parserFn - Parser function ($) => Array
 */
function registerParser(name, parserFn) {
  parserStrategies[name] = parserFn;
  logger.info(`[Parser] Registered custom parser: "${name}"`);
}

module.exports = { parseOpportunities, registerParser };

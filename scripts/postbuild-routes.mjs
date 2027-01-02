import fs from 'fs';
import path from 'path';

const distDir = path.resolve('dist');
const publicDir = path.resolve('public');
const baseHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');

function escapeHtmlAttr(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

const baseWithoutHeroPreload = baseHtml.replace(
  /\s*<link\s+rel="preload"\s+as="image"[\s\S]*?\/>/g,
  ''
);

function buildPageHtml({ title, description, canonicalUrl, ogImage, noindex = false }) {
  const safeTitle = escapeHtmlAttr(title);
  const safeDesc = escapeHtmlAttr(description);
  const safeUrl = escapeHtmlAttr(canonicalUrl);
  const safeImg = escapeHtmlAttr(ogImage);
  const robotsTag = noindex ? '\n    <meta name="robots" content="noindex, nofollow" />' : '';

  return baseWithoutHeroPreload
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${safeTitle}</title>${robotsTag}`)
    .replace(/<link\s+rel="canonical"[^>]*>/, `<link rel="canonical" href="${safeUrl}" />`)
    .replace(/<meta\s+[^>]*property="og:url"[^>]*>/, `<meta property="og:url" content="${safeUrl}" />`)
    .replace(/<meta\s+[^>]*name="description"[^>]*>/, `<meta name="description" content="${safeDesc}" />`)
    .replace(/<meta\s+[^>]*property="og:title"[^>]*>/, `<meta property="og:title" content="${safeTitle}" />`)
    .replace(/<meta\s+[^>]*name="twitter:title"[^>]*>/, `<meta name="twitter:title" content="${safeTitle}" />`)
    .replace(/<meta\s+[^>]*property="og:description"[^>]*>/, `<meta property="og:description" content="${safeDesc}" />`)
    .replace(/<meta\s+[^>]*name="twitter:description"[^>]*>/, `<meta name="twitter:description" content="${safeDesc}" />`)
    .replace(/<meta\s+[^>]*property="og:image"[^>]*>/, `<meta property="og:image" content="${safeImg}" />`)
    .replace(/<meta\s+[^>]*name="twitter:image"[^>]*>/, `<meta name="twitter:image" content="${safeImg}" />`);
}

const leaderFormHtml = buildPageHtml({
  title: 'Hồ sơ Ban Điều Hành & Đội ngũ Quản lý | Green Power Group',
  description:
    'Cổng thông tin dành riêng để Ban Điều Hành và đội ngũ quản lý Green Power Group (Manulife Việt Nam) cập nhật hồ sơ thương hiệu và ảnh chân dung HD.',
  canonicalUrl: 'https://www.khanhvanfinance.com/ho-so-quan-ly',
  ogImage: 'https://www.khanhvanfinance.com/images/BanDieuHanh_ChiVanCungTapTheQuanLy_OG.jpg',
  noindex: true,
});

for (const page of [
  'ho-so-quan-ly.html',
  'ho-so-ban-dieu-hanh.html',
  'ho-so-vung-khanh-van.html',
  'ho-so-leader.html',
  'form-leader.html',
  'quan-ly-ho-so-leader.html',
]) {
  fs.writeFileSync(path.join(distDir, page), leaderFormHtml, 'utf8');
}

const previewHtml = buildPageHtml({
  title: 'Green Power Group | Ban Điều Hành & Đội ngũ Quản lý',
  description:
    'Khám phá Green Power Group tại Manulife Việt Nam: gần 100 nhân sự cấp quản lý và hơn 500 anh chị em đồng hành trên nhiều khu vực cùng hồ sơ chi tiết của đội ngũ lãnh đạo.',
  canonicalUrl: 'https://www.khanhvanfinance.com/green-power',
  ogImage: 'https://www.khanhvanfinance.com/images/BanDieuHanh_ChiVanCungTapTheQuanLy_OG.jpg',
});

for (const page of [
  'green-power.html',
  'green-power-group.html',
  'vung-green-power.html',
  'vung-khanh-van.html',
  'xem-truoc-vung-khanh-van.html',
]) {
  fs.writeFileSync(path.join(distDir, page), previewHtml, 'utf8');
}

const journeysHtml = buildPageHtml({
  title: 'Khánh Vân & Những Chuyến Đi | Dấu ấn M-Star, Đội ngũ & Tổ ấm',
  description:
    'Nhật ký 11 chương hành trình qua hơn 16 quốc gia, 141 khung hình thực tế và 8 thước phim sống động của Khánh Vân cùng gia đình và đội ngũ quản lý Green Power Group.',
  canonicalUrl: 'https://www.khanhvanfinance.com/nhung-chuyen-di',
  ogImage: 'https://www.khanhvanfinance.com/images/journeys/nhung-chuyen-di-og.jpg?v=2',
});

fs.writeFileSync(path.join(distDir, 'nhung-chuyen-di.html'), journeysHtml, 'utf8');
fs.writeFileSync(path.join(distDir, 'dong-hanh-cung-khanh-van.html'), journeysHtml, 'utf8');

function escapeXml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function parseArticleLastmod(rawDate = '', fallbackIso = '') {
  const m = String(rawDate || '').trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return fallbackIso;
  const d = Number(m[1]);
  const mo = Number(m[2]);
  const y = Number(m[3]);
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) {
    return fallbackIso;
  }
  return `${m[3]}-${m[2]}-${m[1]}`;
}
// Generate static SEO + OpenGraph HTML for every article in src/data/web_articles.json
const articlesJsonPath = path.resolve('src/data/web_articles.json');
let articleCount = 0;
if (fs.existsSync(articlesJsonPath)) {
  const articles = JSON.parse(fs.readFileSync(articlesJsonPath, 'utf8'));
  const baiVietDir = path.join(distDir, 'bai-viet');
  fs.rmSync(baiVietDir, { recursive: true, force: true });
  fs.mkdirSync(baiVietDir, { recursive: true });

  const todayIso = new Date().toISOString().slice(0, 10);
  const sitemapEntries = [
    `  <url>\n    <loc>https://www.khanhvanfinance.com/</loc>\n    <lastmod>${todayIso}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>1.0</priority>\n  </url>`,
    `  <url>\n    <loc>https://www.khanhvanfinance.com/green-power</loc>\n    <lastmod>${todayIso}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.9</priority>\n  </url>`,
    `  <url>\n    <loc>https://www.khanhvanfinance.com/nhung-chuyen-di</loc>\n    <lastmod>${todayIso}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`,
  ];

  const seenSlugs = new Set();
  for (const art of articles) {
    if (!art || !art.id) continue;
    const slug = String(art.id).trim();
    if (!/^[a-z0-9-]+$/.test(slug) || seenSlugs.has(slug)) {
      throw new Error(`Invalid or duplicate article slug in web_articles.json: "${slug}"`);
    }
    seenSlugs.add(slug);
    const canonicalUrl = `https://www.khanhvanfinance.com/bai-viet/${slug}`;
    const rawImg = String(art.image || '').trim();
    const ogImage = rawImg
      ? rawImg.startsWith('http')
        ? rawImg
        : `https://www.khanhvanfinance.com${rawImg}`
      : 'https://www.khanhvanfinance.com/images/VanPhong_ChiVanCungTapThe_AnhSangTuNhien.jpg';

    const artHtml = buildPageHtml({
      title: `${art.title} | Khánh Vân`,
      description: art.excerpt || art.title,
      canonicalUrl,
      ogImage,
    });
    fs.writeFileSync(path.join(baiVietDir, `${slug}.html`), artHtml, 'utf8');
    const artLastmod = parseArticleLastmod(art.date, todayIso);
    sitemapEntries.push(
      `  <url>\n    <loc>${escapeXml(canonicalUrl)}</loc>\n    <lastmod>${artLastmod}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.7</priority>\n  </url>`
    );
    articleCount += 1;
  }

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapEntries.join('\n')}\n</urlset>\n`;
  fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf8');
  if (fs.existsSync(publicDir)) {
    fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), sitemapXml, 'utf8');
  }
}

console.log(
  `Generated static route HTML files + journeys + regional + ${articleCount} /bai-viet/<slug> SEO pages.`
);

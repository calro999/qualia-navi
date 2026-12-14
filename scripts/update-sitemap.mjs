import { readFileSync, writeFileSync, existsSync } from 'fs';
import { resolve } from 'path';
import https from 'https';

console.log('🌐 [Sitemap & IndexNow] 全3,600+ページのXMLサイトマップ自動更新およびBing IndexNow送信を開始します...');

const domain = 'https://qualia-navi.vercel.app';
const currentDate = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Tokyo' });

// 1. Extract article IDs from articles.json
const articleIds = [];
const jsonPath = resolve(process.cwd(), 'src', 'data', 'articles.json');
if (existsSync(jsonPath)) {
  const articles = JSON.parse(readFileSync(jsonPath, 'utf8'));
  articles.forEach(art => {
    if (art.id && !articleIds.includes(art.id)) {
      articleIds.push(art.id);
    }
  });
}

// 2. Extract all 229 comparison IDs from public/data/comparisons.json
const comparisons = [];
const compJsonPath = resolve(process.cwd(), 'public', 'data', 'comparisons.json');
if (existsSync(compJsonPath)) {
  const compList = JSON.parse(readFileSync(compJsonPath, 'utf8'));
  compList.forEach(c => {
    if (c.id && !comparisons.includes(c.id)) {
      comparisons.push(c.id);
    }
  });
}

// 3. Extract all 315 blog post IDs from public/data/blogs.json
const blogs = [];
const blogJsonPath = resolve(process.cwd(), 'public', 'data', 'blogs.json');
if (existsSync(blogJsonPath)) {
  const blogList = JSON.parse(readFileSync(blogJsonPath, 'utf8'));
  blogList.forEach(b => {
    if (b.id && !blogs.includes(b.id)) {
      blogs.push(b.id);
    }
  });
}

// 4. Authors (12 profiles)
const authors = [
  'author-hasumi',
  'author-tachibana',
  'author-inoue',
  'author-sasaki',
  'author-takahashi',
  'author-matsumoto',
  'author-watanabe',
  'author-kato',
  'author-nakamura',
  'author-kobayashi',
  'author-yoshida',
  'author-mori'
];

let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <!-- Main Hub Pages -->
  <url>
    <loc>${domain}/</loc>
    <lastmod>${currentDate}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${domain}/features</loc>
    <lastmod>${currentDate}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.95</priority>
  </url>
  <url>
    <loc>${domain}/comparisons</loc>
    <lastmod>${currentDate}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.95</priority>
  </url>
  <url>
    <loc>${domain}/authors</loc>
    <lastmod>${currentDate}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>${domain}/sitemap</loc>
    <lastmod>${currentDate}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.8</priority>
  </url>
  <!-- 10-12-1 Month Seasonal Ranking Hubs -->
  <url>
    <loc>${domain}/ranking/autumn-cosme</loc>
    <lastmod>${currentDate}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.98</priority>
  </url>
  <url>
    <loc>${domain}/ranking/holiday-coffret</loc>
    <lastmod>${currentDate}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.98</priority>
  </url>
  <url>
    <loc>${domain}/ranking/gift-selection</loc>
    <lastmod>${currentDate}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.98</priority>
  </url>
  <url>
    <loc>${domain}/ranking/winter-skincare</loc>
    <lastmod>${currentDate}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.98</priority>
  </url>
`;

// [2026-12-14] 87saku掲載ページ＋マキビシをサイトマップ上位へ（順序のみ、URL集合は不変）
const PINNED_FEATURES = ["feat-2026-11-shampoo", "feat-winter-deep-repair-hair-mask-salon-2026", "feat-winter-deep-repair-hair-oil-moist-milk-2026", "feat-winter-heat-brush-straightener-hair-iron-2026", "feat-winter-salon-grade-repair-shampoo-treatment-set-2026", "feat-winter-ultrasonic-hair-treatment-iron-care-2026", "feat-winter-night-hair-care-order-morning-frizz-2026"];
PINNED_FEATURES.filter((id) => blogs.includes(id)).forEach((blog) => {
  xml += `  <url>
    <loc>${domain}/features/${blog}</loc>
    <lastmod>${currentDate}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.95</priority>
  </url>\n`;
});

// Add Author Pages
authors.forEach((authorId) => {
  xml += `  <url>
    <loc>${domain}/authors/${authorId}</loc>
    <lastmod>${currentDate}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>\n`;
});

// Add All 229 VS Comparisons (canonical /comparisons/)
comparisons.forEach((comp) => {
  xml += `  <url>
    <loc>${domain}/comparisons/${comp}</loc>
    <lastmod>${currentDate}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.95</priority>
  </url>\n`;
});

// Add All 315 Special Feature Blog Posts (canonical /features/)
blogs.filter((blog) => !PINNED_FEATURES.includes(blog)).forEach((blog) => {
  xml += `  <url>
    <loc>${domain}/features/${blog}</loc>
    <lastmod>${currentDate}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.95</priority>
  </url>\n`;
});

// Add All 3,074 Product & Content Articles
articleIds.forEach((art) => {
  xml += `  <url>
    <loc>${domain}/articles/${art}</loc>
    <lastmod>${currentDate}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.85</priority>
  </url>\n`;
});

xml += `</urlset>`;

const totalUrls = 5 + authors.length + comparisons.length + blogs.length + articleIds.length;
const outputPath = resolve(process.cwd(), 'public', 'sitemap.xml');
writeFileSync(outputPath, xml, 'utf8');
console.log(`✅ [Sitemap Updated] sitemap.xml を全 ${totalUrls} URL (記事:${articleIds.length}, 特集:${blogs.length}, 比較:${comparisons.length}, 著者:${authors.length}) で完全最新化しました。`);

// Send Multi-Crawler IndexNow Ping (DuckDuckGo, Bing, Copilot, Seznam, Yandex, Naver)
const host = 'qualia-navi.vercel.app';
const apiKey = '68c4a5f456104e76a6e97576a953e959';
const keyLocation = `https://${host}/${apiKey}.txt`;

const targetUrls = [
  `https://${host}/`,
  `https://${host}/sitemap`,
  `https://${host}/features`,
  `https://${host}/comparisons`,
  `https://${host}/llms.txt`,
  `https://${host}/llms-full.txt`,
  `https://${host}/ranking/autumn-cosme`,
  `https://${host}/ranking/winter-skincare`,
  `https://${host}/ranking/holiday-coffret`,
  `https://${host}/ranking/gift-selection`,
  ...blogs.map(b => `https://${host}/features/${b}`),
  ...comparisons.map(c => `https://${host}/comparisons/${c}`),
  ...articleIds.map(id => `https://${host}/articles/${id}`)
].slice(0, 10000);

const postData = JSON.stringify({
  host: host,
  key: apiKey,
  keyLocation: keyLocation,
  urlList: targetUrls
});

const endpoints = [
  { name: 'IndexNow Central (DuckDuckGo/AI)', host: 'api.indexnow.org' },
  { name: 'Microsoft Bing / Copilot', host: 'www.bing.com' },
  { name: 'Naver Search Advisor', host: 'searchadvisor.naver.com' },
  { name: 'Yandex Search Engine', host: 'yandex.com' },
  { name: 'Seznam Search', host: 'search.seznam.cz' }
];

endpoints.forEach((ep) => {
  const req = https.request(
    {
      hostname: ep.host,
      path: '/indexnow',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': Buffer.byteLength(postData),
        'User-Agent': 'QualiaNavi-Universal-IndexNow/3.0',
        'Connection': 'close'
      },
      timeout: 8000
    },
    (res) => {
      console.log(`📡 [IndexNow: ${ep.name}] Status Code: ${res.statusCode} (${targetUrls.length} URLs 送信完了)`);
    }
  );

  req.on('error', (e) => {
    if (e.code === 'ECONNRESET') return;
    console.warn(`⚠️ [IndexNow: ${ep.name}] ${e.message}`);
  });

  req.on('timeout', () => {
    req.destroy();
  });

  req.write(postData);
  req.end();
});

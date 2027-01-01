import fs from 'fs';
import path from 'path';

console.log('🚀 [Prerender] Googlebot/SEO用 完全セマンティックHTMLプリレンダリング（記事・特集・VS比較・一覧全網羅）を開始します...');

const projectRoot = process.cwd();
const distDir = path.join(projectRoot, 'dist');
const templateHtmlPath = path.join(distDir, 'index.html');

if (!fs.existsSync(templateHtmlPath)) {
  console.error('❌ dist/index.html が存在しません。先に vite build を実行してください。');
  process.exit(1);
}

const templateHtml = fs.readFileSync(templateHtmlPath, 'utf8');

// 1. 記事データ・特集データ・比較データの読み込み
const articlesJsonPath = path.join(projectRoot, 'src', 'data', 'articles.json');
const blogsJsonPath = path.join(projectRoot, 'public', 'data', 'blogs.json');
const comparisonsJsonPath = path.join(projectRoot, 'public', 'data', 'comparisons.json');
const yahooAffiliateMapPath = path.join(projectRoot, 'src', 'data', 'yahooAffiliateMap.json');
const a8AffiliateMapPath = path.join(projectRoot, 'src', 'data', 'a8AffiliateMap.json');

const yahooAffiliateMap = fs.existsSync(yahooAffiliateMapPath)
  ? JSON.parse(fs.readFileSync(yahooAffiliateMapPath, 'utf8'))
  : {};
const a8AffiliateMap = fs.existsSync(a8AffiliateMapPath)
  ? JSON.parse(fs.readFileSync(a8AffiliateMapPath, 'utf8'))
  : {};

const articles = fs.existsSync(articlesJsonPath)
  ? JSON.parse(fs.readFileSync(articlesJsonPath, 'utf8'))
  : [];
const blogs = fs.existsSync(blogsJsonPath)
  ? JSON.parse(fs.readFileSync(blogsJsonPath, 'utf8'))
  : [];
const comparisons = fs.existsSync(comparisonsJsonPath)
  ? JSON.parse(fs.readFileSync(comparisonsJsonPath, 'utf8'))
  : [];

// 各記事・ブログへ明示的にマップのyahooAffiliateUrlを付与（重複安全）
const articlesMap = new Map(articles.map(a => [a.id, a]));
articles.forEach(a => {
  const mapUrl = yahooAffiliateMap[`/articles/${a.id}`];
  if (mapUrl) {
    a.yahooAffiliateUrl = mapUrl;
  }
  const a8 = a8AffiliateMap[`/articles/${a.id}`];
  if (a8) {
    a.a8AffiliateUrl = a8.url;
    a.a8Pixel = a8.pixel;
    a.a8CtaText = a8.ctaText || "公式サイトで見る";
  }
});

// 生成済みカタログのタイトル／ディスクリプションを優先する（生データの長いタイトル・切り捨て説明文を使わない）
const catalogJsonPath = path.join(projectRoot, 'src', 'data', 'catalog.json');
if (fs.existsSync(catalogJsonPath)) {
  const catalogEntries = JSON.parse(fs.readFileSync(catalogJsonPath, 'utf8'));
  const catalogById = new Map(catalogEntries.map((c) => [c.id, c]));
  articles.forEach((a) => {
    const gen = catalogById.get(a.id);
    if (gen) {
      if (gen.title) a.title = gen.title;
      if (gen.description) a.description = gen.description;
    }
  });
}

const REVERSE_FEATURE_ALIASES = {
  'feat-winter-holiday-coffret-makeup-collection-2026': ['/features/feat-winter-holiday-coffret-gift-guide-2026', '/features/winter-holiday-coffret-gift-guide-2026'],
  'feat-winter-holiday-coffret-makeup-kit-2026': ['/features/feat-winter-holiday-makeup-coffret-2026', '/features/winter-holiday-makeup-coffret-2026'],
  'feat-winter-hydrating-scalp-lotion-serum-relief-2026': ['/features/feat-winter-dry-scalp-care-moisturizing-2026', '/features/winter-dry-scalp-care-moisturizing-2026'],
  'feat-winter-medicinal-scalp-moisture-lotion-ceramide-2026': ['/features/feat-winter-scalp-care-dry-itchy-2026', '/features/winter-scalp-care-dry-itchy-2026'],
  'feat-winter-neck-decollete-firming-cream-care-2026': ['/features/feat-winter-neck-decollete-firming-care-2026', '/features/winter-neck-decollete-firming-care-2026'],
  'feat-winter-neck-decollete-wrinkle-firming-cream-2026': ['/features/feat-winter-neck-decollete-firming-cream-2026', '/features/winter-neck-decollete-firming-cream-2026'],
  'feat-winter-microneedle-hyaluron-patch-wrinkle-repair-2026': ['/features/feat-winter-microneedle-patch-eye-care-2026', '/features/winter-microneedle-patch-eye-care-2026'],
  'feat-winter-micro-needle-patch-hyaluronic-acid-anti-wrinkle-2026': ['/features/feat-winter-microneedle-patch-under-eye-care-2026', '/features/winter-microneedle-patch-under-eye-care-2026'],
  'feat-winter-hand-cream-nail-oil-repair-2026': ['/features/feat-winter-hand-cream-drugstore-budget-2026', '/features/winter-hand-cream-drugstore-budget-2026'],
  'feat-winter-medicinal-hand-cream-repair-moist-balm-2026': ['/features/feat-winter-hand-cream-medicated-care-2026', '/features/winter-hand-cream-medicated-care-2026'],
  'feat-winter-hydrating-tone-up-cc-serum-bb-cream-2026': ['/features/feat-winter-hydrating-tone-up-cc-serum-bb-2026', '/features/winter-hydrating-tone-up-cc-serum-bb-2026']
};

blogs.forEach(b => {
  const pathKey = `/features/${b.slug || b.id}`;
  const altKey = `/features/feat-${b.slug || b.id}`;
  const altKey2 = `/features/${(b.slug || b.id).replace('feat-', '')}`;
  let mapUrl = yahooAffiliateMap[pathKey] || yahooAffiliateMap[altKey] || yahooAffiliateMap[altKey2];
  
  if (!mapUrl && REVERSE_FEATURE_ALIASES[b.id]) {
    for (const aliasKey of REVERSE_FEATURE_ALIASES[b.id]) {
      if (yahooAffiliateMap[aliasKey]) {
        mapUrl = yahooAffiliateMap[aliasKey];
        break;
      }
    }
  }

  if (mapUrl) {
    b.yahooAffiliateUrl = mapUrl;
  }
  const a8 = a8AffiliateMap[`/features/${b.slug || b.id}`] || a8AffiliateMap[`/features/${b.id}`];
  if (a8) {
    b.a8AffiliateUrl = a8.url;
    b.a8Pixel = a8.pixel;
    b.a8CtaText = a8.ctaText || "公式サイトで見る";
  }
});

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function normalizeImageUrl(url) {
  if (!url) return 'https://qualia-navi.vercel.app/images/og-default.svg';
  const target = Array.isArray(url) ? url[0] : url;
  if (!target || typeof target !== 'string') return 'https://qualia-navi.vercel.app/images/og-default.svg';
  if (target.startsWith('http://') || target.startsWith('https://')) {
    return target;
  }
  return `https://qualia-navi.vercel.app${target.startsWith('/') ? '' : '/'}${target}`;
}

function markdownToSemanticHtml(mdText) {
  if (!mdText) return '';
  
  const lines = String(mdText).split('\n');
  const htmlLines = [];
  let inUl = false;
  let inOl = false;
  let inTable = false;
  let tableHeaders = [];
  let tableRows = [];
  // 見出しアンカー用カウンタ（## / ### の出現順に sec-1, sec-2... を付与。クライアント側MarkdownRenderer・TableOfContentsと採番を一致させる）
  let headingCount = 0;

  const flushTable = () => {
    if (inTable && tableHeaders.length > 0) {
      let tHtml = '<div style="overflow-x:auto;margin:24px 0;border:1px solid #e2e8f0;border-radius:14px;"><table style="width:100%;border-collapse:collapse;text-align:left;font-size:0.875rem;">';
      tHtml += '<thead style="background:#f8fafc;border-bottom:2px solid #e2e8f0;"><tr>';
      tableHeaders.forEach(th => {
        tHtml += `<th style="padding:10px 14px;font-weight:700;color:#334155;">${th}</th>`;
      });
      tHtml += '</tr></thead><tbody>';
      tableRows.forEach((row, rIdx) => {
        const bg = rIdx % 2 === 0 ? '#ffffff' : '#fdfaf9';
        tHtml += `<tr style="background:${bg};border-bottom:1px solid #f1f5f9;">`;
        row.forEach(td => {
          tHtml += `<td style="padding:10px 14px;color:#475569;vertical-align:top;">${td}</td>`;
        });
        tHtml += '</tr>';
      });
      tHtml += '</tbody></table></div>';
      htmlLines.push(tHtml);
    }
    inTable = false;
    tableHeaders = [];
    tableRows = [];
  };
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const stripped = line.trim();

    if (stripped.startsWith('|') && stripped.endsWith('|')) {
      const cells = stripped.split('|').slice(1, -1).map(c => {
        let text = c.trim();
        text = text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
        text = text.replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2" style="color:#e11d48;text-decoration:underline;">$1</a>');
        return text;
      });
      if (cells.every(c => c.replace(/[:\-]/g, '') === '')) {
        inTable = true;
        continue;
      }
      if (!inTable && tableHeaders.length === 0) {
        tableHeaders = cells;
      } else {
        tableRows.push(cells);
      }
      continue;
    } else if (inTable) {
      flushTable();
    }
    
    if (stripped.startsWith('<')) {
      if (inUl) { htmlLines.push('</ul>'); inUl = false; }
      if (inOl) { htmlLines.push('</ol>'); inOl = false; }
      htmlLines.push(line);
      continue;
    }

    if (stripped.startsWith('- ') || stripped.startsWith('* ') || stripped.startsWith('・')) {
      if (!inUl) {
        if (inOl) { htmlLines.push('</ol>'); inOl = false; }
        htmlLines.push('<ul style="margin:12px 0 16px 20px;line-height:1.8;list-style-type:disc;">');
        inUl = true;
      }
      let content = stripped.replace(/^[-*・]\s*/, '').trim();
      content = content.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
      content = content.replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2" style="color:#e11d48;text-decoration:underline;">$1</a>');
      htmlLines.push(`<li style="margin-bottom:6px;">${content}</li>`);
      continue;
    } else if (/^\d+\.\s+/.test(stripped)) {
      if (!inOl) {
        if (inUl) { htmlLines.push('</ul>'); inUl = false; }
        htmlLines.push('<ol style="margin:12px 0 16px 20px;line-height:1.8;list-style-type:decimal;">');
        inOl = true;
      }
      let content = stripped.replace(/^\d+\.\s+/, '').trim();
      content = content.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
      content = content.replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2" style="color:#e11d48;text-decoration:underline;">$1</a>');
      htmlLines.push(`<li style="margin-bottom:6px;">${content}</li>`);
      continue;
    } else {
      if (inUl) { htmlLines.push('</ul>'); inUl = false; }
      if (inOl) { htmlLines.push('</ol>'); inOl = false; }
    }
    
    if (!stripped || stripped.startsWith('```')) {
      continue;
    }
    
    if (stripped.startsWith('#### ')) {
      const h = stripped.slice(5).trim();
      htmlLines.push(`<h4 style="font-size:1.15rem;font-weight:bold;margin:24px 0 10px;color:#1e293b;border-left:3px solid #e11d48;padding-left:8px;">${h}</h4>`);
    } else if (stripped.startsWith('### ')) {
      const h = stripped.slice(4).trim();
      headingCount++;
      htmlLines.push(`<h3 id="sec-${headingCount}" style="font-size:1.3rem;font-weight:bold;margin:28px 0 12px;color:#0f172a;border-bottom:1px solid #f1f5f9;padding-bottom:6px;scroll-margin-top:90px;">${h}</h3>`);
    } else if (stripped.startsWith('## ')) {
      const h = stripped.slice(3).trim();
      headingCount++;
      htmlLines.push(`<h2 id="sec-${headingCount}" style="font-size:1.5rem;font-weight:800;margin:36px 0 16px;color:#0f172a;background:#fdf2f8;padding:10px 16px;border-left:5px solid #e11d48;border-radius:4px;scroll-margin-top:90px;">${h}</h2>`);
    } else if (stripped.startsWith('# ')) {
      const h = stripped.slice(2).trim();
      htmlLines.push(`<h2 style="font-size:1.6rem;font-weight:800;margin:32px 0 16px;color:#0f172a;">${h}</h2>`);
    } else if (stripped.startsWith('---')) {
      htmlLines.push('<hr style="border:0;border-top:1px solid #e2e8f0;margin:32px 0;" />');
    } else if (stripped.startsWith('&gt; ') || stripped.startsWith('> ')) {
      let quote = stripped.replace(/^(&gt;|>)\s*/, '');
      quote = quote.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
      quote = quote.replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2" style="color:#e11d48;text-decoration:underline;">$1</a>');
      htmlLines.push(`<blockquote style="margin:16px 0;padding:12px 18px;background:#f8fafc;border-left:4px solid #cbd5e1;color:#475569;font-style:italic;">${quote}</blockquote>`);
    } else if (stripped.startsWith('![')) {
      const imgMatch = stripped.match(/^!\[(.*?)\]\((.*?)\)/);
      if (imgMatch) {
        const alt = imgMatch[1];
        const src = normalizeImageUrl(imgMatch[2]);
        htmlLines.push(`<div style="text-align:center;margin:24px 0;"><img src="${src}" alt="${alt}" style="max-width:100%;height:auto;border-radius:12px;" loading="lazy" /></div>`);
      }
    } else {
      let p = stripped;
      p = p.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
      p = p.replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2" style="color:#e11d48;text-decoration:underline;">$1</a>');
      htmlLines.push(`<p style="margin-bottom:16px;line-height:1.8;color:#334155;">${p}</p>`);
    }
  }
  
  flushTable();
  if (inUl) htmlLines.push('</ul>');
  if (inOl) htmlLines.push('</ol>');
  
  return htmlLines.join('\n');
}

// インライン記法をプレーンテキスト化（目次・FAQスキーマ用）
function stripMarkdownInline(s) {
  return String(s || '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\*\*/g, '')
    .replace(/`/g, '')
    .trim();
}

// 目次項目の抽出（## / ### の出現順に sec-N を採番。MarkdownRenderer・TableOfContentsと一致）
function extractTocItems(mdText) {
  if (!mdText) return [];
  const items = [];
  let count = 0;
  for (const raw of String(mdText).split('\n')) {
    const line = raw.trim();
    if (line.startsWith('### ')) {
      count++;
      items.push({ id: `sec-${count}`, text: stripMarkdownInline(line.slice(4)), level: 3 });
    } else if (line.startsWith('## ')) {
      count++;
      items.push({ id: `sec-${count}`, text: stripMarkdownInline(line.slice(3)), level: 2 });
    }
  }
  return items;
}

// 目次HTMLの生成（実アンカーリンク）
function buildTocHtml(mdText) {
  const items = extractTocItems(mdText);
  if (items.length < 2) return '';
  const lis = items.map(it => `          <li style="margin-bottom:6px;${it.level === 3 ? 'padding-left:16px;' : 'font-weight:700;'}"><a href="#${it.id}" style="color:#be123c;text-decoration:underline;text-underline-offset:3px;">${escapeHtml(it.text)}</a></li>`).join('\n');
  return `
        <nav aria-label="目次" style="background:#fff1f2;border:1px solid #fecdd3;border-radius:16px;padding:18px 20px;margin-bottom:24px;">
          <p style="font-weight:900;color:#0f172a;margin:0 0 10px 0;font-size:0.95rem;">📖 目次（タップで各セクションへジャンプ）</p>
          <ul style="margin:0;padding-left:18px;line-height:1.8;font-size:0.9rem;color:#334155;">
${lis}
          </ul>
        </nav>`;
}

// FAQ抽出（2026-12-14拡張）: 本文にある質問・回答だけを構造化データ化する。
// 対応形式: 「**Q. 質問** / A. 回答」と、FAQ見出し配下の「### Q1. 質問 / A. 回答」「### 質問？ / 回答段落」。
function extractFaqsFromMarkdown(mdText) {
  const faqs = [];
  if (!mdText) return faqs;
  const lines = String(mdText).split('\n');
  let currentQ = null;
  let answerLines = [];
  let inFaqSection = false;
  const flush = () => {
    if (currentQ) {
      const answer = stripMarkdownInline(answerLines.join(' '))
        .replace(/^(A[.．:：]\s*)/, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (answer) faqs.push({ question: currentQ, answer });
    }
    currentQ = null;
    answerLines = [];
  };
  for (const raw of lines) {
    const line = raw.trim();
    if (/^#{1,3}\s/.test(line) && (line.includes('よくある質問') || /\bFAQ\b/.test(line))) {
      flush();
      inFaqSection = true;
      continue;
    }
    if (inFaqSection && /^##\s/.test(line) && !/^##\s*Q/.test(line)) {
      flush();
      inFaqSection = false;
      continue;
    }
    const boldQ = line.match(/^\*\*Q\d*[.．]\s*(.+?)\*\*$/);
    if (boldQ) {
      flush();
      currentQ = stripMarkdownInline(boldQ[1]);
      continue;
    }
    if (inFaqSection) {
      const headingQ = line.match(/^#{2,4}\s*Q\d*[.．:：]\s*(.+)$/) || line.match(/^#{2,4}\s*(.+[？?])$/);
      if (headingQ) {
        flush();
        currentQ = stripMarkdownInline(headingQ[1]);
        continue;
      }
    }
    if (currentQ) {
      if (/^#{1,4}\s/.test(line) || line === '---') {
        flush();
        continue;
      }
      if (line) {
        answerLines.push(line.replace(/^\*\*A\.\*\*\s*/, '').replace(/^A[.．:：]\s*/, ''));
      }
    }
  }
  flush();
  return faqs;
}

// 共通PR表記バナーHTML
const prBannerHtml = `
  <div style="background:#fff1f2;border-bottom:1px solid #fecdd3;padding:6px 10px;text-align:center;font-size:0.7rem;color:#475569;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
    <span style="background:#e11d48;color:#fff;font-weight:900;padding:2px 8px;border-radius:6px;margin-right:6px;font-size:0.7rem;">PR</span>
    <strong style="color:#0f172a;">本記事はプロモーションを含みます</strong>
    
  </div>
`;

// 全ページ共通フッター（Instagram導線）
const instagramFooterHtml = `
  <footer style="max-width:896px;margin:24px auto 0;padding:16px;text-align:center;font-size:0.85rem;color:#475569;">
    <a href="https://www.instagram.com/qualia_navi/" target="_blank" rel="noopener noreferrer" style="color:#be123c;font-weight:700;text-decoration:underline;">Instagram @qualia_navi をフォローする</a>
    <span style="display:block;margin-top:6px;font-size:0.75rem;color:#94a3b8;">コスメ比較・美容家電の最新特集をInstagramでも配信しています。</span>
  </footer>
`;

// 美顔器・美容家電カテゴリ向け FACE POiNTER特集への内部リンクブロック
const facePointerLinkHtml = `
  <section style="background:#fff1f2;border:1px solid #fecdd3;border-radius:16px;padding:20px;margin-top:32px;">
    <h2 style="font-size:1.1rem;font-weight:800;color:#0f172a;margin:0 0 8px 0;">美顔器選びで迷ったら｜ふるさと納税で選べる美顔器もチェック</h2>
    <p style="font-size:0.9rem;color:#475569;line-height:1.7;margin:0 0 12px 0;">電源不要のペン型美顔器「The FACE POiNTER 7th（ポスポス）」は、東京都大田区のふるさと納税返礼品としても選べます（自己負担2,000円は控除上限の範囲内なら）。</p>
    <a href="/features/feat-face-pointer-7th-furusato-2026" style="color:#be123c;font-weight:700;text-decoration:underline;">FACE POiNTER 7th特集を見る →</a>
  </section>
`;

// 価格比較ボックスHTML生成関数（Yahooアフィリ登録時のみYahoo表示、Amazon・楽天は常時表示）
function buildThreeMallPriceBoxHtml(item, checkDate = '2026年11月調査') {
  const rawTitle = item.productName || item.title || 'コスメ';
  const cleanKeyword = rawTitle
    .replace(/【.*?】/g, ' ')
    .replace(/\[.*?\]/g, ' ')
    .replace(/(最新|限定|正規品|公式|確認|口コミ|送料無料|評判|最安値)/g, ' ')
    .trim()
    .split(/\s+/)[0] || rawTitle.slice(0, 15);
  const encoded = encodeURIComponent(cleanKeyword);

  const asin = item.asin;
  const amazonAffiliateUrl = item.amazonAffiliateUrl;
  const amazonUrl = amazonAffiliateUrl || (asin
    ? `https://www.amazon.co.jp/dp/${asin}?tag=mattan0290c-22`
    : `https://www.amazon.co.jp/s?k=${encoded}&tag=mattan0290c-22`);
  
  // YahooアフィリエイトURL（yahoo.jp/短縮リンク等の正式リンクが登録されている場合のみボタン生成）
  const yahooAffiliateUrl = item.yahooAffiliateUrl && typeof item.yahooAffiliateUrl === 'string' && item.yahooAffiliateUrl.trim().length > 0
    ? item.yahooAffiliateUrl.trim()
    : null;

  const rakutenUrl = item.affiliateLink || item.affiliateUrl || `https://hb.afl.rakuten.co.jp/hgc/g00uq6dn.j9rug80d.g00uq6dn.j9ruh5c8/?pc=${encodeURIComponent('https://search.rakuten.co.jp/search/mall/' + cleanKeyword + '/')}`;
  const refPrice = item.rakutenPrice || item.price || 'オープン価格';

  const a8AffiliateUrl = item.a8AffiliateUrl && typeof item.a8AffiliateUrl === "string" && item.a8AffiliateUrl.trim().length > 0
    ? item.a8AffiliateUrl.trim()
    : null;
  const a8Pixel = item.a8Pixel || null;
  const a8CtaText = item.a8CtaText || "公式サイトで見る";

  const officialCardHtml = a8AffiliateUrl ? `
        <div style="background:#f0fdf4;border:1.5px solid #16a34a;border-radius:12px;padding:12px;display:flex;flex-direction:column;justify-content:space-between;gap:8px;">
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
              <strong style="color:#0f172a;font-size:0.9rem;">メーカー公式サイト</strong>
              <span style="background:#dcfce7;color:#166534;font-size:10px;font-weight:800;padding:2px 6px;border-radius:6px;">公式限定特典</span>
            </div>
            <p style="font-size:0.75rem;color:#64748b;margin:0;line-height:1.4;">正規品保証・公式限定キャンペーン・初回特典あり</p>
          </div>
          <a href="${a8AffiliateUrl}" target="_blank" rel="nofollow sponsored noopener" style="display:block;text-align:center;background:#16a34a;color:#fff;font-weight:800;font-size:0.85rem;padding:9px;border-radius:8px;text-decoration:none;">${escapeHtml(a8CtaText)} ❯</a>
          ${a8Pixel ? `<img border="0" width="1" height="1" src="${a8Pixel}" alt="" style="display:none;" />` : ""}
        </div>` : "";

  const yahooCardHtml = yahooAffiliateUrl ? `
        <div style="background:#fef2f2;border:1.5px solid #ff0033;border-radius:12px;padding:12px;display:flex;flex-direction:column;justify-content:space-between;gap:8px;">
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
              <strong style="color:#0f172a;font-size:0.9rem;">Yahoo!ショッピング</strong>
              <span style="background:#ffe4e6;color:#e11d48;font-size:10px;font-weight:800;padding:2px 6px;border-radius:6px;">PayPay還元</span>
            </div>
            <p style="font-size:0.75rem;color:#64748b;margin:0;line-height:1.4;">送料無料ライン・付与ポイントは各出店ストアにより異なります</p>
          </div>
          <a href="${yahooAffiliateUrl}" target="_blank" rel="nofollow sponsored noopener" style="display:block;text-align:center;background:#ff0033;color:#fff;font-weight:800;font-size:0.85rem;padding:9px;border-radius:8px;text-decoration:none;">Yahoo!で最新価格を見る ❯</a>
        </div>` : "";

  const amazonCardHtml = `
        <div style="background:#fffbeb;border:1.5px solid #ff9900;border-radius:12px;padding:12px;display:flex;flex-direction:column;justify-content:space-between;gap:8px;">
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
              <strong style="color:#0f172a;font-size:0.9rem;">Amazon</strong>
              <span style="background:#fef3c7;color:#b45309;font-size:10px;font-weight:800;padding:2px 6px;border-radius:6px;">Prime配送対象</span>
            </div>
            <p style="font-size:0.75rem;color:#64748b;margin:0;line-height:1.4;">通常配送2,000円以上またはPrime会員で送料無料</p>
          </div>
          <a href="${amazonUrl}" target="_blank" rel="nofollow sponsored noopener" style="display:block;text-align:center;background:#ff9900;color:#0f172a;font-weight:900;font-size:0.85rem;padding:9px;border-radius:8px;text-decoration:none;">Amazonで最新価格を見る ❯</a>
        </div>`;

  const rakutenCardHtml = `
        <div style="background:#fff1f2;border:1.5px solid #bf0000;border-radius:12px;padding:12px;display:flex;flex-direction:column;justify-content:space-between;gap:8px;">
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
              <strong style="color:#0f172a;font-size:0.9rem;">楽天市場</strong>
              <span style="background:#fecdd3;color:#9f1239;font-size:10px;font-weight:800;padding:2px 6px;border-radius:6px;">楽天ポイント</span>
            </div>
            <p style="font-size:0.75rem;color:#64748b;margin:0;line-height:1.4;">3,980円以上購入で送料無料ライン対象店舗多数</p>
          </div>
          <a href="${rakutenUrl}" target="_blank" rel="nofollow sponsored noopener" style="display:block;text-align:center;background:#bf0000;color:#fff;font-weight:800;font-size:0.85rem;padding:9px;border-radius:8px;text-decoration:none;">楽天市場で最新価格を見る ❯</a>
        </div>`;

  return `
    <div style="background:#fff;border:2px solid #fda4af;border-radius:20px;padding:20px;margin:24px 0;box-shadow:0 4px 14px rgba(225,29,72,0.06);">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:10px;margin-bottom:14px;border-bottom:1px solid #ffe4e6;padding-bottom:12px;">
        <div>
          <span style="display:inline-block;background:#e11d48;color:#fff;font-size:11px;font-weight:800;padding:3px 10px;border-radius:9999px;margin-bottom:6px;">主要モール価格・在庫比較</span>
          <h3 style="font-size:1.1rem;font-weight:900;color:#0f172a;margin:0;">${escapeHtml(rawTitle)}</h3>
        </div>
        <div style="text-align:right;">
          <div style="font-size:0.75rem;color:#64748b;font-weight:700;">参考価格（税込）</div>
          <div style="font-size:1.2rem;font-weight:900;color:#e11d48;">${escapeHtml(String(refPrice))}</div>
          <div style="font-size:0.7rem;color:#94a3b8;margin-top:2px;">確認日: ${checkDate}</div>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(200px, 1fr));gap:12px;margin-bottom:14px;">
        ${officialCardHtml}
        ${yahooCardHtml}
        ${amazonCardHtml}
        ${rakutenCardHtml}
      </div>
      <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:10px 12px;font-size:0.72rem;color:#64748b;line-height:1.5;">
        <strong style="color:#334155;">※価格・送料・ポイント付与に関する重要事項（有利誤認防止）:</strong> 表記価格は調査日時点の目安です。モール内の出店ストアや開催セールによって実売価格、送料（無料ラインの有無）、ポイント還元率が大きく異なります。「実質最安値」をお探しの際は、送料・獲得予定ポイント・クーポンの適用有無を各ショップの詳細画面にて必ず比較・ご確認ください。
      </div>
    </div>
  `;
}

function buildHtmlPage({ title, description, canonicalUrl, image, jsonLd, bodyHtml, extraMeta = '' }) {
  const cleanHeadTitle = title.includes('Qualia Navi') ? title : `${title} | Qualia Navi`;
  // Always replace inside root div safely
  let html = templateHtml
    .replace(/<title>.*?<\/title>/, `<title>${cleanHeadTitle}</title>`)
    .replace(/<meta name="description" content=".*?"\s*\/?>/, `<meta name="description" content="${description}" />`)
    .replace(/<link rel="canonical" href=".*?" \/>/, `<link rel="canonical" href="${canonicalUrl}" />`)
    .replace(/<meta property="og:url" content=".*?" \/>/, `<meta property="og:url" content="${canonicalUrl}" />`)
    .replace(/<meta property="og:title" content=".*?" \/>/, `<meta property="og:title" content="${cleanHeadTitle}" />`)
    .replace(/<meta property="og:description" content=".*?" \/>/, `<meta property="og:description" content="${description}" />`)
    .replace(/<meta property="og:image" content=".*?" \/>/, `<meta property="og:image" content="${image}" />`)
    .replace(/<meta name="twitter:title" content=".*?" \/>/, `<meta name="twitter:title" content="${cleanHeadTitle}" />`)
    .replace(/<meta name="twitter:description" content=".*?" \/>/, `<meta name="twitter:description" content="${description}" />`)
    .replace(/<meta name="twitter:image" content=".*?" \/>/, `<meta name="twitter:image" content="${image}" />`);
  if (extraMeta && extraMeta.includes('og:type')) {
    html = html.replace(/<meta property="og:type" content=".*?"\s*\/?>/, '');
  }
  return html
    .replace('</head>', `
      ${extraMeta}
      <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
      </head>
    `)
    .replace(/<div id="root">([\s\S]*?)<\/div>/, `<div id="root">${bodyHtml}${instagramFooterHtml}</div>`);
}

function writeRouteFiles(routeParts, html) {
  const dir = path.join(distDir, ...routeParts);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), html, 'utf8');
  if (routeParts.length >= 2) {
    const parentDir = path.join(distDir, ...routeParts.slice(0, -1));
    const leaf = routeParts[routeParts.length - 1];
    fs.writeFileSync(path.join(parentDir, `${leaf}.html`), html, 'utf8');
  }
}

// [2026-12-10] 順位8-20位ページへの内部リンク（linkBoost.json: 送信元パス -> リンク先一覧）
let linkBoostMap = {};
try {
  linkBoostMap = JSON.parse(fs.readFileSync(path.join(projectRoot, 'src', 'data', 'linkBoost.json'), 'utf8'));
} catch (e) {
  console.warn('linkBoost.json not loaded:', e.message);
}
function buildLinkBoostHtml(pagePath) {
  const items = linkBoostMap[pagePath];
  if (!items || items.length === 0) return '';
  const lis = items.map(i => '<li style="margin-bottom:6px;"><a href="' + i.href + '" style="color:#be123c;font-weight:700;text-decoration:none;">' + escapeHtml(i.title) + '</a></li>').join('');
  return '<section style="margin-top:32px;background:#fff7ed;border:1px solid #fed7aa;border-radius:16px;padding:20px;"><h2 style="font-size:1.05rem;font-weight:800;color:#0f172a;margin:0 0 12px 0;">あわせて読みたい注目ページ</h2><ul style="margin:0;padding-left:18px;line-height:1.8;">' + lis + '</ul></section>';
}

// Build category map for rich internal linking
const categoryMap = new Map();
articles.forEach((art) => {
  const cat = art.categoryLabel || art.category || 'コスメ特集';
  if (!categoryMap.has(cat)) {
    categoryMap.set(cat, []);
  }
  categoryMap.get(cat).push(art);
});

let prerenderedCount = 0;

// 1. 全3,074記事のプリレンダリング
articles.forEach((art, index) => {
  const articleId = art.id || art.slug;
  if (!articleId) return;
  const canonicalUrl = `https://qualia-navi.vercel.app/articles/${articleId}`;
  const isContentArticle = !!(art.content && (!art.features || art.features.length === 0));

  const rawName = art.productName || art.title || 'コスメ';
  const baseTitle = art.title || `【2026年最新】${rawName} 確認レビュー`;
  const fullTitleText = baseTitle.includes('Qualia Navi') ? baseTitle : `${baseTitle} | Qualia Navi`;
  const h1Text = escapeHtml(baseTitle);
  const title = escapeHtml(fullTitleText);

  const rawPrice = art.rakutenPrice ? `参考価格: ${art.rakutenPrice}。` : '';
  const rawPros = art.pros && art.pros.length > 0 ? `注目特徴: ${art.pros.slice(0, 2).join('・')}。` : '';
  const baseIntro = (art.introText || art.description || '').replace(/\s+/g, ' ').trim();
  const fullDescText = (art.description ? String(art.description) : (baseIntro ? `${baseIntro} ${rawPrice}${rawPros}` : `${rawName}の処方設計・使用感・メリットと注意点を確認。${rawPros}${rawPrice}`)).slice(0, 155);
  const description = escapeHtml(fullDescText);
  const image = normalizeImageUrl(art.imageUrl || art.thumbnail || art.image);
  const categoryLabel = escapeHtml(art.categoryLabel || art.category || '美容・コスメ特集');

  // 商品名からブランド名を推定
  const inferredBrand = (() => {
    if (art.brandName && art.brandName !== 'Qualia Navi Verified') return art.brandName;
    const m = rawName.match(/^([A-Za-z0-9＆&・\-\s]{2,20}|[ァ-ヶー・]{2,15})/);
    return m ? m[1].trim() : 'コスメブランド公式・正規取扱';
  })();

  const catArticles = categoryMap.get(art.categoryLabel || art.category || 'コスメ特集') || [];
  const related = catArticles.filter(a => a.id !== articleId).slice(0, 5);

  const graphNodes = [];
  if (!isContentArticle) {
    graphNodes.push({
      "@type": "Product",
      "@id": `${canonicalUrl}#product`,
      "name": art.productName || art.title || title,
      "image": image,
      "description": description,
      "brand": {
        "@type": "Brand",
        "name": inferredBrand
      },
      "aggregateRating": {
        "@type": "AggregateRating",
        "ratingValue": art.starRating || art.rating || 4.8,
        "reviewCount": art.reviewCount || 120
      },
      "offers": {
        "@type": "Offer",
        "priceCurrency": "JPY",
        "price": String(art.rakutenPrice || art.price || "2480").replace(/[^0-9]/g, "") || "2480",
        "availability": "https://schema.org/InStock",
        "url": art.affiliateLink || art.affiliateUrl || canonicalUrl
      }
    });
  }

  graphNodes.push(
    {
      "@type": "Article",
      "@id": `${canonicalUrl}#article`,
      "headline": title,
      "description": description,
      "image": image,
      "datePublished": art.createdAt || art.date || "2026-10-01",
      "dateModified": art.updatedAt || art.createdAt || "2026-10-19",
      "author": {
        "@type": "Person",
        "name": art.author || art.reviewerName || "橘 えりか",
        "jobTitle": art.reviewerRole || "コスメ＆美容編集長"
      },
      "publisher": {
        "@type": "Organization",
        "name": "Qualia Navi (クオリア・ナビ)",
        "url": "https://qualia-navi.vercel.app"
      },
      "mainEntityOfPage": canonicalUrl
    },
    {
      "@type": "BreadcrumbList",
      "@id": `${canonicalUrl}#breadcrumb`,
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "コスメ図鑑TOP", "item": "https://qualia-navi.vercel.app" },
        { "@type": "ListItem", "position": 2, "name": categoryLabel, "item": `https://qualia-navi.vercel.app/?category=${encodeURIComponent(art.category || 'all')}` },
        { "@type": "ListItem", "position": 3, "name": title, "item": canonicalUrl }
      ]
    }
  );

  if (art.faqs && art.faqs.length > 0) {
    graphNodes.push({
      "@type": "FAQPage",
      "@id": `${canonicalUrl}#faq`,
      "mainEntity": art.faqs.map(faq => ({
        "@type": "Question",
        "name": faq.question,
        "acceptedAnswer": { "@type": "Answer", "text": faq.answer }
      }))
    });
  }

  const parsedBody = markdownToSemanticHtml(art.reviewBody || art.content || '');
  const affHref = escapeHtml(art.affiliateUrl || art.affiliateLink || canonicalUrl);
  const specsHtml = (!isContentArticle && (art.rakutenPrice || art.shopName || (art.pros && art.pros.length))) ? `
    <section style="background:#fff1f2;border:1px solid #fecdd3;border-radius:16px;padding:20px;margin-bottom:28px;">
      <div style="display:flex;gap:20px;flex-wrap:wrap;align-items:center;">
        ${image ? `<img src="${escapeHtml(image)}" alt="${escapeHtml(rawName)}" style="width:120px;height:120px;object-fit:contain;background:#fff;border-radius:12px;padding:6px;border:1px solid #ffe4e6;" loading="lazy" />` : ''}
        <div style="flex:1;min-width:220px;">
          <h2 style="font-size:1.1rem;font-weight:800;color:#881337;margin:0 0 6px 0;">${escapeHtml(rawName)}</h2>
          <p style="margin:0 0 8px 0;font-size:0.9rem;color:#475569;">
            ${art.rakutenPrice ? `<strong>参考価格:</strong> ${escapeHtml(String(art.rakutenPrice))} ` : ''}
            ${art.shopName ? `| <strong>取扱ショップ:</strong> ${escapeHtml(art.shopName)} ` : ''}
            ${(art.rating && art.reviewCount && ![8400, 8900].includes(Number(art.reviewCount))) ? `| <strong>評価:</strong> ★${escapeHtml(String(art.rating))}（${escapeHtml(String(art.reviewCount))}件）` : ''}
          </p>
          <a href="${affHref}" target="_blank" rel="nofollow sponsored noopener" style="display:inline-block;background:#e11d48;color:#fff;font-weight:700;font-size:0.85rem;padding:8px 18px;border-radius:8px;text-decoration:none;">楽天市場で詳細・在庫を見る ❯</a>
        </div>
      </div>
      ${art.pros && art.pros.length ? `
      <div style="margin-top:14px;padding-top:12px;border-top:1px dashed #fda4af;font-size:0.85rem;color:#334155;">
        <strong style="color:#059669;">主なメリット:</strong> ${art.pros.map(p => escapeHtml(p)).join(' ／ ')}
        ${art.cons && art.cons.length ? `<br><strong style="color:#d97706;">確認ポイント:</strong> ${art.cons.map(c => escapeHtml(c)).join(' ／ ')}` : ''}
      </div>` : ''}
    </section>
  ` : '';
  const faqHtml = (art.faqs && art.faqs.length > 0) ? `
    <section style="margin-top:32px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:16px;padding:20px;">
      <h2 style="font-size:1.2rem;font-weight:800;color:#0f172a;margin:0 0 14px 0;">よくある質問（FAQ）</h2>
      ${art.faqs.map(f => `
        <div style="margin-bottom:12px;">
          <h3 style="font-size:0.95rem;font-weight:700;color:#1e293b;margin:0 0 4px 0;">Q. ${escapeHtml(f.question)}</h3>
          <p style="font-size:0.9rem;color:#475569;margin:0;line-height:1.6;">A. ${escapeHtml(f.answer)}</p>
        </div>
      `).join('')}
    </section>
  ` : '';
  const bodyHtml = `
    <div style="min-height:100vh;background-color:#fdfaf8;font-family:sans-serif;color:#0f172a;padding:16px 8px;">
      <div style="max-width:896px;margin:0 auto;">
        <article style="background:#ffffff;border:1px solid #ffe4e6;border-radius:24px;padding:20px 14px;">
          <nav style="display:flex;align-items:center;gap:8px;font-size:0.8rem;color:#64748b;margin-bottom:20px;flex-wrap:wrap;">
            <a href="/" style="color:#64748b;text-decoration:none;">コスメTOP</a>
            <span>/</span>
            <a href="/?category=${encodeURIComponent(art.category || 'all')}" style="color:#be123c;font-weight:700;text-decoration:none;">${categoryLabel}</a>
            <span>/</span>
            <span style="color:#0f172a;font-weight:700;">${h1Text}</span>
          </nav>
          ${prBannerHtml}
          <header style="margin-bottom:24px;margin-top:16px;">
            <h1 style="font-size:1.45rem;line-height:1.4;color:#0f172a;font-weight:900;margin:0 0 12px 0;">${h1Text}</h1>
            <p style="color:#475569;font-size:0.95rem;line-height:1.7;margin:0;">${escapeHtml(baseIntro || fullDescText)}</p>
          </header>
          ${buildThreeMallPriceBoxHtml(art)}
          ${specsHtml}
          <div class="article-content" style="line-height:1.85;color:#334155;margin-bottom:40px;">
            ${parsedBody}
          </div>
          ${faqHtml}
          ${(art.category === 'device' && articleId !== 'art-face-pointer-7th-corefit') ? facePointerLinkHtml : ''}
          ${buildLinkBoostHtml('/articles/' + articleId)}
          ${related.length ? `
          <section style="margin-top:40px;border-top:1px solid #f1f5f9;padding-top:28px;">
            <h3 style="font-size:1.25rem;margin:0 0 16px 0;color:#0f172a;font-weight:800;">✨ 関連おすすめコスメ</h3>
            <div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(240px, 1fr));gap:14px;">
              ${related.map(r => `
                <a href="/articles/${r.id}" style="display:block;background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:14px;text-decoration:none;">
                  <span style="font-size:0.75rem;font-weight:700;color:#e11d48;display:block;margin-bottom:4px;">${escapeHtml(r.categoryLabel || r.category || 'コスメ')}</span>
                  <h4 style="font-size:0.9rem;line-height:1.4;margin:0;color:#1e293b;font-weight:700;">${escapeHtml(r.title || r.productName || 'おすすめコスメ')}</h4>
                </a>
              `).join('')}
            </div>
          </section>` : ''}
        </article>
      </div>
    </div>
  `;

  const rawPriceStr = art.rakutenPrice || art.price || '';
  const priceMatch = String(rawPriceStr).match(/[0-9,]+/);
  const priceNum = priceMatch ? parseInt(priceMatch[0].replace(/,/g, ''), 10) : 0;
  const priceMeta = priceNum > 0
    ? `\n      <meta property="product:price:amount" content="${priceNum}" />\n      <meta property="product:price:currency" content="JPY" />`
    : '';
  const extraMeta = `<meta property="og:type" content="product" />${priceMeta}\n      <meta property="product:availability" content="in stock" />`;

  const customHtml = buildHtmlPage({
    title,
    description,
    canonicalUrl,
    image,
    jsonLd: { "@context": "https://schema.org", "@graph": graphNodes },
    bodyHtml,
    extraMeta
  });

  writeRouteFiles(['articles', articleId], customHtml);
  prerenderedCount++;
});

// 2. 全229件のVS比較ページの完全セマンティックHTMLプリレンダリング
comparisons.forEach((comp) => {
  if (!comp.id) return;
  const canonicalUrl = `https://qualia-navi.vercel.app/comparisons/${comp.id}`;
  const title = escapeHtml(comp.title);
  const description = escapeHtml((comp.description || comp.verdictSummary || comp.subtitle || `${comp.title}の価格、成分、使用感、どちらが買いかを徹底比較評価。`).slice(0, 155));
  const image = normalizeImageUrl(comp.coverImage);
  const parsedBody = markdownToSemanticHtml(comp.contentMarkdown || '');

  const pointsHtml = Array.isArray(comp.comparisonPoints) && comp.comparisonPoints.length > 0
    ? `<section style="margin:24px 0;padding:20px;background:#fff1f2;border-radius:16px;">
        <h2 style="font-size:1.2rem;font-weight:800;margin:0 0 12px;color:#881337;">シーン別・勝敗判定マトリクス</h2>
        <ul>
          ${comp.comparisonPoints.map(pt => `<li style="margin-bottom:8px;"><strong>${escapeHtml(pt.scene)}:</strong> ${escapeHtml(pt.reason)}</li>`).join('')}
        </ul>
      </section>`
    : '';

  // 比較対象の2商品（itemA / itemB）を特定
  const rawArtA = articlesMap.get(comp.productItemCodeA);
  const rawArtB = articlesMap.get(comp.productItemCodeB);
  const titleParts = comp.title.replace(/^【.*?】/, "").split(/\s+vs\s+/i);
  const inferredNameA = titleParts[0]?.trim() || "注目コスメA";
  const inferredNameB = titleParts[1]?.split(/\s+/)[0]?.trim() || "注目コスメB";

  const a8A = a8AffiliateMap[`/comparisons/${comp.id}#itemA`];
  const a8B = a8AffiliateMap[`/comparisons/${comp.id}#itemB`];

  const compArtA = {
    ...(rawArtA || {}),
    id: comp.productItemCodeA,
    title: rawArtA?.title || inferredNameA,
    productName: rawArtA?.productName || inferredNameA,
    yahooAffiliateUrl: yahooAffiliateMap[`/comparisons/${comp.id}#itemA`] || null,
    a8AffiliateUrl: a8A ? a8A.url : (rawArtA?.a8AffiliateUrl || null),
    a8Pixel: a8A ? a8A.pixel : (rawArtA?.a8Pixel || null),
    a8CtaText: a8A ? a8A.ctaText : (rawArtA?.a8CtaText || "公式サイトで見る")
  };
  const compArtB = {
    ...(rawArtB || {}),
    id: comp.productItemCodeB,
    title: rawArtB?.title || inferredNameB,
    productName: rawArtB?.productName || inferredNameB,
    yahooAffiliateUrl: yahooAffiliateMap[`/comparisons/${comp.id}#itemB`] || null,
    a8AffiliateUrl: a8B ? a8B.url : (rawArtB?.a8AffiliateUrl || null),
    a8Pixel: a8B ? a8B.pixel : (rawArtB?.a8Pixel || null),
    a8CtaText: a8B ? a8B.ctaText : (rawArtB?.a8CtaText || "公式サイトで見る")
  };

  const compPriceBoxesHtml = `
    <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(280px, 1fr));gap:16px;margin:24px 0;">
      <div>
        <div style="font-size:0.85rem;font-weight:900;color:#e11d48;margin-bottom:6px;">【ENTRY A】 ${escapeHtml(compArtA.productName || compArtA.title)}</div>
        ${buildThreeMallPriceBoxHtml(compArtA)}
      </div>
      <div>
        <div style="font-size:0.85rem;font-weight:900;color:#4f46e5;margin-bottom:6px;">【ENTRY B】 ${escapeHtml(compArtB.productName || compArtB.title)}</div>
        ${buildThreeMallPriceBoxHtml(compArtB)}
      </div>
    </div>`;

  const bodyHtml = `
    <div style="min-height:100vh;background-color:#fdfaf8;font-family:sans-serif;color:#0f172a;padding:16px 8px;">
      <article style="max-width:860px;margin:0 auto;background:#fff;padding:20px 14px;border-radius:24px;border:1px solid #ffe4e6;">
        <nav style="font-size:0.8rem;color:#64748b;margin-bottom:16px;">
          <a href="/">コスメTOP</a> / <a href="/comparisons">VS比較対決一覧</a> / <span>${title}</span>
        </nav>
        ${prBannerHtml}
        <h1 style="font-size:1.8rem;line-height:1.4;color:#0f172a;font-weight:900;margin-bottom:12px;margin-top:16px;">${title}</h1>
        <p style="color:#475569;font-size:1rem;line-height:1.7;margin-bottom:20px;">${escapeHtml(comp.subtitle || '')}</p>
        ${compPriceBoxesHtml}
        <div style="background:#0f172a;color:#fff;padding:20px;border-radius:16px;margin-bottom:24px;">
          <strong style="color:#fcd34d;display:block;margin-bottom:6px;">対決結論 (VERDICT)</strong>
          <p style="margin:0;line-height:1.7;">${escapeHtml(comp.verdictSummary || '')}</p>
        </div>
        ${pointsHtml}
        <div class="comparison-body" style="line-height:1.85;color:#334155;">
          ${parsedBody}
        </div>
        ${buildLinkBoostHtml('/comparisons/' + comp.id)}
      </article>
    </div>
  `;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        "headline": title,
        "description": description,
        "image": image,
        "datePublished": comp.createdAt || "2026-10-01",
        "author": { "@type": "Organization", "name": "Qualia 美容分析室" },
        "mainEntityOfPage": canonicalUrl
      },
      {
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "コスメTOP", "item": "https://qualia-navi.vercel.app" },
          { "@type": "ListItem", "position": 2, "name": "VS比較一覧", "item": "https://qualia-navi.vercel.app/comparisons" },
          { "@type": "ListItem", "position": 3, "name": title, "item": canonicalUrl }
        ]
      }
    ]
  };

  const customHtml = buildHtmlPage({ title, description, canonicalUrl, image, jsonLd, bodyHtml });
  writeRouteFiles(['comparisons', comp.id], customHtml);
  prerenderedCount++;
});

// 3. 全315件のブログ・特集ページの完全セマンティックHTMLプリレンダリング
blogs.forEach((blog) => {
  if (!blog.id) return;
  const canonicalUrl = `https://qualia-navi.vercel.app/features/${blog.id}`;
  const title = escapeHtml(blog.title);
  const description = escapeHtml(blog.description || blog.introText || blog.subtitle || `${blog.title}の特選ガイド。`);
  const image = normalizeImageUrl(blog.coverImage);
  const parsedBody = markdownToSemanticHtml(blog.contentMarkdown || '');

  // 特集ページ（/features/）ではランキング1位（主題商品）のデータまたは特集自体のyahooAffiliateUrlを渡す
  let featurePriceBoxTarget = blog;
  if (Array.isArray(blog.recommendedItemCodes) && blog.recommendedItemCodes.length > 0) {
    const rank1Code = blog.recommendedItemCodes[0];
    const rank1Art = articles.find(a => a.id === rank1Code || a.itemCode === rank1Code);
    if (rank1Art) {
      featurePriceBoxTarget = {
        ...rank1Art,
        yahooAffiliateUrl: blog.yahooAffiliateUrl || rank1Art.yahooAffiliateUrl,
        a8AffiliateUrl: blog.a8AffiliateUrl || rank1Art.a8AffiliateUrl || null,
        a8Pixel: blog.a8Pixel || rank1Art.a8Pixel || null,
        a8CtaText: blog.a8CtaText || rank1Art.a8CtaText || "公式サイトで見る"
      };
    } else {
      featurePriceBoxTarget = {
        ...blog,
        a8AffiliateUrl: blog.a8AffiliateUrl || null,
        a8Pixel: blog.a8Pixel || null,
        a8CtaText: blog.a8CtaText || "公式サイトで見る"
      };
    }
  }

  const bodyHtml = `
    <div style="min-height:100vh;background-color:#fdfaf8;font-family:sans-serif;color:#0f172a;padding:16px 8px;">
      <article style="max-width:860px;margin:0 auto;background:#fff;padding:20px 14px;border-radius:24px;border:1px solid #ffe4e6;">
        <nav style="font-size:0.8rem;color:#64748b;margin-bottom:16px;">
          <a href="/">コスメTOP</a> / <a href="/features">特集記事一覧</a> / <span>${title}</span>
        </nav>
        ${prBannerHtml}
        <h1 style="font-size:1.8rem;line-height:1.4;color:#0f172a;font-weight:900;margin-bottom:12px;margin-top:16px;">${title}</h1>
        <p style="color:#475569;font-size:1rem;line-height:1.7;margin-bottom:24px;">${escapeHtml(blog.subtitle || blog.introText || '')}</p>
        ${buildThreeMallPriceBoxHtml(featurePriceBoxTarget)}
        ${buildTocHtml(blog.contentMarkdown || '')}
        <div class="blog-body" style="line-height:1.85;color:#334155;">
          ${parsedBody}
        </div>
        ${(/美顔器|美容家電|EMS|スチーマー|ウォーターピーリング|マッサージガン|リフトブラシ|電気バリブラシ|ヘッドスパ|ドライヤー|ヘアアイロン|ヒートブラシ|超音波アイロン/.test(`${blog.title || ''} ${blog.subtitle || ''}`) && !['feat-face-pointer-7th-furusato-2026', 'feat-furusato-tax-beauty', 'feat-furusato-tax-beauty-20'].includes(blog.id)) ? facePointerLinkHtml : ''}
        ${buildLinkBoostHtml('/features/' + blog.id)}
      </article>
    </div>
  `;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        "headline": title,
        "description": description,
        "image": image,
        "datePublished": blog.createdAt || "2026-10-01",
        "dateModified": blog.updatedAt || blog.createdAt || "2026-10-01",
        "author": { "@type": "Person", "name": blog.authorName || "橘 えりか" },
        "mainEntityOfPage": canonicalUrl
      },
      {
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "コスメTOP", "item": "https://qualia-navi.vercel.app" },
          { "@type": "ListItem", "position": 2, "name": "特集記事一覧", "item": "https://qualia-navi.vercel.app/features" },
          { "@type": "ListItem", "position": 3, "name": title, "item": canonicalUrl }
        ]
      }
    ]
  };

  const blogFaqs = extractFaqsFromMarkdown(blog.contentMarkdown || '');
  if (blogFaqs.length > 0) {
    jsonLd["@graph"].push({
      "@type": "FAQPage",
      "@id": `${canonicalUrl}#faq`,
      "mainEntity": blogFaqs.map(faq => ({
        "@type": "Question",
        "name": faq.question,
        "acceptedAnswer": { "@type": "Answer", "text": faq.answer }
      }))
    });
  }

  const customHtml = buildHtmlPage({ title, description, canonicalUrl, image, jsonLd, bodyHtml });
  writeRouteFiles(['features', blog.id], customHtml);
  // [2026-12-10] blogs/blog/slug形式のエイリアス書き出しを停止（vercel.jsonの301で正規URLへ寄せる）

  // 特集エイリアスマッピング（Yahooアフィリ指示ファイル記載の別名スラッグ対応）
  const FEATURE_ALIASES = {
    'feat-winter-holiday-coffret-makeup-collection-2026': ['feat-winter-holiday-coffret-gift-guide-2026', 'winter-holiday-coffret-gift-guide-2026'],
    'feat-winter-holiday-coffret-makeup-kit-2026': ['feat-winter-holiday-makeup-coffret-2026', 'winter-holiday-makeup-coffret-2026'],
    'feat-winter-hydrating-scalp-lotion-serum-relief-2026': ['feat-winter-dry-scalp-care-moisturizing-2026', 'winter-dry-scalp-care-moisturizing-2026'],
    'feat-winter-medicinal-scalp-moisture-lotion-ceramide-2026': ['feat-winter-scalp-care-dry-itchy-2026', 'winter-scalp-care-dry-itchy-2026'],
    'feat-winter-neck-decollete-firming-cream-care-2026': ['feat-winter-neck-decollete-firming-care-2026', 'winter-neck-decollete-firming-care-2026'],
    'feat-winter-neck-decollete-wrinkle-firming-cream-2026': ['feat-winter-neck-decollete-firming-cream-2026', 'winter-neck-decollete-firming-cream-2026'],
    'feat-winter-microneedle-hyaluron-patch-wrinkle-repair-2026': ['feat-winter-microneedle-patch-eye-care-2026', 'winter-microneedle-patch-eye-care-2026'],
    'feat-winter-micro-needle-patch-hyaluronic-acid-anti-wrinkle-2026': ['feat-winter-microneedle-patch-under-eye-care-2026', 'winter-microneedle-patch-under-eye-care-2026'],
    'feat-winter-hand-cream-nail-oil-repair-2026': ['feat-winter-hand-cream-drugstore-budget-2026', 'winter-hand-cream-drugstore-budget-2026'],
    'feat-winter-medicinal-hand-cream-repair-moist-balm-2026': ['feat-winter-hand-cream-medicated-care-2026', 'winter-hand-cream-medicated-care-2026'],
    'feat-winter-hydrating-tone-up-cc-serum-bb-cream-2026': ['feat-winter-hydrating-tone-up-cc-serum-bb-2026', 'winter-hydrating-tone-up-cc-serum-bb-2026']
  };

  // [2026-12-10] FEATURE_ALIASES のエイリアス書き出しを停止（301は vercel.json 側）

  prerenderedCount++;
});

// 4. インデックス一覧ページ（/features, /comparisons, /sitemap）のプリレンダリング
const featuresIndexHtml = buildHtmlPage({
  title: 'コスメ・美容 特集記事一覧｜10選・お悩み別ガイド | Qualia Navi',
  description: 'プロ厳選10選や悩み別・成分別・パーソナルカラー別の特集記事全315本以上を網羅。Qualia 美容分析室による確認レポート一覧。',
  canonicalUrl: 'https://qualia-navi.vercel.app/features',
  image: 'https://qualia-navi.vercel.app/images/og-default.svg',
  jsonLd: { "@context": "https://schema.org", "@type": "CollectionPage", "name": "コスメ・美容 特集記事一覧", "url": "https://qualia-navi.vercel.app/features" },
  bodyHtml: `<main style="max-width:1000px;margin:0 auto;padding:24px;"><h1>コスメ・美容 特集記事一覧</h1><ul>${blogs.map(b => `<li><a href="/features/${b.id}">${escapeHtml(b.title)}</a></li>`).join('')}</ul></main>`
});
writeRouteFiles(['features'], featuresIndexHtml);

const comparisonsIndexHtml = buildHtmlPage({
  title: `人気コスメVS比較記事一覧（全${comparisons.length}件） | Qualia Navi`,
  description: 'お悩みや目的別に人気コスメをガチンコ比較！成分・使用感・コスパの違いを多角的に分析し、あなたにピッタリの1本を見つけます。',
  canonicalUrl: 'https://qualia-navi.vercel.app/comparisons',
  image: 'https://qualia-navi.vercel.app/images/og-default.svg',
  jsonLd: { "@context": "https://schema.org", "@type": "CollectionPage", "name": "人気コスメVS対決・徹底比較記事一覧", "url": "https://qualia-navi.vercel.app/comparisons" },
  bodyHtml: `<main style="max-width:1000px;margin:0 auto;padding:24px;"><h1>人気コスメVS対決・徹底比較記事一覧</h1><ul>${comparisons.map(c => `<li><a href="/comparisons/${c.id}">${escapeHtml(c.title)}</a></li>`).join('')}</ul></main>`
});
writeRouteFiles(['comparisons'], comparisonsIndexHtml);

// 4.1. サイトマップ（/sitemap）のプリレンダリング
const sitemapHtml = buildHtmlPage({
  title: 'サイトマップ・全コンテンツインデックス | Qualia Navi',
  description: 'Qualia Naviの全記事・美肌特集・VS徹底比較検証・コスメ図鑑の完全サイトマップインデックス。',
  canonicalUrl: 'https://qualia-navi.vercel.app/sitemap',
  image: 'https://qualia-navi.vercel.app/images/og-default.svg',
  jsonLd: { "@context": "https://schema.org", "@type": "CollectionPage", "name": "Qualia Navi サイトマップ", "url": "https://qualia-navi.vercel.app/sitemap" },
  bodyHtml: `<main style="max-width:1000px;margin:0 auto;padding:24px;">
    <h1>サイトマップ・全コンテンツインデックス</h1>
    <section>
      <h2>特集記事 (${blogs.length}件)</h2>
      <ul>${blogs.slice(0, 50).map(b => `<li><a href="/features/${b.id}">${escapeHtml(b.title)}</a></li>`).join('')}</ul>
    </section>
    <section>
      <h2>VS比較検証 (${comparisons.length}件)</h2>
      <ul>${comparisons.slice(0, 50).map(c => `<li><a href="/comparisons/${c.id}">${escapeHtml(c.title)}</a></li>`).join('')}</ul>
    </section>
    <section>
      <h2>コスメ図鑑 (${articles.length}件)</h2>
      <ul>${articles.slice(0, 100).map(a => `<li><a href="/articles/${a.id}">${escapeHtml(a.productName || a.title)}</a></li>`).join('')}</ul>
    </section>
  </main>`
});
writeRouteFiles(['sitemap'], sitemapHtml);

// 4.2. 専属アナリスト一覧（/authors）と著者詳細12件のプリレンダリング
// 著者プロフィールは src/data.ts の AUTHOR_PROFILES が正本。サイトマップ掲載IDと一致させる。
const authorProfiles = (() => {
  const dataTs = fs.readFileSync(path.join(projectRoot, 'src', 'data.ts'), 'utf8');
  const start = dataTs.indexOf('export const AUTHOR_PROFILES');
  if (start < 0) throw new Error('AUTHOR_PROFILES not found in src/data.ts');
  const end = dataTs.indexOf('\n];', start);
  const seg = dataTs.slice(start, end);
  const profiles = [];
  const objRe = /\{\s*\n\s*id: '(author-[^']+)'([\s\S]*?)\n\s*\}/g;
  let m;
  while ((m = objRe.exec(seg)) !== null) {
    const body = m[2];
    const field = (name) => {
      const fm = body.match(new RegExp(name + ": '([^']*)'"));
      return fm ? fm[1] : '';
    };
    const years = body.match(/experienceYears: (\d+)/);
    const subs = body.match(/subDepartments: \[([^\]]*)\]/);
    profiles.push({
      id: m[1],
      name: field('name'),
      role: field('role'),
      avatarUrl: field('avatarUrl'),
      avatarAlt: field('avatarAlt'),
      bio: field('bio'),
      specialty: field('specialty'),
      collectionCount: field('collectionCount'),
      experienceYears: years ? years[1] : '',
      assignedDepartment: field('assignedDepartment'),
      subDepartments: subs ? Array.from(subs[1].matchAll(/'([^']*)'/g)).map((x) => x[1]) : []
    });
  }
  if (profiles.length !== 12) throw new Error('AUTHOR_PROFILES count=' + profiles.length + ' expected 12');
  return profiles;
})();

const authorsHtml = buildHtmlPage({
  title: 'Qualia 美容分析室 メンバー一覧（編集長・アナリスト12名） | Qualia Navi',
  description: 'Qualia Naviの統括編集長・美容編集長および日本人コスメコレクター10名による専門アナリストチームのプロフィール紹介です。',
  canonicalUrl: 'https://qualia-navi.vercel.app/authors',
  image: 'https://qualia-navi.vercel.app/images/og-default.svg',
  jsonLd: { "@context": "https://schema.org", "@type": "AboutPage", "name": "Qualia 美容分析室 メンバー一覧", "url": "https://qualia-navi.vercel.app/authors" },
  bodyHtml: `<main style="max-width:1000px;margin:0 auto;padding:24px;">
    <h1>Qualia 美容分析室 メンバー一覧</h1>
    <p>コスメの長期間実体験テストや使用感比較に基づき、客観的で信頼性の高い検証レポートを発信する専門アナリストチームです。</p>
    <ul>
      ${authorProfiles.map((a) => `<li><a href="/authors/${a.id}">${escapeHtml(a.name)} (${escapeHtml(a.role)})</a> - ${escapeHtml(a.specialty)}</li>`).join('\n      ')}
    </ul>
  </main>`
});
writeRouteFiles(['authors'], authorsHtml);

authorProfiles.forEach((author) => {
  const authoredBlogs = blogs.filter((b) => b.authorId === author.id || b.authorName === author.name).slice(0, 8);
  const blogListHtml = authoredBlogs.length > 0 ? `
    <section>
      <h2>${escapeHtml(author.name)}が執筆・監修した特集記事</h2>
      <ul>
        ${authoredBlogs.map((b) => `<li><a href="/features/${b.id}">${escapeHtml(b.title)}</a></li>`).join('\n        ')}
      </ul>
    </section>` : '';
  const subHtml = author.subDepartments.length > 0
    ? `<p>得意領域: ${author.subDepartments.map((s) => escapeHtml(s)).join(' / ')}</p>` : '';
  const authorHtml = buildHtmlPage({
    title: `${author.name} (${author.role}) プロフィール・担当検証記事 | Qualia 美容分析室`,
    description: escapeHtml(author.bio),
    canonicalUrl: `https://qualia-navi.vercel.app/authors/${author.id}`,
    image: author.avatarUrl || 'https://qualia-navi.vercel.app/images/og-default.svg',
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "ProfilePage",
      "url": `https://qualia-navi.vercel.app/authors/${author.id}`,
      "mainEntity": {
        "@type": "Person",
        "name": author.name,
        "jobTitle": author.role,
        "description": author.bio,
        "image": author.avatarUrl,
        "url": `https://qualia-navi.vercel.app/authors/${author.id}`,
        "worksFor": { "@type": "Organization", "name": "Qualia 美容分析室" }
      }
    },
    bodyHtml: `<main style="max-width:900px;margin:0 auto;padding:24px;">
    <p><a href="/authors">メンバー一覧へ戻る</a></p>
    <h1>${escapeHtml(author.name)}</h1>
    <p>${escapeHtml(author.role)}</p>
    ${author.avatarUrl ? `<img src="${escapeHtml(author.avatarUrl)}" alt="${escapeHtml(author.avatarAlt || author.name)}" width="112" height="112" loading="lazy" decoding="async" referrerpolicy="no-referrer" />` : ''}
    <p>専門ジャンル: ${escapeHtml(author.specialty)}${author.experienceYears ? ` ・ 検証経験 ${escapeHtml(author.experienceYears)}年` : ''}${author.collectionCount ? ` ・ ${escapeHtml(author.collectionCount)}` : ''}</p>
    <p>${escapeHtml(author.bio)}</p>
    <section>
      <h2>担当部門・得意領域</h2>
      <p>メイン担当: ${escapeHtml(author.assignedDepartment)}</p>
      ${subHtml}
    </section>
    ${blogListHtml}
  </main>`
  });
  writeRouteFiles(['authors', author.id], authorHtml);
});
console.log('[Prerender] 著者詳細ページ ' + authorProfiles.length + '件を生成: ' + authorProfiles.map((a) => a.id).join(', '));

// 4.3. 404 Not Found ページの静的生成 (Vercelエッジ対応)
const notFoundHtml = buildHtmlPage({
  title: '404 ページが見つかりませんでした | Qualia Navi',
  description: 'お探しのページは見つかりませんでした。',
  canonicalUrl: 'https://qualia-navi.vercel.app/404',
  image: 'https://qualia-navi.vercel.app/images/og-default.svg',
  bodyHtml: `<main style="max-width:700px;margin:60px auto;text-align:center;padding:24px;">
    <h1>404 - ページが見つかりませんでした</h1>
    <p>アクセスされたページは移動または削除された可能性があります。</p>
    <p><a href="/" style="color:#e11d48;font-weight:700;">コスメ図鑑トップページへ戻る</a></p>
  </main>`
});
fs.writeFileSync(path.join(distDir, '404.html'), notFoundHtml, 'utf8');
writeRouteFiles(['404'], notFoundHtml);

// 4.5. 10〜1月 季節別SEOランキングハブの静的プリレンダリング
const seasonalRankingRoutes = [
  {
    path: ['ranking', 'autumn-cosme'],
    blogId: 'feat-autumn-cosmetics-guide-45-series-hub',
    title: '秋コスメ特集まとめ｜乾燥・寒暖差・パーツケア悩み別45特集 | Qualia Navi',
    desc: '秋の急な乾燥や寒暖差ゆらぎに負けない秋コスメ45大特集・450選を完全網羅。楽天市場の最新価格・レビュー徹底比較。'
  },
  {
    path: ['ranking', 'holiday-coffret'],
    blogId: 'feat-winter-holiday-coffret-makeup-collection-2026',
    title: 'ホリデーコフレ残り在庫の確認順序｜定価超えで買う前に見る10選の記録 | Qualia Navi',
    dateModified: '2027-01-01',
    desc: '欲しかったホリデーコフレが年明けにまだ買えるか迷う人へ。公式・正規取扱の在庫確認順序、定価より高い出品の見方、福袋や春コスメへ切り替える判断と来季の選び方を、10選の中身・価格記録とあわせて整理しました。'
  },
  {
    path: ['ranking', 'gift-selection'],
    blogId: 'feat-winter-holiday-cosmetics-gift-guide-2026',
    title: 'ホリデーギフトコスメ10選｜予算3,000円〜1万円 | Qualia Navi',
    desc: '女友達や大切な人へ、または1年頑張った自分へのご褒美に。予算別に失敗しない冬のホリデーギフト名品を徹底比較。'
  },
  {
    path: ['ranking', 'winter-skincare'],
    blogId: 'feat-winter-sheet-mask-face-pack-2026',
    title: '高保湿フェイスパック＆シートマスクおすすめ10選 | Qualia Navi',
    desc: '真冬の過酷な乾燥・暖房ダメージを救う高保湿シートマスク＆フェイスパック名品10選。ぷるぷる水光肌を取り戻す決定版。'
  }
];

seasonalRankingRoutes.forEach(r => {
  const targetBlog = blogs.find(b => b.id === r.blogId) || blogs[0];
  const pageHtml = buildHtmlPage({
    title: r.title,
    description: r.desc,
    canonicalUrl: `https://qualia-navi.vercel.app/${r.path.join('/')}`,
    image: normalizeImageUrl(targetBlog.coverImage),
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "Article",
      "headline": r.title,
      "description": r.desc,
      "datePublished": "2026-10-15",
      "dateModified": r.dateModified || "2026-10-19",
      "mainEntityOfPage": `https://qualia-navi.vercel.app/${r.path.join('/')}`
    },
    bodyHtml: `<main style="max-width:1000px;margin:0 auto;padding:24px;"><h1>${escapeHtml(r.title)}</h1><p>${escapeHtml(r.desc)}</p><div class="article-content">${markdownToSemanticHtml(targetBlog.contentMarkdown || '')}</div></main>`
  });
  writeRouteFiles(r.path, pageHtml);
  prerenderedCount++;
});

// 5. トップページの静的セマンティックHTML＆WebSite/Organization構造化データ
const topCanonicalUrl = "https://qualia-navi.vercel.app";
const topTitle = "Qualia Navi｜プチプラ・デパコス・韓国コスメの比較検証メディア";
const topDesc = "透明感引き立つ最新スキンケア、デパコス・プチプラ、話題の韓国コスメをQualia美容分析室が確認！楽天市場の最安値・口コミ情報をリアルタイムナビゲート。";
const topJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": "https://qualia-navi.vercel.app/#website",
      "url": "https://qualia-navi.vercel.app",
      "name": "Qualia Navi (クオリア・ナビ)",
      "description": topDesc,
      "inLanguage": "ja",
      "potentialAction": {
        "@type": "SearchAction",
        "target": {
          "@type": "EntryPoint",
          "urlTemplate": "https://qualia-navi.vercel.app/?search={search_term_string}"
        },
        "query-input": "required name=search_term_string"
      }
    },
    {
      "@type": "Organization",
      "@id": "https://qualia-navi.vercel.app/#organization",
      "name": "Qualia Navi (クオリア・ナビ)",
      "url": "https://qualia-navi.vercel.app",
      "logo": {
        "@type": "ImageObject",
        "url": "https://qualia-navi.vercel.app/images/og-default.svg"
      }
    }
  ]
};

const topFeaturedArticles = articles.slice(0, 18);
const topArticlesCards = topFeaturedArticles.map(a => `
  <article style="background:#ffffff;border:1px solid #f1f5f9;border-radius:16px;padding:16px;">
    <span style="font-size:0.75rem;font-weight:700;color:#e11d48;background:#fff1f2;padding:4px 8px;border-radius:6px;display:inline-block;margin-bottom:8px;">
      ${escapeHtml(a.categoryLabel || a.category || '注目コスメ')}
    </span>
    <h3 style="font-size:0.95rem;font-weight:700;line-height:1.4;margin:0 0 8px;color:#0f172a;">
      <a href="/articles/${a.id || a.slug}" style="color:#0f172a;text-decoration:none;">
        ${escapeHtml(a.title || a.productName)}
      </a>
    </h3>
    <p style="font-size:0.8rem;color:#64748b;line-height:1.5;margin:0;">
      ${escapeHtml((a.introText || a.description || '').slice(0, 120))}
    </p>
  </article>
`).join('');

// [2026-12-14] トップから主要案件・着地ページへの静的導線（監査24件のうち優先23件）
const topOfferFeatureIds = [
  'feat-winter-salon-grade-repair-shampoo-treatment-set-2026',
  'feat-winter-heat-brush-straightener-hair-iron-2026',
  'feat-winter-deep-repair-hair-mask-salon-2026',
  'feat-winter-ipl-hair-removal-device-smooth-skin-2026',
  'feat-winter-warm-fragrance-perfume-how-to-2026',
  'feat-winter-niacinamide-retinol-serum-order-2026',
  'feat-winter-brightening-serum-how-to-choose-2026',
  'feat-winter-outbath-treatment-milk-oil-difference-2026',
  'feat-winter-zen-place-yoga-trial-guide-2026',
  'feat-winter-shoulder-stiffness-daily-habits-2026',
  'feat-winter-haricchi-premium-rich-plus-guide-2026',
  'feat-winter-moist-patch-needle-guide-2026',
  'feat-winter-mirable-zero-shower-head-guide-2026',
  'feat-winter-laeisis-skincare-guide-2026',
  'feat-winter-orbis-clearfull-guide-2026',
  'feat-winter-orbis-cleansing-oil-guide-2026',
  'feat-winter-orbis-amber-guide-2026',
  'feat-winter-orbis-brightening-serum-guide-2026',
  'feat-winter-orbis-aquanist-guide-2026',
  'feat-winter-aging-care-lotion-how-to-use-2026',
  'feat-winter-carbonic-acid-pack-how-to-2026',
  'feat-winter-ceramide-apply-or-drink-2026',
  'feat-winter-needle-patch-how-to-frequency-2026'
];
const topOfferCards = topOfferFeatureIds
  .map((id) => blogs.find((b) => b.id === id))
  .filter(Boolean)
  .map((b) => `
    <article style="background:#ffffff;border:1px solid #ffe4e6;border-radius:16px;padding:16px;">
      <h3 style="font-size:0.95rem;font-weight:700;line-height:1.4;margin:0 0 8px;color:#0f172a;">
        <a href="/features/${b.id}" style="color:#0f172a;text-decoration:none;">${escapeHtml(b.title)}</a>
      </h3>
      <p style="font-size:0.8rem;color:#64748b;line-height:1.5;margin:0;">${escapeHtml((b.subtitle || b.introText || '').slice(0, 90))}</p>
    </article>`)
  .join('');

const topBodyHtml = `
  <div style="min-height:100vh;background-color:#fdfaf8;font-family:sans-serif;color:#0f172a;padding:16px 8px;">
    <header style="max-width:1100px;margin:0 auto 32px;text-align:center;">
      <h1 style="font-size:2rem;font-weight:900;color:#0f172a;margin-bottom:12px;">${topTitle}</h1>
      <p style="color:#475569;font-size:1.05rem;line-height:1.7;max-width:800px;margin:0 auto;">${topDesc}</p>
      <nav style="display:flex;justify-content:center;gap:16px;margin-top:20px;flex-wrap:wrap;">
        <a href="/features" style="color:#e11d48;font-weight:700;">コスメ特集 (${blogs.length}件)</a>
        <a href="/comparisons" style="color:#e11d48;font-weight:700;">VS比較検証 (${comparisons.length}件)</a>
        <a href="/sitemap" style="color:#e11d48;font-weight:700;">全記事サイトマップ (${articles.length}件)</a>
      </nav>
    </header>
    <main style="max-width:1100px;margin:0 auto;">
      <section style="background:#fff1f2;border:2px solid #fda4af;border-radius:20px;padding:28px;margin-bottom:32px;">
        <p style="display:inline-block;background:#e11d48;color:#fff;font-size:0.75rem;font-weight:800;padding:3px 10px;border-radius:9999px;margin:0 0 10px;">2026年12月31日まで</p>
        <h2 style="font-size:1.35rem;font-weight:800;color:#be123c;margin:0 0 12px;">ふるさと納税で美容品｜高単価美容家電の選び方</h2>
        <p style="color:#475569;font-size:0.95rem;line-height:1.7;margin:0 0 16px;">通常26,800円のペン型美顔器「The FACE POiNTER 7th（ポスポス）」など、ふるさと納税の返礼品で選べる美容品・美容家電を徹底解説します（自己負担2,000円は控除上限の範囲内なら）。</p>
        <p style="margin:0;display:flex;gap:12px;flex-wrap:wrap;">
          <a href="/features/feat-face-pointer-7th-furusato-2026" style="display:inline-block;background:#e11d48;color:#fff;font-weight:800;font-size:0.9rem;padding:10px 18px;border-radius:9999px;text-decoration:none;">FACE POiNTER 7th特集を見る →</a>
          <a href="/features/feat-furusato-tax-beauty" style="display:inline-block;background:#fff;color:#be123c;font-weight:800;font-size:0.9rem;padding:10px 18px;border-radius:9999px;text-decoration:none;border:1px solid #fda4af;">ふるさと納税で美容品を見る →</a>
        </p>
      </section>
      <section style="background:#fff;border:1px solid #ffe4e6;border-radius:20px;padding:28px;margin-bottom:32px;">
        <h2 style="font-size:1.35rem;font-weight:800;color:#be123c;margin:0 0 8px;">悩み別ガイド・注目ブランドの特徴と使い方</h2>
        <p style="color:#475569;font-size:0.95rem;line-height:1.7;margin:0 0 20px;">美白美容液の選び方、家庭用IPL光美容器、オルビス各シリーズ、ヨガ体験や肩こり対策など、悩みから読めるガイドをまとめました。</p>
        <div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(300px, 1fr));gap:16px;">
          ${topOfferCards}
        </div>
      </section>
      <section style="background:#fff;border:1px solid #ffe4e6;border-radius:20px;padding:28px;margin-bottom:32px;">
        <h2 style="font-size:1.35rem;font-weight:800;color:#be123c;margin:0 0 20px;">注目コスメ検証レビュー</h2>
        <div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(300px, 1fr));gap:16px;">
          ${topArticlesCards}
        </div>
      </section>
    </main>
  </div>
`;

const topCustomHtml = buildHtmlPage({
  title: topTitle,
  description: topDesc,
  canonicalUrl: topCanonicalUrl,
  image: 'https://qualia-navi.vercel.app/images/og-default.svg',
  jsonLd: topJsonLd,
  bodyHtml: topBodyHtml
});

fs.writeFileSync(path.join(distDir, "index.html"), topCustomHtml, "utf8");

// 4. 固定ページ (privacy, about, contact) のセマンティックHTMLプリレンダリング
const staticPages = [
  {
    route: 'privacy',
    title: 'プライバシーポリシー | Qualia Navi',
    desc: 'Qualia Naviの個人情報保護方針、広告配信およびアフィリエイトプログラム参加開示、Cookie等の取り扱いについて定めたプライバシーポリシーです。',
    body: `
      <div style="max-width:800px;margin:40px auto;padding:24px;font-family:sans-serif;color:#1e293b;line-height:1.7;">
        <h1 style="font-size:1.8rem;font-weight:900;color:#0f172a;border-bottom:2px solid #fda4af;padding-bottom:12px;">プライバシーポリシー</h1>
        <p style="font-size:0.85rem;color:#64748b;">制定日：2026年4月1日 / 最終改定日：2026年11月25日</p>
        <section style="margin-top:24px;">
          <h2 style="font-size:1.2rem;font-weight:800;color:#e11d48;">1. 個人情報の収集・利用目的</h2>
          <p>Qualia Naviでは、お問い合わせ等でお預かりした個人情報を回答・連絡のみに利用し、他の目的では利用しません。</p>
        </section>
        <section style="margin-top:24px;">
          <h2 style="font-size:1.2rem;font-weight:800;color:#e11d48;">2. 広告配信およびアフィリエイトプログラムについて</h2>
          <p>当サイトは楽天市場アフィリエイト、Amazonアソシエイト・プログラム（参加者）、Yahoo!ショッピング等のアフィリエイトプログラムに参加しており、適格販売により収入を得ています。</p>
        </section>
        <section style="margin-top:24px;">
          <h2 style="font-size:1.2rem;font-weight:800;color:#e11d48;">3. 免責事項・薬機法順守</h2>
          <p>化粧品の効能表現は化粧品の標榜可能範囲（56項目）を遵守しています。価格・在庫は各ショップで随時変動します。</p>
        </section>
        <p style="margin-top:32px;"><a href="/" style="color:#e11d48;font-weight:700;">トップページへ戻る</a></p>
      </div>
    `
  },
  {
    route: 'about',
    title: '当サイトについて（運営指針） | Qualia Navi',
    desc: 'Qualia Navi（クオリア・ナビ）の運営方針、コスメ検証基準、薬機法・景品表示法コンプライアンス指針についての紹介ページです。',
    body: `
      <div style="max-width:800px;margin:40px auto;padding:24px;font-family:sans-serif;color:#1e293b;line-height:1.7;">
        <h1 style="font-size:1.8rem;font-weight:900;color:#0f172a;border-bottom:2px solid #fda4af;padding-bottom:12px;">当サイトについて（運営指針）</h1>
        <p>Qualia Naviは、成分・処方設計・使用感スペック・主要モールの実売価格を多角的に分析し、納得して選べるコスメ情報をお届けする専門検証メディアです。</p>
        <p style="margin-top:32px;"><a href="/" style="color:#e11d48;font-weight:700;">トップページへ戻る</a></p>
      </div>
    `
  },
  {
    route: 'contact',
    title: 'お問い合わせ | Qualia Navi',
    desc: 'Qualia Naviに関するご質問、掲載内容へのご指摘・修正依頼、情報提供等のお問い合わせページです。',
    body: `
      <div style="max-width:800px;margin:40px auto;padding:24px;font-family:sans-serif;color:#1e293b;line-height:1.7;">
        <h1 style="font-size:1.8rem;font-weight:900;color:#0f172a;border-bottom:2px solid #fda4af;padding-bottom:12px;">お問い合わせ</h1>
        <p>掲載内容の修正依頼、ご意見等はフォームまたはメールにてご連絡ください。</p>
        <p style="margin-top:32px;"><a href="/" style="color:#e11d48;font-weight:700;">トップページへ戻る</a></p>
      </div>
    `
  }
];

for (const sp of staticPages) {
  const pageDir = path.join(distDir, sp.route);
  if (!fs.existsSync(pageDir)) fs.mkdirSync(pageDir, { recursive: true });
  const html = buildHtmlPage({
    title: sp.title,
    description: sp.desc,
    canonicalUrl: `https://qualia-navi.vercel.app/${sp.route}`,
    image: 'https://qualia-navi.vercel.app/images/og-default.svg',
    jsonLd: null,
    bodyHtml: sp.body
  });
  fs.writeFileSync(path.join(pageDir, 'index.html'), html, 'utf8');
}

console.log(`✨ [Prerender Completed] 全 ${prerenderedCount} ページ（個別記事:${articles.length}, 特集:${blogs.length}, 比較:${comparisons.length}）の静的SEO用完全セマンティックHTMLを出力しました！`);

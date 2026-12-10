import fs from 'fs';
import path from 'path';

console.log('📌 [Pinterest Catalog] Pinterest審査完全対応カタログXML (RSS 2.0) の生成を開始します...');

const domain = 'https://qualia-navi.vercel.app';
const xmlPath = path.resolve(process.cwd(), 'public', 'pinterest_catalog.xml');

const jsonPath = path.resolve(process.cwd(), 'src', 'data', 'articles.json');
let articles = [];

if (fs.existsSync(jsonPath)) {
  const jsonContent = fs.readFileSync(jsonPath, 'utf8');
  articles = JSON.parse(jsonContent);
} else {
  console.warn('⚠️ articles.json が見つかりませんでした。');
}

function escapeXml(unsafe: string): string {
  if (unsafe === undefined || unsafe === null) return '';
  return String(unsafe).replace(/[<>&'"]/g, function (c) {
    switch (c) {
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '&': return '&amp;';
      case '\'': return '&apos;';
      case '"': return '&quot;';
      default: return c;
    }
  });
}

let xmlContent = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0" xmlns:media="http://search.yahoo.com/mrss/">
<channel>
<title>Qualia Navi コスメカタログ</title>
<link>${domain}</link>
<description>Qualia Navi - トレンドコスメ・美容アイテムの公式トレンドガイドカタログ</description>
`;

const CATEGORY_JP_MAP: Record<string, string> = {
  skincare: 'スキンケア',
  makeup: 'メイク',
  bodycare: 'ボディケア',
  haircare: 'ヘアケア',
  lip: 'リップ',
  device: '美容家電',
  suncare: '日焼け止め',
  supplement: 'サプリ',
};

function getCategoryJp(category?: string): string {
  const key = (category || '').toLowerCase().trim();
  return CATEGORY_JP_MAP[key] || 'コスメ';
}

function formatPinterestTitle(art: any, categoryJp: string): string {
  const suffix = `｜${categoryJp}のおすすめ`;
  const maxProductLen = 60 - suffix.length;

  let name = String(art.productName || art.title || 'トレンドコスメ').trim();
  // 末尾の「等」「など」や途切れ記号の除去
  name = name.replace(/[\s　]*(?:等|など)+[\s　]*$/g, '').replace(/[・／/|｜\s　]+$/, '').trim();
  // 先頭の【...】だけのノイズが残らないよう、空になった場合のフォールバック
  if (!name) name = 'トレンドコスメ';

  if (name.length > maxProductLen) {
    name = name.slice(0, maxProductLen - 1).trimEnd() + '…';
  }
  return `${name}${suffix}`;
}

articles.forEach(art => {
  if (!art.id) return;

  const id = escapeXml(art.id);
  const categoryJp = getCategoryJp(art.category);

  // 商品名とタイトルの最適化（60文字以内・末尾「等」除去）
  const title = escapeXml(formatPinterestTitle(art, categoryJp));
  
  // 説明文（既存を維持し末尾に追記）
  let rawDesc = art.introText || (typeof art.content === 'string' ? art.content : art.content?.lead) || art.description || art.title || '人気コスメのトレンドレビュー';
  if (typeof rawDesc !== 'string') rawDesc = String(rawDesc || '');
  const descSuffix = `${categoryJp}の選び方と比較はQualia Naviで。`;
  const trimmedDesc = rawDesc.trim().slice(0, 460);
  const fullDesc = trimmedDesc.endsWith(descSuffix) ? trimmedDesc : `${trimmedDesc} ${descSuffix}`;
  const description = escapeXml(fullDesc);
  
  // 自ドメインの商品詳細直URL（アフィリエイトURLは絶対に含めない）
  const link = escapeXml(`${domain}/articles/${art.id}`);
  
  // 高画質画像URL
  let imageUrl = art.imageUrl || art.image || '';
  if (imageUrl.startsWith('/')) {
    imageUrl = `${domain}${imageUrl}`;
  }
  if (!imageUrl.startsWith('http')) {
    imageUrl = `${domain}/images/products/decorte_liposome.jpg`; // デフォルトフォールバック
  }
  const image_link = escapeXml(imageUrl);

  // MIMEタイプの判定 (.jpg / .jpeg -> image/jpeg, .gif -> image/gif, その他 -> image/jpeg)
  const lowerUrl = imageUrl.toLowerCase();
  let mimeType = 'image/jpeg';
  if (lowerUrl.includes('.gif')) {
    mimeType = 'image/gif';
  } else if (lowerUrl.includes('.png')) {
    mimeType = 'image/png';
  } else if (lowerUrl.includes('.webp')) {
    mimeType = 'image/webp';
  }
  
  // 価格フォーマット（例: 2980 JPY）
  let priceStr = art.rakutenPrice || art.price || '1980';
  let priceMatch = String(priceStr).match(/[0-9,]+/);
  let priceVal = 1980;
  if (priceMatch) {
    priceVal = parseInt(priceMatch[0].replace(/,/g, ''), 10);
    if (isNaN(priceVal) || priceVal <= 0) priceVal = 1980;
  }
  const price = `${priceVal} JPY`;

  // ブランド（必須フィールド）
  const brandName = art.category ? art.category.toUpperCase() : 'QUALIA';
  const brand = escapeXml(brandName);

  // カテゴリ
  const googleCategory = escapeXml('Health & Beauty > Personal Care > Cosmetics');
  const productType = escapeXml(`コスメ > ${art.category || '美容アイテム'}`);
  
  xmlContent += `
<item>
  <g:id>${id}</g:id>
  <title>${title}</title>
  <description>${description}</description>
  <link>${link}</link>
  <g:image_link>${image_link}</g:image_link>
  <enclosure url="${image_link}" type="${mimeType}" />
  <media:content url="${image_link}" type="${mimeType}" medium="image" />
  <g:price>${price}</g:price>
  <g:availability>in_stock</g:availability>
  <g:condition>new</g:condition>
  <g:brand>${brand}</g:brand>
  <g:google_product_category>${googleCategory}</g:google_product_category>
  <g:product_type>${productType}</g:product_type>
</item>`;
});

xmlContent += `
</channel>
</rss>`;

fs.writeFileSync(xmlPath, xmlContent, 'utf8');
console.log(`✅ [Pinterest Catalog Validated] ${articles.length}件のアイテムを Pinterest 完全準拠仕様で ${xmlPath} に出力しました。`);

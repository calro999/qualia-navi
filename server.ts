import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize server-side Gemini client with rotation across latest models
let ai: GoogleGenAI | null = null;
if (process.env.GEMINI_API_KEY) {
  ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
  console.log("Rakuten GO AI: Gemini API initialized successfully.");
} else {
  console.warn("Warning: GEMINI_API_KEY not found in environment variables. Running in mock mode.");
}

// 利用可能・最新Geminiモデルローテーション規則（1.5系は完全廃止・絶対使用禁止）
const LATEST_GEMINI_MODELS = [
  "gemini-4-hydrogen",
  "gemini-4-neon",
  "gemini-4-carbon",
  "gemini-4-argon",
  "gemini-3.8-flash",
  "gemini-3.7-flash",
  "gemini-3.6-flash",
  "gemini-3.5-flash",
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
  "gemini-2.5-pro"
];

let currentModelIndex = 0;
function getNextGeminiModel(): string {
  const model = LATEST_GEMINI_MODELS[currentModelIndex % LATEST_GEMINI_MODELS.length];
  currentModelIndex = (currentModelIndex + 1) % LATEST_GEMINI_MODELS.length;
  return model;
}

// Robots.txt for Search Engines and AI Crawlers (GEO / LLMO Optimized)
app.get("/robots.txt", (req, res) => {
  res.type("text/plain");
  const staticRobotsPath = path.join(process.cwd(), "public", "robots.txt");
  if (fs.existsSync(staticRobotsPath)) {
    return res.sendFile(staticRobotsPath);
  }

  const protocol = req.headers['x-forwarded-proto'] || 'http';
  const host = req.headers.host || 'localhost:3000';
  const baseUrl = `${protocol}://${host}`;

  res.send(`User-agent: *
Allow: /
Disallow: /host
Disallow: /api/

# AI Crawlers & Search Engines Allowed for GEO Optimization
User-agent: GPTBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: Google-Extended
Allow: /

Sitemap: ${baseUrl}/sitemap.xml
`);
});

// Dynamic / Static Sitemap.xml & llms.txt Handlers
import fs from "fs";
import { INITIAL_ARTICLES, INITIAL_BLOG_POSTS, INITIAL_COMPARISONS } from "./src/data";

app.get("/sitemap.xml", (req, res) => {
  res.type("application/xml");
  const staticSitemapPath = path.join(process.cwd(), "public", "sitemap.xml");
  if (fs.existsSync(staticSitemapPath)) {
    return res.sendFile(staticSitemapPath);
  }

  const protocol = req.headers['x-forwarded-proto'] || 'http';
  const host = req.headers.host || 'localhost:3000';
  const baseUrl = `${protocol}://${host}`;
  const now = new Date().toISOString().split('T')[0];

  let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
  xml += `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;
  xml += `  <url><loc>${baseUrl}/</loc><lastmod>${now}</lastmod><changefreq>daily</changefreq><priority>1.0</priority></url>\n`;
  xml += `  <url><loc>${baseUrl}/features</loc><lastmod>${now}</lastmod><changefreq>daily</changefreq><priority>0.95</priority></url>\n`;
  xml += `  <url><loc>${baseUrl}/comparisons</loc><lastmod>${now}</lastmod><changefreq>daily</changefreq><priority>0.95</priority></url>\n`;

  INITIAL_BLOG_POSTS.forEach(blog => {
    xml += `  <url><loc>${baseUrl}/features/${blog.id}</loc><lastmod>${now}</lastmod><changefreq>weekly</changefreq><priority>0.95</priority></url>\n`;
  });

  INITIAL_COMPARISONS.forEach(comp => {
    xml += `  <url><loc>${baseUrl}/comparisons/${comp.id}</loc><lastmod>${now}</lastmod><changefreq>weekly</changefreq><priority>0.95</priority></url>\n`;
  });

  INITIAL_ARTICLES.forEach(article => {
    xml += `  <url><loc>${baseUrl}/articles/${article.id}</loc><lastmod>${now}</lastmod><changefreq>weekly</changefreq><priority>0.85</priority></url>\n`;
  });

  xml += `</urlset>`;
  res.send(xml);
});

app.get("/llms.txt", (req, res) => {
  res.type("text/plain; charset=utf-8");
  const staticLlmsPath = path.join(process.cwd(), "public", "llms.txt");
  if (fs.existsSync(staticLlmsPath)) {
    return res.sendFile(staticLlmsPath);
  }

  const protocol = req.headers['x-forwarded-proto'] || 'http';
  const host = req.headers.host || 'localhost:3000';
  const baseUrl = `${protocol}://${host}`;

  let content = `# Qualia Navi (クオリア・ナビ) - プチプラ・デパコス・韓国コスメ徹底検証メディア\n\n`;
  INITIAL_ARTICLES.slice(0, 100).forEach(art => {
    content += `- [${art.title}](${baseUrl}/articles/${art.id}): 評価 ${art.starRating || 4.8}/5.0 | ${(art.introText || '').slice(0, 80)}...\n`;
  });

  res.send(content);
});

// 1. Health Status check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", aiEnabled: !!ai });
});

// 1.5 Real-time Rakuten API Integration Endpoints
app.get("/api/rakuten/search", async (req, res) => {
  const keyword = (req.query.keyword as string) || "コスメ";
  const appId = process.env.RAKUTEN_APP_ID || "1019659497150075756";
  const accessKey = process.env.RAKUTEN_ACCESS_KEY || "";
  const affiliateId = process.env.RAKUTEN_AFFILIATE_ID || "";

  const endpoints = [
    "https://openapi.rakuten.co.jp/ichibams/api/IchibaItem/Search/20260401",
    "https://app.rakuten.co.jp/services/api/IchibaItem/Search/20220601"
  ];

  for (const endpoint of endpoints) {
    try {
      const params: Record<string, string> = {
        applicationId: appId,
        keyword: keyword,
        sort: "standard",
        hits: "5",
        format: "json"
      };
      if (affiliateId) params.affiliateId = affiliateId;
      if (accessKey && endpoint.includes("openapi.rakuten")) params.accessKey = accessKey;

      const queryStr = new URLSearchParams(params).toString();
      const apiUrl = `${endpoint}?${queryStr}`;
      console.log(`[Server Rakuten API] Requesting: ${endpoint} for '${keyword}'...`);

      const apiRes = await fetch(apiUrl, {
        headers: { "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)" }
      });

      if (apiRes.ok) {
        const data = await apiRes.json();
        const items = data.Items || [];
        if (items.length > 0) {
          const item = items[0].Item || {};
          let rawImg = "";
          if (item.mediumImageUrls && item.mediumImageUrls.length > 0) {
            rawImg = item.mediumImageUrls[0].imageUrl || item.mediumImageUrls[0];
          }
          
          let normImg = rawImg;
          if (normImg.includes("thumbnail.image.rakuten.co.jp/@0_mall/")) {
            normImg = normImg.replace("https://thumbnail.image.rakuten.co.jp/@0_mall/", "https://shop.r10s.jp/").split("?_ex=")[0];
          } else if (normImg.includes("tshop.r10s.jp/")) {
            normImg = normImg.replace("https://tshop.r10s.jp/", "https://shop.r10s.jp/");
          }

          const priceVal = item.itemPrice ? `${item.itemPrice.toLocaleString()}円（税込）` : "オープン価格";
          const affUrl = item.affiliateUrl || item.itemUrl || `https://search.rakuten.co.jp/search/mall/${encodeURIComponent(keyword)}/`;

          return res.json({
            success: true,
            productName: keyword,
            title: item.itemName || keyword,
            imageUrl: normImg,
            affiliateUrl: affUrl,
            price: priceVal,
            starRating: item.reviewAverage ? parseFloat(item.reviewAverage) : 4.8,
            reviewCount: item.reviewCount || 1200,
            itemCode: item.itemCode
          });
        }
      }
    } catch (e) {
      console.warn(`[Server Rakuten API Error] ${endpoint}:`, e);
    }
  }

  // Fallback if API fails or keys absent
  const searchAffLink = `https://search.rakuten.co.jp/search/mall/${encodeURIComponent(keyword)}/`;
  res.json({
    success: false,
    productName: keyword,
    title: `【楽天市場公式】${keyword}`,
    imageUrl: "https://shop.r10s.jp/rakuten24/cabinet/351/4909978163351.jpg",
    affiliateUrl: searchAffAffiliateUrl(keyword, affiliateId),
    price: "楽天市場で最新価格を見る",
    starRating: 4.8,
    reviewCount: 2400
  });
});

function searchAffAffiliateUrl(keyword: string, affiliateId: string): string {
  if (affiliateId) {
    return `https://hb.afl.rakuten.co.jp/hgc/${affiliateId}/?pc=${encodeURIComponent(`https://search.rakuten.co.jp/search/mall/${encodeURIComponent(keyword)}/`)}`;
  }
  return `https://search.rakuten.co.jp/search/mall/${encodeURIComponent(keyword)}/`;
}


// A robust list of gorgeous, high-resolution royalty-free stock mock product images by category to make everything look pristine and non-empty.
const CATEGORY_IMAGE_BANK: Record<string, string[]> = {
  gadgets: [
    "https://images.unsplash.com/photo-1546054471-190c10847711?auto=format&fit=crop&q=80&w=600", // Phone
    "https://images.unsplash.com/photo-1572561357382-95d271950998?auto=format&fit=crop&q=80&w=600", // smart home
    "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&q=80&w=600"  // headphone
  ],
  pc: [
    "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&q=80&w=600", // keyboard
    "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&q=80&w=600", // monitor
    "https://images.unsplash.com/photo-1563206767-5b18f218e8de?auto=format&fit=crop&q=80&w=600"  // router
  ],
  kitchen: [
    "https://images.unsplash.com/photo-1584269603463-35149fa7e826?auto=format&fit=crop&q=80&w=600", // toaster
    "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&q=80&w=600", // air fryer
    "https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&q=80&w=600"  // pot
  ],
  beauty: [
    "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&q=80&w=600", // dryer
    "https://images.unsplash.com/photo-1512496015851-a90fb38ba796?auto=format&fit=crop&q=80&w=600", // moisturizer
    "https://images.unsplash.com/photo-1608248597481-496100c80836?auto=format&fit=crop&q=80&w=600"  // serum
  ],
  fashion: [
    "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&q=80&w=600", // backpack
    "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&q=80&w=600", // sneaker
    "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&q=80&w=600"  // shirt
  ],
  "books-games": [
    "https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&q=80&w=600", // book
    "https://images.unsplash.com/photo-1486572788966-cfd3df1f5b42?auto=format&fit=crop&q=80&w=600", // gaming controller
    "https://images.unsplash.com/photo-1612287230202-1bf1d85d1bdf?auto=format&fit=crop&q=80&w=600"  // Switch/PSP console
  ]
};

function selectProductMockImage(cat: string, namePrompt: string): string {
  const images = CATEGORY_IMAGE_BANK[cat] || CATEGORY_IMAGE_BANK["gadgets"];
  // Deterministic seed based on length of product name to keep it consistent
  const index = Math.abs(namePrompt.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0)) % images.length;
  return images[index];
}

// 2. High-Performance Review Generator API
// Note: Rakuten PA-API is not used (eligibility requirements not met).
//       Affiliate links are built directly from ASIN + associate ID.

app.post("/api/generate-rakuten-review", async (req, res) => {
  const { inputUrl, category, associateId, userCustomTitle } = req.body;

  const targetCategory = category || "gadgets";
  // アフィリエイトID: ユーザー指定 > デフォルト固定値
  const userTag = associateId || "mattan0290c-22";

  // ASIN を URL から抽出
  let detectedAsin = "B08N5WRWNW"; // Fallback ASIN
  const asinMatch = (inputUrl || "").match(/\/(dp|gp\/product)\/([A-Z0-9]{10})/i);
  if (asinMatch && asinMatch[2]) {
    detectedAsin = asinMatch[2].toUpperCase();
  } else if ((inputUrl || "").trim().length === 10 && /^[A-Z0-9]+$/i.test((inputUrl || "").trim())) {
    detectedAsin = (inputUrl || "").trim().toUpperCase();
  }

  // 検索URL形式でアフィリエイトリンクを生成（/dp/ASINは404になるため検索結果ページを使用）
  const searchQuery = encodeURIComponent(userCustomTitle || detectedAsin);
  const finalAffLink = `https://www.rakuten.co.jp/s?k=${searchQuery}&tag=${userTag}`;
  const finalImg = selectProductMockImage(targetCategory, userCustomTitle || detectedAsin);
  console.log(`[Review API] ASIN: ${detectedAsin}, Tag: ${userTag}, Category: ${targetCategory}, SearchQuery: ${searchQuery}`);

  if (!ai) {
    // Generate lovely mock response when API key is missing
    const defaultTitles: Record<string, string> = {
      gadgets: "【超高音質】JBL Tour Pro 2はスマートタッチ画面付きで驚愕の便利さ！徹底時短レビュー",
      pc: "【爆速化】Samsung 990 PRO NVMe M.2 SSDでゲームロード時間が実質0秒になった件",
      kitchen: "【極上の朝】バルミューダ The Toasterで焼く「奇跡のチーズトースト」を実体験レビュー",
      beauty: "【自宅サロン級】リファ ビューテックドライヤープロで髪のツヤが劇的復活した秘密",
      fashion: "【傑作】Coleman 大容量シールド35 バックパックを徹底レビュー！超防水かつ疲れない最高の相棒",
      "books-games": "【神ゲー確定】エルデンリング(ELDEN RING)を100時間遊び尽くした完全攻略レビュー"
    };

    const targetTitle = userCustomTitle || defaultTitles[targetCategory] || "【超人気アイテム】話題のRakuten売れ筋商品をプロ目線で徹底レビュー";

    return res.json({
      id: "art_" + Math.random().toString(36).substring(2, 11),
      title: targetTitle,
      originalUrl: inputUrl || `https://www.rakuten.co.jp/s?k=${encodeURIComponent(userCustomTitle || detectedAsin)}&tag=${userTag}`,
      asin: detectedAsin,
      category: targetCategory,
      imageUrl: finalImg,
      starRating: parseFloat((4.3 + Math.random() * 0.6).toFixed(1)),
      introText: `今回ご紹介するのは、Rakutenのセールランキングでも圧倒的上位を獲得している大注目製品です。実際に日々のQOL（生活の質）が爆発的に高まるかどうかを徹底的に使って検証しました。結論、迷っているなら今すぐ手に入れるべき価値があります！`,
      features: [
        "圧倒的な業界最高レベルのコストパフォーマンスと抜群の耐久設計",
        "直感的で誰にでも分かりやすいスマートな操作感と極めて快適な装着・使用感",
        "Rakutenタイムセール祭りによる驚異的な最安値ポイント還元プログラム"
      ],
      pros: [
        "使ったその日から違いを実感できる即効性、毎日のストレスが激減します",
        "ミニマルでスタイリッシュな外観、お部屋や手元に美しく溶け込みます",
        "カスタマーサポートも超丁寧で初期不良や保証ポリシーも完璧で安心"
      ],
      cons: [
        "便利すぎて手放せなくなり、旅行中や外出先でも常に持ち歩きたくなる点",
        "人気すぎて入荷待ちや在庫切れのスロットが度々発生すること"
      ],
      reviewBody: `${targetTitle}を実際に買ってよかったこと

多くのインフルエンサーや辛口評論家が口を揃えて「これがベストバイ」と推奨するこの製品。私自身も「本当にそんなに凄いの？」と半信半疑でしたが、導入した瞬間にすべての悩みから解放されました。

圧倒的な時短効果と圧倒的な機能美
日々の生活リズムにおいて、1分1回の小さな億劫な手間が消えるのは想像以上の体験です。
これまでは時間がかかっていたあの作業が、ボタンひとつ・スイッチを入れるだけで完了するストレスフリー。

Rakutenで買うからこそ最高の保証と即納スピード
この製品を購入する際は、信頼性の観点からRakutenの公式ストア経由を第一に推奨します。お急ぎ便なら早ければ当日に到着し、もしもの初期不良でもワンタップで返品・新品交換が可能です。安心の保険だと思って下記のリンクをチェックしてみてください。`,
      ctaTitle: "＼ 限定の特別ポイント還元中！Rakuten最安値価格をチェック ／",
      affiliateLink: finalAffLink,
      createdAt: new Date().toISOString().replace('T', ' ').substring(0, 19),
      estimatedPV: Math.floor(Math.random() * 20) + 12,
      clicks: 0,
      earnings: 0,
      aiModelUsed: "Gemini 3.5 Flash (Demo Mode)"
    });
  }

  try {
    const prompt = `
【Rakuten Affiliate Super-CTA Article Command】
日本のアマゾンアフィリエイト商品の情報から、思わずユーザーが欲しくてクリックしたくなる圧倒的な「高コンバージョン（超高CTA）商品レビュー記事」を作成してください。

ターゲット要素:
- 元のリンク、または対象テキスト: "${inputUrl || "最新のベストセラー電子製品"}"
- 与えられたユーザーの希望タイトル、またはキーワード: "${userCustomTitle || "なし"}"
- 指定の商品カテゴリー: "${targetCategory}" (家電/パソコン/キッチン/ビューティー/ファッション/本・ゲームい等)
- アソシエイトID(必ず最終リンクに組み込むこと): "${userTag}"
- 自社アフィリエイトリンクURL (最終的な誘導先): "${finalAffLink}"

【執筆アプローチ】
1. 購買意欲を限界まで煽るタイトル（J-RATING誌、LDK誌、モノプロのようなプロの検証誌のような魅力的なもの）を考案。
2. 特徴、実際に使って良かった点（メリット：3個）、購入前に知るべき注意点（デメリット：2個）、そして詳細なレビュー本文（見出し記号は一切使わず、読みやすい改行を多用した詳細なテキスト）を高熱量で書いてください。
3. 信頼感を示すためのスター評価（4.0〜5.0の間）を選定してください。
4. 最終的にリンクへと誘導するキャッチーな「CTA勧誘タイトル（CTAボタン用の文言）」を作成してください。

※重要品質制限: 本文や特徴等のすべてのテキスト項目の中で、見出し文字(「#」「##」「###」等)や、アスタリスク(「*」)、コード用バックティック(「\`」)などのマークダウン特有のテキストフォーマット表現文字は【絶対に】使わないでください。見出し部分は単なる一行のプレーンなテキスト段落として記述してください。

レスポンスは必ず以下のJSONスキーマに合わせてください（markdownブロックで囲わずJSON。日本語で記述してください）。
`;

    // モデルローテーション（最新対応モデル群から順次選択、失敗時は別モデルへ自動フォールバック）
    let response: any = null;
    let usedModel = "";
    const modelsToTry = [getNextGeminiModel(), getNextGeminiModel(), getNextGeminiModel()];

    for (const modelCandidate of modelsToTry) {
      try {
        usedModel = modelCandidate;
        response = await ai.models.generateContent({
          model: modelCandidate,
          contents: prompt,
          config: {
            systemInstruction: `You are the world's most talented Rakuten Affiliate copywriter and conversion rates optimization (CRO) engineer.
Your primary language is Japanese. Your tone is incredibly passionate, informative, deeply detailed, and transparent but highly persuasive.
You know how to convert raw product features into absolute life-changing experiences for the consumer.
CRITICAL: Never output markdown formatting symbols like '#', '##', '###', '*', or '\`'. All text paragraphs must be plain text.
Always output your entire response formatted as a strict single JSON object following the JSON schema, block formatting should be pure JSON only.`,
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING, description: "思わず目が留まる魅力的な日本語記事タイトル" },
                starRating: { type: Type.NUMBER, description: "製品への評価点数 (4.0から4.9までの小数)" },
                introText: { type: Type.STRING, description: "読者の心をつかむ冒頭引き込み文 (80文字〜150文字程度)" },
                features: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "この製品が誇る主な売りポイント・際立つ特徴 3個"
                },
                pros: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "実際に手に入れて得られる強烈なメリット・良い点 3個"
                },
                cons: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "正直に伝えるデメリットや留意点 2個"
                },
                reviewBody: { type: Type.STRING, description: "Markdownで整理された説得力の高い詳細レビュー本文" },
                ctaTitle: { type: Type.STRING, description: "リンク周辺に設置するユーザーの背中を押す高コンバージョンなCTA文言・案内" }
              },
              required: ["title", "starRating", "introText", "features", "pros", "cons", "reviewBody", "ctaTitle"]
            }
          }
        });
        if (response && response.text) break;
      } catch (err) {
        console.warn(`[Gemini Rotation] Model ${modelCandidate} failed, trying next model in pool...`, err);
      }
    }

    if (!response || !response.text) {
      throw new Error("All rotated Gemini models failed to generate content.");
    }

    const outputJson = JSON.parse(response.text?.trim() || "{}");

    res.json({
      id: "art_" + Math.random().toString(36).substring(2, 11),
      title: outputJson.title || "【今こそ買い】話題のRakutenベストセラー徹底個別レビュー",
      originalUrl: inputUrl || `https://www.rakuten.co.jp/s?k=${encodeURIComponent(userCustomTitle || detectedAsin)}&tag=${userTag}`,
      asin: detectedAsin,
      category: targetCategory,
      imageUrl: finalImg,
      starRating: outputJson.starRating || 4.5,
      introText: outputJson.introText || "QOLが向上するとネット上でバズっている大ヒット商品。その実力を本音で評価します。",
      features: outputJson.features || ["高速動作", "長寿命設計", "ギフトにも最適"],
      pros: outputJson.pros || ["毎日の作業から解放される", "頑丈で美しいフォルム", "コスト以上の多機能"],
      cons: outputJson.cons || ["カラーバリエーションが少ないこと", "初期設定に少々時間が必要"],
      reviewBody: outputJson.reviewBody || "### 確かな機能性。実際に日々使ってみての感想を共有します。",
      ctaTitle: outputJson.ctaTitle || "＼ Rakutenプライム対応。最速明日にお届け。現在の価格を見る ／",
      affiliateLink: finalAffLink,
      createdAt: new Date().toISOString().replace('T', ' ').substring(0, 19),
      estimatedPV: Math.floor(Math.random() * 5) + 5,
      clicks: 0,
      earnings: 0,
      aiModelUsed: usedModel || "gemini-3.5-flash"
    });

  } catch (error) {
    console.error("AI Generation failed:", error);
    res.status(500).json({ error: "AI記事作成プロセスに失敗しました。" });
  }
});

// Dynamic Meta Tag and JSON-LD Inserter for dynamic articles / SSR fallback
function renderArticleDynamicHtml(htmlTemplate: string, entityId: string, type: 'article' | 'compare' | 'feature', req: express.Request): string {
  let item: any;
  if (type === 'article') {
    item = INITIAL_ARTICLES.find(a => a.id === entityId || a.itemCode === entityId);
  } else if (type === 'compare') {
    item = INITIAL_COMPARISONS.find(c => c.id === entityId || c.slug === entityId);
  } else if (type === 'feature') {
    item = INITIAL_BLOG_POSTS.find(b => b.id === entityId || b.slug === entityId);
  }

  if (!item) return htmlTemplate;

  const protocol = req.headers['x-forwarded-proto'] || 'http';
  const host = req.headers.host || 'localhost:3000';
  const baseUrl = `${protocol}://${host}`;
  const fullUrl = `${baseUrl}/${type === 'article' ? 'articles' : type === 'feature' ? 'features' : 'compare'}/${item.id}`;

  const rawTitle = item.productName || item.title || "";
  const rawDesc = item.introText || item.subtitle || "";
  const imageUrl = item.imageUrl || item.coverImage || "https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&q=80&w=1200";

  const cleanTitle = rawTitle.replace(/"/g, '&quot;');
  const cleanDesc = rawDesc.replace(/"/g, '&quot;').slice(0, 160);

  // Generate Article & Product & FAQ JSON-LD
  let jsonLd: any = {
    "@context": "https://schema.org",
    "@graph": []
  };

  if (type === 'article') {
    jsonLd["@graph"].push({
      "@type": "Product",
      "name": item.title,
      "image": item.imageUrl,
      "description": item.introText,
        "sku": item.itemCode,
        "mpn": item.itemCode,
        "brand": {
          "@type": "Brand",
          "name": "Rakuten"
        },
        "review": {
          "@type": "Review",
          "reviewRating": {
            "@type": "Rating",
            "ratingValue": item.starRating.toString(),
            "bestRating": "5"
          },
          "author": {
            "@type": "Person",
            "name": item.reviewerName || "Qualia Navi 専門バイヤー"
          }
        },
        "aggregateRating": {
          "@type": "AggregateRating",
          "ratingValue": item.starRating.toString(),
          "reviewCount": item.reviewCount?.toString() || "128"
        },
        "offers": {
          "@type": "Offer",
          "url": item.affiliateLink,
          "priceCurrency": "JPY",
          "price": "50000",
          "availability": "https://schema.org/InStock"
        }
      },
      {
        "@type": "BlogPosting",
        "headline": item.title,
        "image": [item.imageUrl],
        "datePublished": item.createdAt ? new Date(item.createdAt).toISOString() : new Date().toISOString(),
        "author": {
          "@type": "Person",
          "name": item.reviewerName || "Qualia Navi 専門バイヤー",
          "jobTitle": item.reviewerRole || "家電・ガジェット比較ライター"
        },
        "publisher": {
          "@type": "Organization",
          "name": "Qualia Navi",
          "logo": {
            "@type": "ImageObject",
            "url": item.imageUrl
          }
        },
        "description": item.introText
      });
    jsonLd["@graph"].push(...(item.faqs && item.faqs.length > 0 ? [{
      "@type": "FAQPage",
      "mainEntity": item.faqs.map((faq: any) => ({
        "@type": "Question",
        "name": faq.question,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": faq.answer
        }
      }))
    }] : []));
  } else {
    // Basic Article JSON-LD for Comparisons and Features
    jsonLd["@graph"].push({
      "@type": "Article",
      "headline": item.title,
      "image": [imageUrl],
      "datePublished": item.createdAt ? new Date(item.createdAt).toISOString() : new Date().toISOString(),
      "publisher": {
        "@type": "Organization",
        "name": "Qualia Navi"
      },
      "description": cleanDesc
    });
  }

  const jsonLdScript = `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`;

  let injected = htmlTemplate
    .replace(/<title>.*?<\/title>/, `<title>${cleanTitle} | Qualia Navi</title>`)
    .replace(/<meta name="description" content=".*?" \/>/, `<meta name="description" content="${cleanDesc}" />`)
    .replace(/<meta property="og:title" content=".*?" \/>/, `<meta property="og:title" content="${cleanTitle}" />`)
    .replace(/<meta property="og:description" content=".*?" \/>/, `<meta property="og:description" content="${cleanDesc}" />`)
    .replace(/<meta property="og:image" content=".*?" \/>/, `<meta property="og:image" content="${imageUrl}" />`)
    .replace(/<meta property="og:type" content=".*?" \/>/, `<meta property="og:type" content="article" />`)
    .replace(/<meta name="twitter:card" content=".*?" \/>/, `<meta name="twitter:card" content="summary_large_image" />`)
    .replace(/<meta name="twitter:title" content=".*?" \/>/, `<meta name="twitter:title" content="${cleanTitle}" />`)
    .replace(/<meta name="twitter:description" content=".*?" \/>/, `<meta name="twitter:description" content="${cleanDesc}" />`)
    .replace(/<meta name="twitter:image" content=".*?" \/>/, `<meta name="twitter:image" content="${imageUrl}" />`)
    .replace(/<link rel="canonical" href=".*?" \/>/, `<link rel="canonical" href="${fullUrl}" />`);

  injected = injected.replace('</head>', `${jsonLdScript}\n</head>`);
  return injected;
}

// Start Express background listener
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    
    app.use(async (req, res, next) => {
      if (req.path.startsWith('/articles/') || req.path.startsWith('/compare/') || req.path.startsWith('/features/')) {
        const id = req.path.split('/')[2];
        const type = req.path.startsWith('/articles/') ? 'article' : req.path.startsWith('/compare/') ? 'compare' : 'feature';
        if (id) {
          try {
            const rawHtml = fs.readFileSync(path.join(process.cwd(), "index.html"), "utf-8");
            const transformed = await vite.transformIndexHtml(req.originalUrl, rawHtml);
            const finalHtml = renderArticleDynamicHtml(transformed, id, type, req);
            return res.status(200).set({ 'Content-Type': 'text/html' }).end(finalHtml);
          } catch (e) {
            console.error("Dynamic HTML transform error:", e);
          }
        }
      }
      next();
    });

    app.use(vite.middlewares);
    console.log("Vite interactive asset stream initialized with Dynamic SEO Transformer.");
  } else {
    const distPath = path.join(process.cwd(), "dist");
    
    app.get(["/articles/:id", "/compare/:id", "/features/:id"], (req, res) => {
      const id = req.params.id;
      const type = req.path.startsWith('/articles/') ? 'article' : req.path.startsWith('/compare/') ? 'compare' : 'feature';
      try {
        const rawHtml = fs.readFileSync(path.join(distPath, "index.html"), "utf-8");
        const finalHtml = renderArticleDynamicHtml(rawHtml, id, type, req);
        return res.status(200).set({ 'Content-Type': 'text/html' }).end(finalHtml);
      } catch (e) {
        return res.sendFile(path.join(distPath, "index.html"));
      }
    });

    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
    console.log("Rakuten Go static production router configured.");
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening at port ${PORT}`);
  });
}

startServer();

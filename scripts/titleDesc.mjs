// titleDesc.mjs — Qualia Navi タイトル＆ディスクリプション生成（表示幅に収まる高品質版 v3）
// 方針: タイトルはサイト名込みで幅72以内、定型の煽り文を排し、検索語を前半に置く。
// ディスクリプションは完結した文で110〜150字、商品名・価格など固有情報を含める。

export function dispWidth(s) {
  let w = 0;
  for (const ch of String(s)) {
    const c = ch.codePointAt(0);
    if (c < 0x80 || (c >= 0xff61 && c <= 0xff9f)) w += 1;
    else w += 2;
  }
  return w;
}

function hashStr(s) {
  let h = 0;
  const str = String(s || '');
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return h;
}

// 幅予算に収める。トークン境界を優先しつつ、単語の途中で予算が余る場合は文字単位で詰める。
export function truncateWidth(s, budget, tol = 6) {
  s = String(s || '').trim();
  if (dispWidth(s) <= budget) return s;
  const parts = s.split(/(?<=[\s・／/｜|（）()「」『』【】、,＆&])/);
  let out = '';
  for (const p of parts) {
    if (dispWidth(out + p) > budget) {
      const rest = budget - dispWidth(out);
      if (rest >= 4) {
        let filled = '';
        for (const ch of p) {
          if (dispWidth(out + filled + ch) > budget) break;
          filled += ch;
        }
        const coreW = dispWidth(p.replace(/[\s・／/｜|、,＆&]+$/, ''));
        // 単語の途中で切れる場合、残りが小さければ単語を完成させる（tol幅までのはみ出しを許容）
        if (filled && coreW - dispWidth(filled) <= tol) filled = p;
        // ほんの断片しか残らない場合は、その単語ごと落とす
        else if (filled && dispWidth(filled) < 6 && dispWidth(filled) * 2 < coreW) filled = '';
        out += filled;
      }
      break;
    }
    out += p;
  }
  out = out.replace(/[\s・／/｜|、,＆&（(「『【]+$/, '').trim();
  // 閉じていない括弧が残ったら、その手前で切る
  for (const [open, close] of [['（', '）'], ['(', ')'], ['［', '］'], ['「', '」']]) {
    if (out.split(open).length > out.split(close).length) {
      out = out.slice(0, out.lastIndexOf(open)).replace(/[\s・／/｜|、,＆&]+$/, '').trim();
    }
  }
  return out;
}

const PROMO_BRACKET = /送料無料|ポイント|クーポン|公式|最安|セール|ランキング|NO\.?1|受賞|限定価格|今だけ|お得|買い得|半額|%/i;

export function shortName(raw, budget, tol) {
  const n = String(raw || '')
    .replace(/＼[^／]*／/g, ' ')
    .replace(/★[^★]*★/g, ' ')
    .replace(/【([^】]*)】/g, (m, inner) => (PROMO_BRACKET.test(inner) ? ' ' : ' ' + inner + ' '))
    .replace(/《([^》]*)》/g, (m, inner) => (PROMO_BRACKET.test(inner) ? ' ' : ' ' + inner + ' '))
    .replace(/【[^】]*$/, ' ')
    .replace(/《[^》]*$/, ' ')
    .replace(/\[[^\]]*公式[^\]]*\]\s*/g, ' ')
    .replace(/^[A-Za-z0-9_]+\]\s*/, '')
    .replace(/^「[^」]*(ポイント|倍)[^」]*」\s*/, '')
    .replace(/^(ポイント[\d０-９]+倍\s*)+/, '')
    .replace(/^[\d０-９]+点購入で\s*/, '')
    .replace(/^選べる\s+/, '')
    .replace(/^約[\d０-９]+ヶ?月分\s*/, '')
    .replace(/^\s*公式\s*/, '')
    .replace(/\s*公式\s*$/, '')
    .replace(/\s*公式(?=[\s（(]|$)/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[・／/｜|、,＆&]+$/, '');
  return truncateWidth(n, budget, tol);
}

const TEMPLATE_MARK = /徹底本音レビュー|おすすめ2026|秒速|神ギア|神アイテム|口コミ評判・効果|口コミ評判・仕上がり|徹底本音|本音レビュー/;

export function keepableTitle(rawTitle) {
  const t = String(rawTitle || '').trim();
  return !!t && dispWidth(t) <= 58 && !TEMPLATE_MARK.test(t) && !t.startsWith('【ポイント');
}

export function buildArticleTitle({ id, rawTitle, cleanProdName, categoryLabel, categorySub, isContentArticle }) {
  const raw = String(rawTitle || '').trim();
  if (isContentArticle) return buildFeatureTitle({ rawTitle: raw, subtitle: '', slug: id });
  if (keepableTitle(raw)) return raw;
  const hooks = [
    'の口コミ｜使い心地と最安値',
    'の口コミと評判｜注意点と最安値',
    'の口コミ｜メリット・注意点と最安値',
    'の口コミ｜成分・使用感と最安値',
  ];
  const hook = hooks[hashStr(id || raw) % hooks.length];
  let name = shortName(cleanProdName || raw, 34);
  let title = name + hook;
  if (dispWidth(title) > 58) {
    name = shortName(cleanProdName || raw, Math.max(14, 58 - dispWidth(hook)));
    title = name + hook;
  }
  if (dispWidth(title) > 58) {
    title = name + 'の口コミ｜使い心地と最安値';
  }
  if (dispWidth(title) > 58) {
    title = name + 'の口コミと最安値';
  }
  if (dispWidth(title) > 58) title = truncateWidth(title, 58, 0);
  return title;
}

const CATEGORY_NOUN = /洗顔|クリーム|美容液|アイシャドウ|リップ|マスク|パウダー|オイル|ミルク|シャンプー|化粧水|下地|ファンデ|コンシーラー|チーク|入浴剤|バーム|ソープ|コーム|アイロン|美顔器|美容器|ジェル|ローション|トナー|セラム|クレンジング|ネイル|ハイライト|ミスト|スプレー|スティック|パック|乳液|グロス|ティント|プランパー|スクラブ|マッサージャー|キャップ|ハンド|フット|スカルプ|トリートメント|エマルジョン|ホイップ|フォーム|バター|日焼け止め|香水|フレグランス|コフレ|ギフト|ボディ|ヘア|まつ毛|アイブロウ|マスカラ|ライナー|カラー|パレット|クッション|ベース|プライマー|フィクサー|おしろい|シェーディング|ブラッシュ|口紅|エッセンス|アンプル|ピーリング|シート|パフ|ブラシ|ドライヤー|家電|サプリ|デバイス/;
const DATE_STUB = /^20\d\d年?(\d+月)?(最新|秋|冬|春|夏|ホリデー)?(・総まとめ|・決定版|版)?$/;
const SEASON_PREFIX = /^20\d\d(年|秋|冬|春|夏)(\d+月)?(最新|ホリデー)?[・\s]*/;

function cleanThemeText(t) {
  return String(t || '')
    .replace(/\d+選$/, '')
    .replace(/[・、\s]+$/, '')
    .replace(/を$/, '')
    .trim();
}

export function extractTheme(rawTitle) {
  const raw = String(rawTitle || '').trim();
  const m = raw.match(/【([^】]*)】/);
  if (!m) return cleanThemeText(raw.split('｜')[0].split(/おすすめ|人気|徹底比較|完全ガイド|決定版|ランキング|特集|！|!/)[0]);
  const inner = m[1];
  const after = raw.slice(m.index + m[0].length);
  if (DATE_STUB.test(inner.trim())) {
    const t = after.split(/おすすめ|人気ランキング|ランキング|徹底|【/)[0];
    return cleanThemeText(t.replace(/（[^）]*）/g, '').replace(/\s+/g, ''));
  }
  const segments = inner.split(/！|!/);
  let chosen = null;
  for (const seg of segments) {
    const head = seg.split(/おすすめ|人気/)[0];
    if (CATEGORY_NOUN.test(head)) { chosen = head; break; }
  }
  if (!chosen) chosen = segments[0].split(/おすすめ|人気|徹底比較|完全ガイド|決定版|ランキング|特集/)[0];
  chosen = chosen.replace(SEASON_PREFIX, '');
  const parts = chosen.split(/[＆&]/).map((s) => s.trim()).filter(Boolean);
  let theme = parts[0] || chosen;
  if (parts.length > 1) {
    const p2 = parts[1];
    const shared = [...p2].filter((ch) => theme.includes(ch)).length;
    const share = shared / Math.max(1, p2.length);
    if (share < 0.45 && dispWidth(theme) + 2 + dispWidth(p2) <= 32) theme = theme + '＆' + p2;
  }
  return cleanThemeText(theme);
}

export function extractCount(rawTitle, subtitle) {
  const src = String(rawTitle || '');
  let m = src.match(/おすすめ[^0-9】]*?(\d+)選/) || src.match(/(\d+)選\s*おすすめ/);
  let n = m ? Number(m[1]) : null;
  if (!n) {
    const m2 = String(subtitle || '').match(/(\d+)選/);
    if (m2) n = Number(m2[1]);
  }
  if (!n) {
    const m3 = src.match(/(\d+)選/);
    if (m3) n = Number(m3[1]);
  }
  return n && n >= 3 && n <= 100 ? String(n) : null;
}

const TITLE_OVERRIDES = {
  'art-cosme-gift-present-2026-best10': 'バレンタインにコスメを贈りたいけど、相手の好みが分からない…色物で外さない選び方は？',
  'winter-desk-hot-water-electric-bottle-kettle-2026': 'デスクで白湯を飲みたいのに、給湯室まで行くのが面倒で冷たい水になる',
  'winter-refresh-dry-shampoo-scalp-powder-mist-2026': '帰省先で髪が洗えない朝｜ドライシャンプー10選',
  'autumn-eyebrow-tint-coat-smudge-proof-10': '温泉と初詣で眉が消えるのが怖い｜眉ティント10選',
  'autumn-anti-aging-hand-serum-whitening-wrinkle-10': '冬の水仕事で手の甲がくすむ｜薬用ハンドセラム10選',
  'winter-holiday-fragrance-solid-perfume-2026': '冬に香水がすぐ飛ぶ、夏の香りが浮く｜冬フレグランス10選',
  'winter-amino-acid-shampoo-scalp-itch-2026': 'アミノ酸シャンプーで頭皮がかゆいとき｜洗い方の見直し',
  'winter-holiday-coffret-makeup-collection-2026': 'ホリデーコフレ、クリスマス後にまだ買える？在庫確認の順序',
  'winter-heat-brush-straightener-hair-iron-2026': 'ヒートブラシの選び方｜おすすめ10選を髪の長さで比較',
  'winter-hydrating-eyeshadow-base-primer-2026': 'アイシャドウが二重の溝に溜まる｜乾燥まぶた向けベース10選',
  'winter-holiday-skincare-coffret-luxury-set-2026': 'ホリデースキンケアコフレ｜限定セット・クリスマスギフト比較',
  '2026-11-cleansing': 'クレンジング・洗顔ランキング｜キールズ乾燥・毛穴の選び方',
  'feat-furusato-tax-beauty': 'ふるさと納税の美容返礼品ガイド｜美顔器・コスメの選び方',
  'feat-furusato-tax-beauty-20': 'ふるさと納税で美容品おすすめ20選｜美顔器・コスメ返礼品',
  'feat-face-pointer-7th-furusato-2026': 'ふるさと納税の枠が余ってる…ポスポスは12月31日までに間に合う？',
  '2026-11-monthly-cosme-grand-hub': 'コスメ人気ランキング総合ハブ｜全24ジャンル【2026年11月】',
  'autumn-cosmetics-guide-45-series-hub': '秋コスメ特集87選｜乾燥・寒暖差の悩み別ガイド【2026】',
  'winter-beauty-advent-calendar-holiday-2026': 'アドベントカレンダーおすすめ10選｜デパコス豪華コフレ比較',
  'autumn-hydrating-cleansing-milk-barrier-10': '高保湿クレンジングミルクおすすめ10選｜秋のバリアケア',
  'winter-hydrating-cleansing-milk-cream-dry-skin-2026': 'クリームクレンジングおすすめ10選｜摩擦レスで落とす冬ケア',
  'autumn-moist-makeup-setting-spray-dry-skin-10': 'メイクキープミストおすすめ10選｜高保湿で乾燥崩れを防ぐ',
  'winter-hydrating-makeup-setting-spray-fix-mist-2026': '夜の予定まで粉吹きが心配｜キープミスト10選',
  'autumn-body-milk-butter-flaky-skin-10': '高保湿ボディミルク＆濃厚バターおすすめ10選｜粉吹き乾燥対策',
  'winter-deep-moisture-body-milk-ceramide-lotion-2026': '高保湿ボディミルクおすすめ10選｜セラミド配合ローション比較',
  'winter-body-cream-butter-heel-repair-balm-2026': 'ボディバターおすすめ10選｜かかとの粉吹き・ひび割れケア',
  'winter-hydrating-lip-plumper-serum-2026': '高保湿リッププランパーおすすめ10選｜デパコス・プチプラ比較',
  'winter-lip-plumper-volume-gloss-serum-2026': 'リッププランパーおすすめ10選｜ボリュームグロスでぷっくり唇',
  'winter-medicinal-bicarbonate-bath-milk-warmth-moist-2026': '重炭酸入浴剤＆バスミルクおすすめ10選｜温活と保湿を両立',
  'winter-warming-bath-salt-epsom-bicarbonate-2026': 'エプソムソルト入浴剤おすすめ10選｜発汗・快眠のおうちスパ',
  'winter-hydrating-setting-loose-face-powder-2026': '高保湿フェイスパウダーおすすめ10選｜毛穴落ちしない名品比較',
  'winter-hydrating-moist-loose-face-powder-2026': '成人式の写真でテカるのに頬は粉を吹く｜ルースパウダー10選',
  'winter-hair-oil-milk-anti-static-leave-in-treatment-2026': '高保湿ヘアオイル＆ミルクおすすめ10選｜静電気・広がり対策',
  'winter-deep-moist-hair-oil-anti-static-2026': '高保湿ヘアオイルおすすめ10選｜枝毛・パサつき集中補修',
  'winter-stick-serum-moisturizing-balm-2026': '高保湿スティック美容液おすすめ10選｜メイクの上から塗れる',
  'winter-hydrating-moisture-stick-rescue-balm-2026': 'マルチバームスティックおすすめ10選｜外出先の乾燥レスキュー',
  'winter-hand-cream-nail-oil-repair-2026': '大掃除で指先が割れて痛い｜ハンドクリーム10選',
  'winter-handcream-nail-care-2026': '高保湿ハンドクリームおすすめ10選｜デパコスギフトにも',
  'winter-ultrasonic-treatment-hair-iron-repair-2026': '超音波アイロンおすすめ10選｜トリートメント浸透力を高める',
  'winter-ultrasonic-hair-treatment-iron-care-2026': '超音波浸透美髪器おすすめ10選｜冬の集中ヘアパック格上げ',
  'autumn-facial-oil-post-bath-dehydration-10': '先行フェイシャルオイルおすすめ10選｜入浴後の乾燥対策',
  'winter-led-face-mask-photofacial-light-therapy-2026': 'LEDマスクおすすめランキング｜光エステ美顔器10選を比較',
  'winter-medicinal-wrinkle-cream-retinol-anti-aging-2026': 'シワ改善美容液おすすめ｜レチノール・ニールワン比較10選',
  'winter-sculpting-shading-contour-palette-stick-2026': 'フェイスコントゥアリング・シェーディングおすすめ10選',
  'winter-heparin-vaseline-barrier-balm-dry-skin-2026': 'ワセリンの代わりになる保湿バーム・乳液おすすめ10選',
  'winter-scalp-brush-head-spa-massage-2026': 'ukaケンザン・スカルプブラシおすすめ10選｜効果と硬度',
  'winter-aegyo-sal-liner-concealer-pencil-2026': 'ウォンジョンヨ涙袋ペンシル・涙袋ライナーおすすめ10選',
  'winter-salon-color-treatment-shampoo-hair-repair-2026': 'クレイエンス カラートリートメント口コミ｜おすすめ10選',
  'winter-azelaic-acid-serum-barrier-cream-redness-2026': 'アゼライン酸美容液おすすめ｜ナイアシンアミド併用10選',
  'winter-medicinal-lip-balm-night-repair-mask-2026': 'ヒアルロン酸リップ・薬用リップバームおすすめ10選',
};


const DESC_OVERRIDES = {
  'winter-hydrating-moist-loose-face-powder-2026': '1月の成人式は朝の支度から夕方まで長く、Tゾーンのテカリと頬の粉吹きが同時に出やすい時期です。振袖の写真で白浮きしにくい粉の量と置く場所、夕方の同窓会前に重ね直す順番を分け、高保湿ルースパウダー10選の形状と仕上がりを比べます。',
  'art-cosme-gift-present-2026-best10': 'バレンタインにコスメを贈りたいのに、相手の好きな色も香りも分からず、色物を選んで外すのが怖い。そんなときは、色を知っているか・香りを知っているかの2つで贈るカテゴリを分けると、好みが分からなくても使い切ってもらえる一品に絞れます。',
  'winter-desk-hot-water-electric-bottle-kettle-2026': '仕事中に白湯や温かいお茶を飲みたいのに、給湯室まで行くのが面倒で冷たい水で済ませてしまう人へ。デスクに置けるボトル型から温度調節付き、折りたたみ、車載まで沸かせる水筒5種を電源・容量・温度・漏れ対策・価格で比べます。美容効果は断定せず、続けられる温度と置き場所で選ぶ比較です。',
  'winter-refresh-dry-shampoo-scalp-powder-mist-2026': '年末年始の帰省・実家泊で髪を洗えない朝、前髪のベタつきと頭皮のにおいが気になる方へ。乾いた髪に使う順番、白く残りにくい量と距離、スプレー・パウダー・シートの場面別選び方、連日使わないための洗い流し方までドライシャンプー10選とあわせて整理しました。',
  'art-autumn25-2026-nck-4-10000175': 'リンクルアイピー薬用美白ゲルクリームの大容量セットは、使い切れる量なのか不安な人へ。300g×2本と100g×1本のセット表示、成分表示と価格6,980円の読み方、使える部位の表示と保管方法など購入前の確認点を整理しました。',
  'art-eyebrow-pencil-sharpener-naginata-blade-10sen-2026': '眉ペンシルをカッターでなぎなた型に削ろうとして芯が折れる人へ。最初からなぎなた型のカートリッジ式、ガイド式シャープナー、店頭で削ってもらう方法の違いと、軸径・芯の出しすぎで折れる原因を整理しました。',
  'autumn-anti-aging-hand-serum-whitening-wrinkle-10': '冬の手洗いと水仕事で手の甲がくすみ、クリームを塗ってもカサつく人へ。薬用ハンドセラム10選を価格例・成分表示・ベタつきの少なさと香りで比べ、手洗い後の塗り直しのタイミングや夜の手袋併用の目安も整理しました。',
  'winter-holiday-fragrance-solid-perfume-2026': '乾燥した肌で香りが1〜2時間で消える、夏のシトラスが冬服に浮く。バニラ・ウッディ・ホワイトムスクの冬向き香水と練り香水を、持続時間と価格、贈る相手との距離感で比べました。',
  'winter-yaman-ipl-review-conditions-2026': 'ヤーマンの脱毛器の口コミが割れる理由を、使う部位・冷却の有無・続けた回数で整理しました。対応部位や照射回数の上限、カートリッジ交換など、買う前に公式仕様で確かめる4点もまとめています。',
  'winter-warm-fragrance-heavy-feeling-2026': '暖かい香りの香水が重く感じる原因を、つける場所・量・暖房の室内での広がり方で整理しました。下半身につける方法や濃度の使い分けなど、軽くまとう工夫をまとめています。',
  'winter-niacinamide-retinol-same-night-2026': 'ナイアシンアミドとレチノールを同じ夜に重ねていいか、濃度表示と肌の調子で判断する方法を整理しました。朝と夜で分ける組み立て方や、ピリつきが出たときの頻度の落とし方も解説します。',
  'winter-amino-acid-shampoo-scalp-itch-2026': 'アミノ酸シャンプーで頭皮がかゆくなる原因を、すすぎ残し・予洗いの不足・頭皮エッセンスのつけ方で整理しました。洗い方を見直す順番と、かゆみが続く場合の相談の目安もまとめています。',
  'winter-etvos-reputation-sensitive-skin-2026': 'ETVOSの口コミが割れる理由を、ミネラルコスメのカバー力・つけ方・落とし方の前提で整理しました。敏感肌の人が成分表示や色番で買う前に確認したいこともまとめています。',
  'winter-holiday-coffret-makeup-collection-2026': '欲しかったホリデーコフレがクリスマス後にまだ買えるのか迷う人へ。公式と正規取扱での在庫確認の順序、定価より高い出品の見方、福袋や年明けセールへ切り替える判断、中身と価格の記録の読み方まで整理しました。',
  'winter-heat-brush-straightener-hair-iron-2026': 'ヒートブラシの選び方を髪の長さと毛量、温度調整の段階、コードの有無と重さで整理。おすすめ10選の仕上がりの違いと、濡れた髪への使用可否など買う前の確認点を比べます。',
  'winter-hydrating-eyeshadow-base-primer-2026': '夕方になるとアイシャドウが二重の溝に線状に溜まる、ラメが頬に落ちてしまう。そんな冬の乾燥まぶた向けに、しっとり密着タイプとサラサラ定着タイプの違い、塗る量と順番、キャンメイクやエクセルなど10選の向き不向きを整理しました。',
  'art-autumn18-2026-clg-5-10000024': '洗い上がりのつっぱりが気になる乾燥肌向けに、キールズ ディープ クレンジング ジェル CLの口コミを整理。メイク落ちと泡立ち、230mlの価格と向かない肌の目安まで比べます。',
  'art-sachiko-the-saem-concealer-package-renewal': 'いつものコンシーラーのパッケージが変わっていて、偽物か色番が違うのか不安な人へ。公式ショップ表示・色番・容量・日本語表示シールの確認順序と、クマや小鼻の赤みで色を外さない選び方、厚塗り感を避ける量の目安まで整理しました。',
  'art-autumn15-2026-eye-9-te10007633': 'まぶたの重さや二重幅の狭さが気になるときに候補へ挙がるマブネールEX。レビュー集計3.96・357件の賛否、4.5gスティックの仕様と就寝前の塗り方、価格の見方を整理しました。',
  'winter-holiday-skincare-coffret-luxury-set-2026': '限定セットコスメとクリスマスギフト向けスキンケアコフレを、現品サイズ入りかミニサイズ中心かで見分けます。ホリデーコフレの口コミの読み方、色番で失敗しにくい贈り方、使い切れる量かどうかの確認ポイントを解説します。',
  '2026-11-cleansing': 'キールズのクレンジングジェル、クレンジングバー、メイク落とし洗顔を乾燥・毛穴・ざらつき・日やけ・シワ・たるみ・そばかす・くすみの悩み別に整理。20代〜50代の人気とおすすめの分かれ方、泡立てとすすぎの使い方まで比べます。',
  'winter-warm-fragrance-perfume-how-to-2026': '暖かい香りの香水を、バニラ・アンバー・ムスクなどの香調別に整理しました。冬に合う付け方、つける場所と量、香りを長持ちさせる重ね方まで、甘さの強さで失敗しない視点をまとめています。',
  'winter-niacinamide-retinol-serum-order-2026': 'ナイアシンアミドとレチノールを一緒に使う順番、朝と夜の使い分け、刺激が出やすい組み合わせを整理しました。アゼライン酸との併用や、初心者が濃度を上げる前の確認点も解説します。',
  'winter-needle-patch-how-to-frequency-2026': 'ニードルパッチの使い方と頻度を、貼るタイミング、密着させるコツ、目元やほうれい線への置き方で整理しました。週に何回まで使えるか、刺激を感じたときの休み方もまとめています。',
  'winter-moist-patch-needle-guide-2026': 'モイストパッチの特徴と使い方を、ヒアルロン酸ニードルの溶け方、貼る時間、使う頻度で整理しました。目元ケアで失敗しやすい貼り方と、肌が敏感な日の注意点も解説します。',
  'winter-led-face-mask-photofacial-light-therapy-2026': 'LEDマスクのおすすめとランキングの見方を、波長、照射時間、装着感で整理しました。光エステ美顔器との違い、自宅で続ける頻度、目への配慮など購入前の確認点をまとめています。',
  'winter-heparin-vaseline-barrier-balm-dry-skin-2026': 'ワセリンの代わりになる保湿バームと乳液を、べたつき、塗り広げやすさ、乾燥部位別に比べました。ヘパリン類似物質やセラミド配合の選び方、顔と体での使い分けも解説します。',
  'winter-scalp-brush-head-spa-massage-2026': 'ukaケンザンを中心にスカルプブラシの効果と硬度の選び方を整理しました。シャンプー時の使い方、頭皮の硬さや髪の量に合わせた力加減、洗い方の注意点までまとめています。',
};

export function buildFeatureTitle({ rawTitle, subtitle, slug }) {
  const raw = String(rawTitle || '').trim();
  if (slug && TITLE_OVERRIDES[slug]) return TITLE_OVERRIDES[slug];
  if (keepableTitle(raw)) return raw;
  const hasBracket = /【[^】]*】/.test(raw);
  if (!hasBracket) {
    const segs = raw.split('｜');
    let t = segs[0].trim();
    if (segs[1] && dispWidth(t) <= 38 && dispWidth(t) + 2 + dispWidth(segs[1].trim()) <= 58) {
      t = t + '｜' + segs[1].trim();
    }
    if (dispWidth(t) > 58) t = truncateWidth(t, 58, 0);
    return t;
  }
  const theme0 = extractTheme(raw);
  const n = extractCount(raw, subtitle);
  const src = raw + ' ' + (subtitle || '');
  const bm = raw.match(/【(20\d\d年\d+月)最新】/);
  if (bm && /ランキング/.test(raw)) {
    const suffixes = [
      `おすすめ人気ランキング｜${bm[1]}最新`,
      `おすすめ人気ランキング｜${bm[1].slice(5)}最新`,
      `ランキング｜${bm[1].slice(5)}最新`,
    ];
    for (const suffix of suffixes) {
      if (dispWidth(theme0) + dispWidth(suffix) <= 58) return theme0 + suffix;
    }
    const suffix = suffixes[suffixes.length - 1];
    let theme = theme0;
    const budget = 58 - dispWidth(suffix);
    if (dispWidth(theme) > budget) theme = truncateWidth(theme, budget);
    const composed = theme + suffix;
    return dispWidth(composed) > 58 ? truncateWidth(composed, 58, 0) : composed;
  }
  let hook = '価格と口コミを比較';
  if (/ギフト|プレゼント|贈り物/.test(src)) hook = '失敗しない選び方';
  else if (/予算/.test(src)) hook = '予算別のおすすめ';
  else if (/初心者|選び方/.test(src)) hook = '選び方と人気アイテム';
  const hookChain = [hook, '徹底比較', '人気アイテムを比較'];
  for (const h of hookChain) {
    const suffix = n ? `おすすめ${n}選｜${h}` : `ガイド｜${h}`;
    if (dispWidth(theme0) + dispWidth(suffix) <= 58) return theme0 + suffix;
  }
  const suffix = n ? `おすすめ${n}選｜徹底比較` : 'ガイド｜徹底比較';
  let theme = theme0;
  const budget = 58 - dispWidth(suffix);
  if (dispWidth(theme) > budget) theme = truncateWidth(theme, budget);
  let title = theme + suffix;
  if (dispWidth(title) > 58) title = truncateWidth(title, 58, 0);
  return title;
}

export function parseComparisonPair(rawTitle) {
  const t = String(rawTitle || '').trim().replace(/^【[^】]*】\s*/, '');
  const idx = t.indexOf(' vs ');
  if (idx === -1) return null;
  const a = t.slice(0, idx).trim();
  let b = t.slice(idx + 4).trim();
  b = b.split(/どっち|違い|、|！|!|｜/)[0].trim();
  b = b.split(/乾燥せず|落ちない|崩れない|ヨレない|色持ちが/)[0].trim();
  return { a, b };
}

export function buildComparisonTitle({ rawTitle, nameA, nameB }) {
  const raw = String(rawTitle || '').trim();
  if (keepableTitle(raw)) return raw;
  let a0 = nameA || '';
  let b0 = nameB || '';
  if (!a0 || !b0) {
    const pair = parseComparisonPair(raw);
    if (!pair) return truncateWidth(raw.replace(/^【[^】]*】\s*/, ''), 58);
    a0 = pair.a;
    b0 = pair.b;
  }
  const hooks = ['｜どっちがおすすめ？違いと最安値', '｜どっちがおすすめ？', '｜違いと最安値を比較', '｜違いを比較'];
  for (const budget of [26, 22, 18]) {
    const a = shortName(a0, budget);
    const b = shortName(b0, budget);
    if (!a || !b) continue;
    const base = `${a} vs ${b}`;
    for (const h of hooks) {
      if (dispWidth(base + h) <= 58) return base + h;
    }
  }
  const a = shortName(a0, 16);
  const b = shortName(b0, 16);
  return truncateWidth(`${a} vs ${b}｜違いを比較`, 58, 0);
}

export function buildArticleDescription({ id, rawTitle, cleanProdName, categoryLabel, categorySub, priceStr, isContentArticle, subtitle, introText, contentMarkdown }) {
  if (isContentArticle) {
    return buildFeatureDescription({ theme: extractTheme(rawTitle), n: extractCount(rawTitle, subtitle || ''), subtitle: subtitle || '', slug: id, title: rawTitle, introText: introText || '', contentMarkdown: contentMarkdown || '' });
  }
  if (id && DESC_OVERRIDES[id]) return DESC_OVERRIDES[id];
  const name = shortName(cleanProdName || rawTitle, 44, 14);
  const sub = String(categorySub || '').split('・')[0].trim();
  const cat = categoryLabel || 'コスメ';
  const patterns = [
    `${name}の口コミ・評判を検証しました。${cat}としての使用感や注意点を整理し、最安値情報もまとめています。`,
    `${sub ? sub + 'が気になる方に人気の' : '人気の'}${name}。実際の口コミと使用感、メリット・注意点、最安値ショップを比較しました。`,
    `${name}の成分・使用感・口コミを詳しく解説します。${cat}選びで失敗しないための注意点と最安値も紹介します。`,
  ];
  let d = patterns[hashStr(id || rawTitle) % patterns.length];
  if (priceStr && !/オープン価格/.test(priceStr) && d.length < 105) {
    d += `参考価格は${priceStr}です。`;
  }
  return d;
}

// [2026-12-14] 説明文は各ページ自身の副題・導入文・本文から組み立てる。
// 旧実装は recommendedItemCodes 先頭商品名（無関係カテゴリの商品が混入）を
// 全特集へ流し込み、定型汚染（例: 美白美容液ページにヘアケアブランド名）を生んでいた。
function cleanDescText(raw) {
  return String(raw || '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/\*\*/g, '')
    .replace(/`/g, '')
    .replace(/\s+/g, ' ')
    .replace(/[!！]/g, '。')
    .replace(/。+/g, '。')
    .trim();
}

function descSentences(raw) {
  const text = cleanDescText(raw);
  const found = text.match(/[^。]+。/g) || [];
  return found.map((x) => x.trim()).filter((x) => x.length >= 8);
}

function contentDescSentences(markdown) {
  const out = [];
  for (const rawLine of String(markdown || '').split('\n')) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#') || line.startsWith('|') || line.startsWith('-') || line.startsWith('<') || line === '---') continue;
    if (line.includes('プロモーション')) continue;
    if (/^(Q\d*|A)[.．]/.test(line)) continue;
    for (const sentence of descSentences(line)) {
      if (sentence.length < 15) continue;
      if (/^(といった|など|そして、|また、)/.test(sentence)) continue;
      out.push(sentence);
    }
  }
  return out;
}

export function buildFeatureDescription({ theme, n, subtitle, slug, title, introText, contentMarkdown }) {
  if (slug && DESC_OVERRIDES[slug]) return DESC_OVERRIDES[slug];
  const seen = new Set();
  const ownSentences = [];
  for (const source of [subtitle, introText]) {
    for (const sentence of descSentences(source)) {
      if (!seen.has(sentence)) {
        seen.add(sentence);
        ownSentences.push(sentence);
      }
    }
  }
  let desc = '';
  for (const sentence of ownSentences) {
    if (desc.length + sentence.length <= 160) desc += sentence;
    if (desc.length >= 120) break;
  }
  if (desc.length < 120) {
    for (const sentence of contentDescSentences(contentMarkdown)) {
      if (seen.has(sentence) || desc.includes(sentence)) continue;
      if (desc.length + sentence.length <= 160) {
        desc += sentence;
        seen.add(sentence);
      }
      if (desc.length >= 120) break;
    }
  }
  if (desc.length >= 80) return desc;
  const base = cleanDescText(subtitle || introText || title || theme);
  if (base.length >= 40) {
    const cut = base.slice(0, 155);
    const clause = cut.lastIndexOf('、');
    return (clause >= 60 ? cut.slice(0, clause) : cut.replace(/[、・\s]+$/, '')) + '。';
  }
  const subject = cleanDescText(theme || title || 'この特集');
  return n
    ? `${subject}のおすすめ${n}選について、悩み別に合うタイプと、買う前に確認したい仕様・使い方のポイントを整理しました。`
    : `${subject}について、悩みに合う選び方と、買う前に確認したい仕様・使い方のポイントを整理しました。`;
}

export function buildComparisonDescription({ rawTitle, verdictSummary, nameA, nameB }) {
  const v = String(verdictSummary || '').replace(/\s+/g, ' ').trim();
  if (v) {
    const sentences = v.match(/[^。！？]*[。！？]/g) || [];
    let d = '';
    for (const s of sentences) {
      if ((d + s).length > 140) break;
      d += s;
    }
    if (d.length >= 40) return d;
  }
  let a0 = nameA || '';
  let b0 = nameB || '';
  if (!a0 || !b0) {
    const pair = parseComparisonPair(rawTitle);
    if (pair) { a0 = pair.a; b0 = pair.b; }
  }
  if (a0 && b0) {
    const a = shortName(a0, 26);
    const b = shortName(b0, 26);
    return `${a}と${b}の違いを、価格・成分・使用感で比較しました。肌悩みや使うシーン別に、どちらがおすすめかを検証しています。`;
  }
  return '価格・成分・使用感を徹底比較し、どちらがおすすめかを検証しました。';
}

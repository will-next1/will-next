// FAQデータを保持する変数
let faqData = [];

// 入力文字数の上限
const MAX_INPUT_LENGTH = 200;

// 最小入力文字数（短すぎる入力を弾く）
const MIN_INPUT_LENGTH = 2;

// 短い語だけでは対象を特定できない場合は、既存の回答から選んでもらう。
const SHORT_FAQ_ROUTES = new Map([
    ['制作費', 'website-price'],
    ['売上', 'salon-sales-growth'],
    ['売り上げ', 'salon-sales-growth'],
    ['集客', 'salon-acquisition'],
    ['予約', ['contact-general', 'salon-acquisition', 'website-connections']],
    ['予約ボタン', 'website-connections'],
    ['見積', ['payment-estimate-cancel', 'salon-plan-comparison', 'ai-price']],
    ['見積もり', ['payment-estimate-cancel', 'salon-plan-comparison', 'ai-price']],
    ['見積り', ['payment-estimate-cancel', 'salon-plan-comparison', 'ai-price']],
    ['スマホ', ['website-mobile', 'ai-mobile']],
    ['スマートフォン', ['website-mobile', 'ai-mobile']],
    ['領収書', 'payment-invoice'],
    ['領収証', 'payment-invoice'],
    ['請求書', ['payment-invoice', 'payment-monthly']],
    ['支払い', 'payment-method'],
    ['振込', 'payment-method'],
    ['オンライン', 'salon-remote'],
    ['リピート', 'salon-retention'],
    ['再来', 'salon-retention'],
    ['客単価', 'salon-menu-pricing'],
    ['診断結果', ['audit-delivery', 'salon-diagnosis-details']],
    ['sns', ['salon-sns', 'website-connections']],
    ['meo', 'salon-meo'],
    ['seo', ['website-seo', 'audit-about']],
    ['line', ['contact-line', 'salon-line', 'website-connections']],
    ['電話', 'contact-general'],
    ['メール', 'contact-general'],
    ['文章', ['website-writing', 'ai-writing']],
    ['チャットボット', ['ai-line-chatbot', 'chatbot-about']],
    ['相談したい', 'contact-start']
]);

// データの読み込み（JS変数から直接取得）
async function loadFaqData() {
    if (faqData.length > 0) return;
    if (typeof FAQ_DATA !== 'undefined') {
        faqData = FAQ_DATA;
        console.log("FAQデータを読み込みました:", faqData.length, "件");
    } else {
        console.error("FAQデータが見つかりません。chatbot-data.js が読み込まれているか確認してください。");
    }
}
// IDからFAQを検索する
function findFaqById(id) {
    return faqData.find(faq => faq.id === id) || null;
}

// カテゴリーに属するFAQ一覧を返す
function getFaqsByCategory(category) {
    return faqData.filter(faq => faq.category === category);
}

// テキストの正規化（全角半角、大文字小文字の統一など）
function normalizeText(text) {
    if (!text) return "";
    let normalized = text
        .normalize('NFKC').trim()
        .toLowerCase()
        // 全角英数字を半角に変換
        .replace(/[Ａ-Ｚａ-ｚ０-９]/g, function(s) {
            return String.fromCharCode(s.charCodeAt(0) - 0xFEE0);
        })
        // 全角スペースを半角に
        .replace(/　/g, " ");

    // 同義語の統一
    normalized = normalized.replace(/エーアイ|エイアイ/g, 'ai').replace(/チャットジーピーティー|チャットジーピーティ|チャットgpt/g, 'chatgpt');
    normalized = normalized.replace(/hpb|ホトペ|ホットペッパービューティー/g, 'ホットペッパー');
    normalized = normalized.replace(/インスタグラム/g, 'instagram').replace(/(?<!オン)ライン/g, 'line');
    normalized = normalized.replace(/らいと/g, 'ライト').replace(/すたんだーど/g, 'スタンダード').replace(/ぷれみあむ/g, 'プレミアム');
    normalized = normalized.replace(/hp|ウェブサイト|webサイト|web サイト/g, "ホームページ");
    normalized = normalized.replace(/値段|価格|費用|予算|コスト/g, "料金");
    normalized = normalized.replace(/作成|構築|開発|立ち上げ/g, "制作");
    normalized = normalized.replace(/修正|変更|更新|直す|直して/g, "修正");
    normalized = normalized.replace(/(?<!イン)サイト/g, "ホームページ");
    normalized = normalized.replace(/ヶ月|ケ月|箇月|カ月/g, "か月");
    normalized = normalized.replace(/[？?。！!\s]/g, "");

    // 制作プランの金額表記をそろえる（例 6万6千円、６万６０００円、6.6万円）。
    normalized = normalized.replace(/(?<![\d.])(?:6万(?:6千|6000)|6\.6万|六万六千)(?![\d万千])/g, '66000')
        .replace(/(?<![\d.])(?:9万(?:9千|9000)|9\.9万|九万九千)(?![\d万千])/g, '99000');
    return normalized;
}

// 業種と移動先は固定し、入力された文字列をHTMLやURLに入れない。
const WEBSITE_SAMPLES = [
    [/建設|建築|工務店/, '建設会社', 'sample-construction'],
    [/製造|金属加工/, '製造業', 'sample-manufacturing'],
    [/不動産|住宅/, '不動産会社', 'sample-housing'],
    [/会計事務所|税理士/, '会計事務所', 'sample-accounting'],
    [/福祉|介護|デイサービス|老人ホーム|高齢者|こもれび/, '福祉施設', 'sample-komorebi', 'デイサービス「こもれび」では、施設での一日を写真で伝え、見学の相談へ案内しています。'],
    [/ビストロ|bistroverde/, 'ビストロ', 'sample-bistro-verde', '「Bistro Verde」では、店内や料理の写真と一緒に、席を予約するボタンを配置しています。'],
    [/カフェ|喫茶/, 'カフェ', 'sample-cafe'],
    [/パン屋|ベーカリー/, 'ベーカリー', 'sample-bakery'],
    [/焼肉|焼き肉/, '焼肉店', 'sample-yakiniku'],
    [/飲食|レストラン|料理店|イタリアン/, '飲食店', 'samples-food'],
    [/ネイル/, 'ネイルサロン', 'sample-nail'],
    [/まつげ|まつ毛|マツエク|アイラッシュ/, 'アイラッシュサロン', 'sample-eyelash'],
    [/エステ/, 'エステサロン', 'sample-esthetic'],
    [/美容室|美容院|ヘアサロン/, '美容室', 'sample-hair'],
    [/美容|サロン/, '美容サロン', 'samples-beauty'],
    [/整体院|整体/, '整体院', 'sample-seitai'],
    [/企業|法人|会社|施設/, '企業・施設', 'samples-business']
];

function websiteSampleAnswer(q, followUp = false) {
    const sampleRequest = /サンプル|制作例|制作事例|制作実績|デザイン例|見本|作例|ホームページの?例/.test(q);
    if (!sampleRequest && !followUp && !/^(?:こもれび|bistroverde)(?:を見たい)?$/.test(q)) return null;
    if (/料金|いくら|利用料|インスタ|instagram|チラシ|動画|ロゴ|名刺|診断/.test(q)) return null;
    const sample = WEBSITE_SAMPLES.find(([pattern]) => pattern.test(q));
    if (!sample) return null;
    const [pattern, label, anchor, description] = sample;
    if (!sampleRequest && !/^(?:系|事業(?:所|系)?|施設|店|サロン|向け)?(?:は|も|のも|を)?(?:見たい|ありますか|どうですか)?$/.test(q.replace(pattern, ''))) return null;
    const base = findFaqById('website-samples');
    return {type:'found', faq:{
        ...base,
        title: label + 'のホームページ制作例',
        answer: (description || label + '向けのデザイン見本をご覧いただけます。') + '<br><br>画像を押すと、パソコン版とスマホ版を拡大して見られます。',
        link: base.link.replace('#works', '#' + anchor),
        linkText: anchor === 'sample-komorebi' ? 'デイサービス「こもれび」を見る' : label + 'の制作例を見る'
    }};
}

// 依頼先の地域や業種より、具体的に尋ねられた契約条件や費用を優先する。
function websiteInquiry(q, lastFaqId, category, region) {
    if (/診断|月額プラン|コンサル|経営相談|集客支援|インスタ|instagram|他社|既存/.test(q)) return null;
    const site = /ホームページ|web制作|ウェブ制作|シンプル制作|制作代行/.test(q);
    const context = category === 'ホームページ制作' || lastFaqId?.startsWith('website-');
    const short = context && /^(?:それの|その)?(?:契約期間|キャンセル|解約|支払|実績|何ページ|納期|お直し|修正)/.test(q);
    const production = site || short || /制作(?:の|中|途中|契約|費|料金|実績)|納品後/.test(q);
    if (production && /キャンセル|解約|返金|取り消し/.test(q)) return 'payment-estimate-cancel';
    if (production && /契約期間|最低契約|何か月契約|契約の期間|契約の縛り/.test(q)) return 'website-contract';
    if (production && /後払|支払|振込|払います|いつ払|払う|入金/.test(q) && !/分割|カード|前金|着手金|月額/.test(q)) return 'payment-method';
    if ((production || context || /制作中|制作途中/.test(q)) && /(?:制作|作業)(?:の)?(?:中|途中)|納品前/.test(q) && /修正|お直し/.test(q)) return 'website-draft-fix';
    if (/料金表.*(?:修正|差し替え)|1か月.*(?:過ぎ|超え|以降).*修正|修正.*1か月/.test(q)) return 'website-after-fix';
    if ((site || context) && /保守|管理料金|管理費/.test(q)) return 'website-after-management';
    if ((site || context) && /月額|毎月|月々|月にいくら|維持費|サーバー代/.test(q) && !/修正|ドメイン.*メール/.test(q)) return 'website-domain-hosting';
    if (/制作事例|納品したホームページ|何件.*(?:作|制作|納品)|(?:制作|納品).*何件/.test(q)) return 'website-work';
    if (/ネットショップ|ecホームページ/.test(q) && /作れ|制作|対応|頼め/.test(q)) return 'website-pages-features';
    if (/(?:66|99),?000円/.test(q) && /何ページ|ページ数/.test(q)) return 'website-pages-features';
    if (/(?:66|99),?000円/.test(q) && /税込|税別|消費税/.test(q)) return 'website-price';
    if (/^ホームページ(?:の制作|制作)?を(?:頼みたい|お願いしたい|依頼したい|申し込みたい)(?:です)?$/.test(q)) return 'website-flow';
    if (/制作実績|納品実績|^実績|ホームページ.*実績|実績.*ホームページ|の実績(?:は|を|が|$)/.test(q)) return 'website-work';
    if (production && /何ページ|ページ数は/.test(q)) return 'website-pages-features';
    if (/新しい(?:内容|料金|写真|文章).*(?:修正|差し替え)|お直し|作り直し.*無料|納品後.*(?:修正|写真|差し替え)|(?:新しい写真|料金改定|写真の差し替え).*(?:無料|いくら|料金)/.test(q)) return 'website-after-fix';
    if (/^(?:制作費|制作料金)(?:は|いくら|はいくら|はいくらですか|を教えて)?$/.test(q)) return 'website-price';
    if (/見本|サンプル|制作例|制作事例|作例/.test(q)) return null;
    const location = region || /から(?:でも|も)(?:依頼|相談|頼|お願い)/.test(q);
    const industry = /業種|サロン以外|建設|建築|製造|不動産|運送|農業|学習塾|工務店|士業|事務所|クリニック|企業|会社|介護施設|福祉施設|飲食店|整体院|ネイルサロン(?:でも|のホームページ)|美容室(?:でも|のホームページ)|(?:業|店|院|工場|教室|法人|施設|事業者)(?:でも|のホームページ)/.test(q);
    if ((location || industry) && /料金|制作費|いくら|金額/.test(q) && production && !/修正|訪問|交通費|出張|維持費/.test(q)) return 'website-price';
    if (production && /納期|何日|何週間|いつ完成/.test(q) && !/納品後|修正/.test(q)) return 'website-period';
    if (/訪問|出張|交通費|来て|集客|予約|制作費|料金|いくら|納期|修正|安全|ai活用/.test(q)) return null;
    if (/^契約期間(?:は|はどのくらいですか)?$/.test(q)) {
        if (category === '美容サロンの集客支援') return 'salon-meo-cancel';
        return ['website-contract', 'salon-meo-cancel'];
    }
    if (/^(?:建設業|製造業|飲食店|不動産業|学習塾|運送業|農業|士業|福祉施設)(?:は|でも|も)?$/.test(q) && lastFaqId !== 'website-samples') return 'website-area';
    if (!site && /^(?:遠方|県外)でも相談/.test(q)) return 'salon-remote';
    if (site && /のホームページ(?:は|を|も)?(?:作れますか|制作できますか|お願いできますか|頼めますか)$/.test(q) && !/複数|機能|決済|会員|無料|予約|急ぎ|写真|ブログ|ネットショップ|ecホームページ/.test(q)) return 'website-area';
    if ((industry || location) && /対応|お願い|作れ|依頼|頼め|大丈夫|可能|業種|相談でき|制作でき|作って/.test(q)) return 'website-area';
    return null;
}

// 料金や診断は、共通語の一致数よりも質問中のサービス名を優先する。
// 文脈だけで別サービスの金額・納期を断定しない。
function routeFaqIntent(q, lastFaqId, category) {
    const result = (...ids) => {
        const candidates = ids.map(findFaqById).filter(Boolean);
        if (!candidates.length) return { type: 'none' };
        return candidates.length === 1 ? { type: 'found', faq: candidates[0] }
            : { type: 'ambiguous', candidates };
    };
    const price = /料金|いくら|金額|有料|無料|見積|診断料|19,?800/.test(q);
    const plan = /ライト|スタンダード|プレミアム/.test(q);
    const diagnosis = /診断|レポート/.test(q);
    if (/パスワード|認証コード|顧客名簿/.test(q) || /ログイン情報.*(送|教え|入力)/.test(q)) return result('contact-security');
    if (/相談だけ.*(?:無料|有料|いくら|料金)/.test(q)) return result('consultation-free');
    if (/診断/.test(q) && /何問|何分野|22問|10問/.test(q) && /サロン|無料|セルフ|シート|10問|22問/.test(q)) return result('salon-self-check');
    if (/相談だけ|契約しないと|契約なしで相談|契約せず(?:に)?相談|勝手に契約|契約になります|契約成立/.test(q)) return result('consultation-contract');
    // 管理者が用意した具体的な質問は、広いカテゴリーの案内より優先する。
    const specific = faqData.filter(f => f.specific && f.questions.some(question => normalizeText(question) === q));
    if (specific.length) return result(...specific.map(f=>f.id));
    // 当サイトの対策と、診断サービス・外部AIの相談を区別する。
    const ourSite = /(?:この|ここの|当|御社の?|貴社の?|そちらの?|ウィルネクストの?)(?:ホームページ|チャット|サイト)|ウィルネクスト|^(?:会社|御社|貴社|そちら)(?:の|は)/.test(q);
    const chatPrivacy = /チャット|チャットボット|チャットポット|入力した(?:内容|情報|データ)|質問(?:文|内容|は|が)/.test(q)
        && /安全|セキュリティ|履歴|保存|残る|残り|記録|外部|送信|送り|送ら|送る|漏れ|漏えい|漏洩|個人情報|学習/.test(q);
    const externalTool = /chatgpt|gemini|ジェミニ|claude|クロード|line|(^|[^a-z])ai(?![a-z])/.test(q) || AI_PRODUCT_NAMES.some(([,pattern]) => pattern.test(q));
    const security = /サイバー|不正アクセス|ハッキング|セキュリティ|安全|暗号化|https|ssl|ウイルス対策|情報漏|個人情報|プライバシー|改ざん/.test(q);
    // 制作を依頼するサイトと、いま閲覧中のサイトを分ける。
    const production = /制作|作って|作る|作った|作られ|納品|静的|(?:99|66),?000円/.test(q);
    if (/静的(?:な)?ホームページ/.test(q) && /メリット|利点|特長|特徴|仕組み|とは|なぜ|どうして/.test(q)) return result('website-security');
    if (security && !chatPrivacy && !/診断|このホームページ|当ホームページ|他社|他店/.test(q)
        && (production || (!ourSite && !externalTool && /ホームページ/.test(q)))) return result('website-security');
    if (ourSite && (security || chatPrivacy) && !/診断項目|裏側診断/.test(q)) return result('site-security');
    if (externalTool && /情報漏|個人情報|機密|セキュリティ|サイバー攻撃/.test(q) && !/診断/.test(q)) return result('ai-safe-use');
    if (!/診断|チェック項目|他社|他店/.test(q) && !externalTool) {
        if (chatPrivacy || /サイバー(?:攻撃|対策|セキュリティ)|ホームページの安全性|セキュリティ対策|情報漏[え洩れ]|不正アクセス/.test(q)) return result('site-security');
        if (/^(?:安全性|安全|個人情報|セキュリティ|https|ssl|プライバシー|ウイルス対策)(?:は|について|ですか|は大丈夫ですか)?$/.test(q)) return result('site-security');
    }
    const web = /ホームページ|web制作|ウェブ制作|制作代行|シンプル制作|(?:66|99),?000円/.test(q);
    const salon = !web && (/経営支援|経営相談|集客支援|コンサル/.test(q)
        || (category === '美容サロンの集客支援' || lastFaqId?.startsWith('salon-')) && !/制作|納品/.test(q));
    const region = /北海道|青森県?|岩手県?|宮城県?|秋田県?|山形県?|福島県?|茨城県?|栃木県?|群馬県?|埼玉県?|千葉県?|東京都?|神奈川県?|新潟県?|富山県?|石川県?|福井県?|山梨県?|長野県?|岐阜県?|静岡県?|愛知県?|三重県?|滋賀県?|京都府?|大阪府?|兵庫県?|奈良県?|和歌山県?|鳥取県?|島根県?|岡山県?|広島県?|山口県?|徳島県?|香川県?|愛媛県?|高知県?|福岡県?|佐賀県?|長崎県?|熊本県?|大分県?|宮崎県?|鹿児島県?|沖縄県?|全国|県外|他県|遠方|名古屋|横浜|札幌|神戸|仙台|地方|(?:都|府|県|市|区)(?=から|でも|ですが|に住)|対応地域|対応エリア/.exec(q);
    if (salon && /実績|支援事例/.test(q)) return result('salon-work');
    if (salon && !/個人サロン/.test(q) && /業種|どんなサロン|サロン以外|美容室以外|(?:業|店|施設|サロン|美容室)でも/.test(q)) return result('salon-meo-type');
    if (salon && /対応地域|対応エリア|訪問エリア/.test(q)) return result('salon-visit-area');
    if (region && !/料金|金額|いくら|制作費|納期|訪問|交通費|出張|来て|住所|所在地|実績|事例|サンプル|診断|修正|予約|契約|インスタ|instagram|採用|補助金|出身|所在地|月額|毎月|保守|支払|後払|何ページ|決済|ネットショップ/.test(q)
        && (q === region[0] || /でも|から|ですが|です$|対応|依頼|頼め|お願い|可能|相談|大丈夫|作れ|制作|は$|も$|に住/.test(q))) {
        return result(salon ? 'salon-remote' : 'website-nationwide');
    }
    if (salon && /^月額(?:料金)?(?:は|はいくら)?$/.test(q)) return result('salon-plan-comparison');
    const inquiry = websiteInquiry(q, lastFaqId, category, region);
    if (inquiry) return Array.isArray(inquiry) ? result(...inquiry) : result(inquiry);
    const sample = websiteSampleAnswer(q, lastFaqId === 'website-samples');
    if (sample) return sample;
    const latestAi = routeLatestAiTopic(q);
    if (latestAi) return result(latestAi);
    const service = routeServiceIntent(q);
    if (service) return result(...(Array.isArray(service) ? service : [service]));
    const clarification = routeClarificationIntent(q);
    if (clarification) return result(...(Array.isArray(clarification) ? clarification : [clarification]));
    const companyStaff = routeCompanyStaffIntent(q);
    if (companyStaff) return result(companyStaff);
    const instagram = routeInstagramIntent(q);
    if (instagram) return result(instagram);
    const detailed = routeDetailedTopic(q);
    if (detailed) return result(...(Array.isArray(detailed) ? detailed : [detailed]));
    if (price && /ホームページ.*(作る|作り|作れ|作って)/.test(q) && !diagnosis) return result('website-price');
    if (/ホームページ.*動画/.test(q) && /設置|埋め込|載せ/.test(q) && !price) return result('website-pages-features');
    if (/請求書.*発行/.test(q) && !/適格|インボイス/.test(q)) return result('contact-general');
    if (/振込先/.test(q)) return result('contact-general');
    if (/支払.*方法/.test(q) && !plan && !/月額/.test(q)) return result('payment-method');
    if (/初回相談|相談料/.test(q)) return result('consultation-free');
    if (diagnosis && /ホームページ|裏側|seo|url|19,?800/.test(q) && /(?:サロン|お店|店舗)(?:の|向けの?)?(?:(?:集客|経営)(?:の)?)?診断/.test(q)) return result('audit-price','salon-diagnosis-price','consultation-free');
    if (price && /ホームページ.*制作/.test(q) && /サロン|コンサル/.test(q)) return result('website-price','salon-plan-comparison');
    if (/aio|aeo/.test(q) && /とは|意味|何です|違い|必ず|保証/.test(q)) return result('website-seo');
    if (/(^|[^a-z])ai(?![a-z])|chatgpt|codex/.test(q) && !/診断|検索|ホームページ/.test(q)) {
        if(price) return result('ai-price');
        if(/初心者|使ったこと|苦手|初めて|難しい/.test(q)) return result('ai-beginner');
        return result('ai-support-about');
    }
    // 支払い・解約の質問を、プラン料金や新規制作の質問と混同しない。
    if (/解約|自動更新|最低契約|契約期間|何か月|縛り/.test(q) && (plan || /月額|コンサル|サロン|meo/.test(q))) return result('salon-meo-cancel');
    if (/支払|振込|請求/.test(q) && plan) return result('payment-monthly');
    if (/払い|支払|振込|請求/.test(q) && /月額|サブスク/.test(q)) return result('payment-monthly');
    if (/交通費|出張費|駐車料金|無料.*訪問|訪問.*無料/.test(q)) return result('salon-visit-cost');
    if (/セルフ|診断シート|登録不要/.test(q) || (diagnosis && /自分で|自己/.test(q) && /サロン|お店|店舗/.test(q) && !/ホームページ|裏側|seo|url/.test(q))) return result('salon-self-check');
    if (/無料/.test(q) && /初回|相談|簡易|話せ/.test(q) && !/ホームページ.*診断/.test(q)) return result('consultation-free');
    if (diagnosis) {
        if (/無料|初回|簡易/.test(q) && /19,?800|有料.*診断/.test(q) && /違い|比較|と/.test(q)) {
            if (/19,?800|ホームページ|裏側/.test(q)) return result('consultation-free','audit-price');
            if (/サロン|店舗|お店/.test(q)) return result('consultation-free','salon-diagnosis-price');
            return result('consultation-free','salon-self-check','salon-diagnosis-price','audit-price');
        }
        if (/ホームページ|裏側|seo|ai検索|url|表示速度|19,?800|縦型|制作会社/.test(q)) {
            if (price && /いつ|納期|何日|日数|期間/.test(q)) return result('audit-price','audit-delivery');
            if (/いつ|納期|何日|日数|期間/.test(q)) return result('audit-delivery');
            if (/形式|pdf|レポート|制作会社.*(送|渡)|どう.*(もら|受け取)/.test(q) && !price) return result('audit-report-format');
            if (/項目|34|表示速度/.test(q)) return result('audit-items');
            if (/悪い|悪かった|修正|直し|改善|エラー|問題.*見つか/.test(q)) return result('audit-badresult');
            if (/申込|申し込|依頼/.test(q)) return result('audit-apply');
            return result(price ? 'audit-price' : 'audit-about');
        }
        if (/サロン|お店|店舗/.test(q)) {
            if (/無料|簡易|初回/.test(q)) return result('consultation-free');
            if (price && /いつ|納期|何日|日数|期間/.test(q)) return result('salon-diagnosis-price','salon-diagnosis-details');
            if (/いつ|納期|何日|日数|期間|形式|pdf|レポート|項目|内容|どう.*(もら|受け取)/.test(q) && !price) return result('salon-diagnosis-details');
            if (/資料/.test(q)) return result('salon-materials');
            if (/申込|申し込|依頼|悪い|悪かった|改善|エラー|問題.*見つか/.test(q)) return result('salon-diagnosis-details','contact-general');
            return result('salon-diagnosis-price');
        }
        if (/資料/.test(q)) return result('salon-materials');
        if (/無料|簡易|初回/.test(q)) return result('consultation-free');
        if (/いつ|納期|何日|日数|期間/.test(q)) return result('audit-delivery','salon-diagnosis-details');
        // サービス名がない診断の質問は、該当する内容を選択肢に含めて確認する。
        if (!price) {
            if (/形式|pdf|レポート|どう.*(もら|受け取)/.test(q)) return result('audit-report-format','salon-diagnosis-details');
            if (/項目|具体的.*内容|チェック/.test(q)) return result('audit-items','salon-diagnosis-details');
            if (/悪い|悪かった|修正|直し|改善|エラー|問題.*見つか/.test(q)) return result('audit-badresult','salon-diagnosis-details','contact-general');
            if (/申込|申し込|依頼/.test(q)) return result('audit-apply','salon-diagnosis-details','contact-general');
            return result('audit-about','salon-diagnosis-price','consultation-free','salon-self-check');
        }
        return result('consultation-free','salon-self-check','salon-diagnosis-price','audit-price');
    }
    if (/^(?:お)?問(?:い)?合わ?せ(?:を?したい(?:です)?|たい(?:です)?|できますか|できる|するには)?$/.test(q)) return result('contact-general');
    if (/問い合わせ方法|連絡先|電話番号|受付時間|営業時間|所在地|住所|どこにあります|メールアドレス|どうやって申し込/.test(q) && !/修正|変え|設置|載せ/.test(q)) return result('contact-general');
    if (price && /オンライン.*相談|電話で相談/.test(q)) return result('consultation-free','salon-plan-comparison');
    if (/遠方|オンライン.*相談|電話で相談|県外/.test(q)) return result('salon-remote');
    if (/訪問|対応エリア|対応地域|店舗に来|千葉県|埼玉県|東京23区|東京都23区|茨城県/.test(q)) return result('salon-visit-area');
    if (/茨城|千葉|埼玉/.test(q) && /来|訪問|対応/.test(q)) return result('salon-visit-area');
    if (/資料.*(なく|ない)|相談.*用意/.test(q)) return result('salon-materials');
    if (/googleマップ|meo/.test(q) && /効果|成果|いつ/.test(q)) return result('salon-meo-effect');
    if (/googleマップ|meo/.test(q) && /上位|対策|順位/.test(q)) return result('salon-meo');
    if (/検索.*(必ず|上位)|上位表示|ai検索.*表示/.test(q)) return result('website-seo');
    if (/元データ|ソースファイル|著作権|ホームページのデータ/.test(q)) return result('website-handover');
    if (/制作.*流れ|ホームページ.*流れ|公開まで.*手順/.test(q)) return result('website-flow');
    if (/維持費/.test(q) && /修正|無料/.test(q)) return result('website-extra-cost');
    const names = ['ライト','スタンダード','プレミアム'].filter(n=>q.includes(n));
    if (names.length > 1 || /プラン.*(違い|比較|選)|サロン.*月額料金|サロン相談.*料金|コンサル.*料金/.test(q)) return result('salon-plan-comparison');
    if (plan) {
        if (/解約|契約|支払/.test(q)) return null;
        return result({'ライト':'salon-light-price','スタンダード':'salon-standard-price','プレミアム':'salon-premium-price'}[names[0]]);
    }
    if (/開業|オープン準備|お店を開/.test(q)) return result('salon-opening');
    // 設置・リンクの相談と、媒体を使った集客相談を分ける。
    if (/インスタ|instagram|line|ホットペッパー|hotpepper|sns|広告運用/.test(q) && /相談|集客|使い方|確認|投稿|運用/.test(q)) return result('salon-sns');
    if (/新規客|リピーター|再来率|失客|集客が|予約が入|売上を増/.test(q)) return result('salon-acquisition');
    // 内容不明の料金質問では、いずれかのサービスを勝手に選ばない。
    if (price && !/ホームページ|ページ|制作|サーバー|ドメイン|修正|維持費|更新|レッスン|支払|キャンセル|公開|年間|毎年|有料サービス|変え|メニュー|保守|見積/.test(q)) {
        if (/サロン|コンサル/.test(q)) return result('salon-plan-comparison');
        if (/追加|ランニング/.test(q)) return result('website-extra-cost','salon-plan-comparison','ai-price');
        if (/何が含ま|どこまで含ま/.test(q)) return result('website-scope','salon-plan-comparison','audit-items','ai-price');
        if (/月額/.test(q)) return result('website-price','website-extra-cost','salon-plan-comparison');
        return result('website-price','salon-plan-comparison','audit-price','ai-price');
    }
    return null;
}

// 製品名は入力の揺れを吸収し、料金・安全性・個別の用途を先に判定する。
const AI_PRODUCT_NAMES = [
    ['ai-astra', /astra|アストラ|(?:gpt|ジーピーティー)[-‐‑–]?6\.3(?!\d)/],
    ['ai-neon', /neon|ネオン/],
    ['ai-carbon', /carbon|カーボン/],
    ['ai-dots', /(?:^|[^a-z]|chatgpt)dots?(?![a-z])|ドッツ|ドット(?!絵|コム|ネット|ジェイピー)/],
    ['ai-duet', /duet|[デド][ュユ]エット|デュエト/],
    ['ai-muse', /(?:^|[^a-z]|meta)muse(?![a-z])|ミューズ/],
    ['ai-grok', /grok(?:bot|pot|ボット|ポット)?|グロッ?ク(?:bot|[ボポ]ッ?ト)?/]
];

function routeLatestAiTopic(q) {
    if (/このチャット|ここのチャット|診断|ネオン(?:カラー|ネイル|看板)|カーボン(?:紙|素材|ニュートラル)/.test(q)) return null;
    const products = AI_PRODUCT_NAMES.filter(([,pattern]) => pattern.test(q)).map(([id]) => id);
    const gemini = /gemini|ジェミニ/.test(q);
    const chatgpt = /chatgpt|チャッピー/.test(q);
    const namesAi = products.length || gemini || chatgpt || /(^|[^a-z])ai(?![a-z])|claude|クロード/.test(q);
    const asksPrice = /料金|いくら|有料|無料|月額|利用料|金額/.test(q);
    if (namesAi && /顧客情報|顧客データ|お客様の情報|個人情報|機密|安全性|カルテ|プライバシー|クレジットカード|カード番号/.test(q)) return 'ai-safe-use';
    if (/line/.test(q) && /チャットボット|チャットproオプション|自動返信|自動応答|自動で(?:返|答|回答)/.test(q)) return 'ai-line-chatbot';
    if ((gemini || (namesAi && /google|グーグル|マップ/.test(q))) && /口コミ|クチコミ|レビュー|ビジネスプロフィール|ビジネスノートブック/.test(q)) return 'ai-google-reviews';
    if (namesAi && /ホームページ/.test(q) && asksPrice) {
        if (/作る|作り|作れ|制作/.test(q) && !/ツール|利用料|サポート|講座/.test(q)) return 'website-price';
        return null;
    }
    if (/^(?:どの|どんな)aiエージェントが(?:ある|ありますか)/.test(q)) return 'ai-agent-comparison';
    if (/^(?:ai|生成ai)(?:の)?(?:最新|比較|使い分け)(?:は|を教えて)?$/.test(q)) return /最新/.test(q) ? 'ai-news' : 'ai-agent-comparison';
    if (products.length && /著作権|商用利用/.test(q)) return 'ai-rights';
    if (products.includes('ai-dots') && /無料プラン|利用条件|使える条件|誰でも|表示され|使えない|利用できない|スマホ|スマートフォン|電源|パソコン.*(切|オフ)/.test(q)) return 'ai-dots-access';
    if (asksPrice && (products.length || gemini || /claude|クロード|aiエージェント|ai.*料金.*比較|ai.*月額/.test(q)) && !/競合|他店|料金表/.test(q)) {
        return /サポート|講座|導入支援|教わる/.test(q) ? 'ai-price' : 'ai-tool-cost';
    }
    if (products.length > 2) return 'ai-agent-comparison';
    if ((chatgpt || products.includes('ai-astra')) && (gemini || products.some(id => ['ai-neon','ai-carbon'].includes(id)))) return 'ai-chatgpt-gemini';
    if (products.length === 2 && products.includes('ai-neon') && products.includes('ai-carbon')) return 'ai-gemini';
    if (products.length > 1 || /どのai|おすすめのai|aiのおすすめ|7つのai|aiエージェント.*(?:比較|違い|選び|どれ)|ai.*(?:どれがいい|どれを選|どれがおすすめ|どれがオススメ)/.test(q)) return 'ai-agent-comparison';
    if (products.length && /比較|違い|使い分け|どっち|どちら/.test(q) && !/競合|店舗|他店|売上|資料|前週|前月/.test(q)) {
        if (/codex|work|コーデックス/.test(q) || (chatgpt && products.includes('ai-dots'))) return 'ai-tool-choice';
        return gemini ? 'ai-gemini' : 'ai-agent-comparison';
    }
    // dotsには停止・外部接続などの専用回答がある。
    if (products.length && products[0] !== 'ai-dots') return products[0];
    if (/^(?:chatgpt)?dots?(?:とは|って何|は)?$/.test(q)) return 'ai-dots';
    if (gemini) return 'ai-gemini';
    if (/^(?:ai|生成ai)(?:には|に|で)?(?:何ができる|なにができる)(?:の|のですか|んですか|か)?$/.test(q)) return 'ai-support-about';
    if (/^(?:最新(?:の)?ai|最近のai)|aiの?最新|新しいai/.test(q) && !/調べ|調査|収集|競合|他店|検索/.test(q)) return 'ai-news';
    if (namesAi && /最新(?:情報|ニュース|動向|の動き)|新機能|ニュース|アップデート/.test(q) && !/調べ|調査|収集|競合|他店|検索/.test(q)) return 'ai-news';
    if (namesAi && /音声入力/.test(q)) return 'ai-meeting';
    if (/^(?:インスタ|instagram|リール).*(?:動画|リール).*分析/.test(q)) return 'ai-video';
    if (namesAi && !asksPrice) {
        if (/どこまで.*任せ|任せ.*どこまで/.test(q) && !products.length) return 'ai-limits';
        if (/秘書/.test(q) && !products.length) return 'ai-secretary';
        if (/新規出店|出店.*採算|事業計画/.test(q)) return 'ai-expansion';
        if (/適正人数|スタッフ.*(?:教育|研修|必要人数)/.test(q)) return 'ai-staff';
        if (/決算書|経営相談|経営.*分析/.test(q)) return 'ai-data';
        if (/ホットペッパー|googleマップ.*集客|広告.*効果.*分析/.test(q)) return 'ai-promotion';
        if (/(?:instagram|インスタ).*(?:集客|活用)/.test(q) && !/動画|リール|集客.*(?:効果|上が|増)/.test(q)) return 'ai-instagram';
        if (/ホームページ/.test(q) && /作れ|作りたい|作る|制作/.test(q)) return 'ai-website-tools';
    }
    return null;
}

function routeServiceIntent(q) {
    const shortQuestion = SHORT_FAQ_ROUTES.get(q);
    if (shortQuestion) return shortQuestion;

    // 価格の前に、何を修正するのかを確かめる。
    const site = /ホームページ|(?:web|ウェブ)ページ|シンプル制作|(?:他社|別の制作会社).*ページ|^(?:今ある|既存の|古い|公開後の|納品後の)?ページ/.test(q);
    if (site && /修正|更新|手直し|直し/.test(q) && !/診断|制作中|納品前|公開前|修正回数|作り直し|移行/.test(q)) {
        const existing = /他社|別の制作会社|既存|今ある|古い/.test(q) && !/他社(?:制作)?(?:ではなく|じゃなく)/.test(q);
        const delivered = /公開後|納品後|公開してから|シンプル制作|作った後|作ってもらった後/.test(q) &&
            !/シンプル制作(?:ではなく|じゃなく)/.test(q);
        if (existing && delivered) return 'website-update-options';
        if (existing) return 'website-renewal';
        if (delivered && /料金|いくら|無料|有料|金額|費|1か月/.test(q)) return 'website-after-fix';
        if (/料金|いくら|金額|修正代|更新代|修正費|更新費|見積/.test(q)) return 'website-update-options';
    }
    if (/メールアドレス|独自メール|ドメイン.*メール/.test(q) &&
        /作れ|作り|作る|取得|設定|発行|用意|使え|使いた/.test(q)) return 'website-domain-email';

    // お店のLINE運用と、当社への連絡を分ける。
    if (site && /line/.test(q) && /載せ|設置|ボタン|埋め込|つな|リンク/.test(q) &&
        !/診断|修正|更新|他社|既存/.test(q)) return 'website-connections';
    if (/^line(?:ではなく|じゃなく|でなく)[、,]?(?:メール|電話|フォーム)で.*(?:相談|連絡|問(?:い)?合)/.test(q)) return 'contact-general';
    if (/line/.test(q) && !/活用|運用|集客|配信|リンク|設置|ボタン|つな|お客様|顧客|自店|店舗の|お店の|うちの|公式を作/.test(q) &&
        /lineで.*(?:相談|連絡|問(?:い)?合)|(?:相談|連絡|問(?:い)?合).*lineで|公式line.*(?:あります|ある|教え|追加)|line.*(?:連絡先|id|qrコード)/.test(q)) return 'contact-line';
    if (/全業種|対応業種|どの業種|どんな業種|業種を問わず/.test(q) || (site && /業種|サロン以外|全国対応/.test(q))) return 'service-overview';
    if (/サロン以外.*(?:業種|会社|頼|相談)|(?:飲食店|整体院|一般企業).*(?:ホームページ.*(?:制作|作)|でも.*(?:頼|お願い|対応))/.test(q)) return 'service-overview';

    if (/^(?:全国(?:から)?(?:対応|相談)(?:ですか|できますか|してますか|可能ですか)?|(?:zoom|ズーム|オンライン)で(?:打ち合わせ|面談|相談)(?:できますか|できる|したい|は可能ですか)(?:ですか)?)$/.test(q)) return 'salon-remote';
    if (/来てもら|来てくれ|来られ|来れ|出張|訪問/.test(q) && /東京|北海道|大阪|京都|[都道府県市](?:で|に|は|へ|の)|遠方/.test(q) && !/費|料金|無料|いくら|駐車/.test(q)) return 'salon-visit-area';
    if (/^[一-龯々]{2,9}(?:都|道|府|県|市)(?:でも|にも|で|は)対応(?:できますか|していますか|可能ですか)$/.test(q)) return 'salon-visit-area';
    if (/^(?:aiエージェントで[、,]?(?:お店|サロン)の(?:仕事|業務)は何が(?:ラク|楽)になる(?:の|んですか|のですか|ですか)?|aiエージェントを(?:サロン|お店)でどう使(?:う|いますか))$/.test(q)) return 'ai-agent-salon';
    if (/^(?:どうすれば)?(?:うちの|当店の|サロンの|美容サロンの|お店の|店舗の)?(?:売上|売り上げ)(?:を(?:増やしたい|伸ばしたい|上げたい)(?:です|んです|のですが|と思っています)?|が(?:上がりますか|伸びますか|伸び悩んでいます|伸び悩んでいる)|アップ(?:の方法|したい(?:です)?))$/.test(q)) return 'salon-sales-growth';

    const rules = [
        [/^(?:公開後(?:に|も)?|公開してから)(?:直せる|直せますか|修正できる|修正できますか)$/, 'website-after-fix'],
        [/^(?:予約(?:数)?(?:が|は)?(?:増えない|少ない)|(?:新規の)?(?:お客さん|お客様|客)が(?:来ない|増えない))(?:です|んです|のですが)?$/, 'salon-acquisition'],
        [/^(?:常連(?:さん)?|リピート(?:率)?)(?:を|が)?(?:増やしたい|増えない|増やすには)(?:です)?$/, 'salon-retention'],
        [/^(?:客単価|単価)を上げたい(?:です)?$/, 'salon-menu-pricing'],
        [/^(?:売上|売り上げ|集客)(?:は|の|を)?(?:保証(?:してくれる|してもらえる|してくれますか|しますか|(?:は)?(?:ある|ありますか))|保証されますか)$/, 'salon-acquisition'],
        [/^(?:新規)?予約(?:数)?(?:を増やせる|が増える)(?:保証|確約)(?:は)?(?:ある|ありますか)$/, 'salon-acquisition'],
        [/^(?:新規|来店)?予約(?:数)?を減らしたくない(?:です)?$/, 'salon-acquisition'],
        [/^(?:新規)?予約を増やしたい(?:が|けど)[、,]?(?:ai|chatgpt)は使いたくない(?:です)?$/, 'salon-acquisition'],
        [/^(?:売上|売り上げ)(?:を増やす|を伸ばす|アップ(?:の)?)(?:ための)?(?:料金|見積)(?:はいくら|は|を知りたい|を教えて|はいくらですか)?$/, ['salon-plan-comparison', 'website-price', 'ai-price']],
        [/^line(?:公式)?で(?:お店の|サロンの)?(?:売上|売り上げ|予約|再来)を(?:伸ばしたい|増やしたい|上げたい)(?:です)?$/, 'salon-line'],
        [/^(?:ai|chatgpt)で文章を(?:作りたい|作る|制作したい|書きたい)(?:です)?$/, 'ai-writing'],
        [/^(?:お店|サロン)でaiエージェントを使いたい(?:です)?$/, 'ai-agent-salon'],
        [/^(?:相談の予約(?:は|を)?(?:できますか|できる|したい)|予約の修正|予約を(?:修正|変更)したい)(?:です)?$/, 'contact-general'],
        [/^(?:スマホ|スマートフォン|レスポンシブ)対応(?:してる|していますか|してますか|ですか|できますか|できる|は可能ですか)?$/, 'website-mobile'],
        [/^(?:見積(?:もり|り)?だけでも(?:いい|よい|大丈夫|できますか|いいですか|大丈夫ですか)|見積書(?:が|を)?(?:ほしい|ください))$/, 'payment-estimate-cancel'],
        [/^(?:(?:カード|クレカ|クレジットカード)(?:で)?(?:払い|支払|払|決済)(?:い|え)?(?:できる|できますか|可能ですか|ますか)|(?:クレカ|カード|クレジットカード)は?(?:使える|使えますか))$/, 'payment-credit'],
        [/^領収(?:書|証)(?:を|が|は)?(?:ほしい|欲しい|ください|出せる|出せますか|もらえる|発行できる)$/, 'payment-invoice'],
        [/^(?:土日|土曜日|日曜日|祝日)(?:も|に)(?:やってる|やっていますか|やってますか|営業してる|営業していますか|相談できる)$/, 'consultation-availability'],
        [/^(?:夜は)?何時まで(?:ですか|やってる|営業していますか)?$/, 'contact-general'],
        [/^(?:担当|担当者|相談の担当|担当の方)は(?:誰|どなた|どんな人|どんな方)(?:ですか)?$/, 'company-representative'],
        [/^(?:ホームページ|ページ|サイト)(?:の)?(?:制作)の?(?:納期|制作期間)(?:は|を)?(?:どのくらい|どれくらい|知りたい|教えて|ですか)?$/, 'website-period'],
        [/^(?:納期(?:は(?:どの|どれ)くらい)?|いつまでにできる(?:んですか|のですか)?)(?:ですか)?$/, ['website-period','audit-delivery','salon-diagnosis-details']],
        [/^(?:一番|いちばん|最も)安いプラン(?:は|はどれ|はどれですか)?$/, ['website-price','salon-plan-comparison']],
        [/^(?:途中)?(?:キャンセル|解約)(?:したい(?:です)?|したいのですが|できる|できますか|したらどうなる|(?:の)?(?:条件|料金)(?:を(?:教えて|知りたい))?)?$/, ['payment-estimate-cancel','salon-meo-cancel']],
        [/^(?:来店|面談|予約|訪問).*(?:キャンセル|取り消し)(?:したい|できますか|たい)$/, 'contact-general'],
        [/^(?:ホームページ|制作).*(?:キャンセル|解約).*(?:たい|でき|条件|料|どうなる)$/, 'payment-estimate-cancel']
    ];
    return rules.find(([pattern]) => pattern.test(q))?.[1] || null;
}

// 短い悩みの表現を拾う。料金・診断・契約の条件を勝手に変更しない。
function routeClarificationIntent(q) {
    if (/このチャット|ここのチャット/.test(q) && /ai|人間|自動|予約|申込|申し込|受付/.test(q)) return 'chatbot-about';
    if (/顧客情報|お客様の情報|個人情報|機密/.test(q) && /ai|chatgpt|dots|ドッツ/.test(q)) return 'ai-safe-use';
    if (/ホームページ/.test(q) && /月額費|月々|毎月.*(料金|かか)|維持費|ランニング/.test(q) && !/診断/.test(q)) return 'website-extra-cost';
    if (/女性|男性|スタッフ|従業員|社員/.test(q) && /名前|氏名|総人数|年齢|何歳/.test(q)) return 'company-staff-details';
    if (/男性.*(スタッフ|従業員|社員).*(いる|います)|従業員.*(一人|ひとり|1人)/.test(q)) return 'company-staff-details';
    if (/^(授業|レッスン|講座)(は|を|について)/.test(q)) return ['website-lesson','ai-beginner','instagram-about'];
    if (/インスタ|instagram/.test(q) && /授業|講座|教室|レッスン/.test(q)) return /料金|いくら/.test(q) ? 'instagram-price' : 'instagram-about';
    if (/ai|chatgpt/.test(q) && /一から|いちから|基礎から/.test(q)) return 'ai-beginner';
    if (/パソコン|スマホ/.test(q) && /苦手|初心者/.test(q) && !/ホームページ|料金/.test(q)) return 'ai-beginner';
    if (/今日|明日|今から|日曜日|土日|祝日/.test(q) && /相談|来て|来れ|訪問|対応/.test(q)) return 'consultation-availability';
    if (/相談に.*(行|伺)|個人でも相談|男性でも相談/.test(q)) return 'consultation-availability';
    if (/電話相談|電話で相談/.test(q) && !/料金|無料|いくら/.test(q)) return 'salon-remote';
    if (/女性.*(お客様|お客|客).*(増や|集客)/.test(q)) return 'salon-acquisition';
    if (/途中.*(やめ|止め)/.test(q)) {
        if (/ホームページ/.test(q)) return 'payment-estimate-cancel';
        if (/インスタ|instagram/.test(q)) return 'instagram-management';
        const aiTool = /chatgpt|codex|(^|[^a-z])(?:dots?|work)(?![a-z])|ドッツ|ドット(?!絵|コム|ネット|ジェイピー)/.test(q);
        if (aiTool || /(^|[^a-z])ai(?![a-z])/.test(q)) {
            if (/サポート|相談|講座|導入支援|教わ/.test(q)) return ['ai-price','contact-general'];
            return aiTool ? 'ai-tool-cost' : ['ai-price','ai-tool-cost','contact-general'];
        }
        if (/制作/.test(q)) return 'payment-estimate-cancel';
        // 「月額」だけでは、サロン専用プランの解約条件を適用しない。
        if (/サロン|コンサル|ライト|スタンダード|プレミアム|meo/.test(q)) return 'salon-meo-cancel';
        return ['payment-estimate-cancel','salon-meo-cancel'];
    }
    return null;
}

function routeCompanyStaffIntent(q) {
    // お客様のお店の人員相談・制作物の相談と、当社の対応体制を区別する。
    if (/うちの|当店|自店|お客様|顧客|採用|求人|シフト|勤務表|配置|紹介ページ|紹介文|写真|画像|動画|マニュアル|研修資料/.test(q)) return null;
    if (/女性/.test(q) && /担当|スタッフ|従業員|相談|訪問|対応|教え|お願い|指名|希望|います|いる|何人|何名/.test(q)) {
        if (/希望|指名|相談したい|お願い|訪問|対応して|教え|担当して/.test(q)) return 'company-female-request';
        return 'company-staff';
    }
    if (/(従業員|スタッフ|社員).*(います|いる|何人|何名|人数)|何人で.*(運営|対応|やって)|高崎.*(一人|ひとり)|一人で.*(運営|やって)/.test(q)) return 'company-staff';
    if (/誰が.*(対応|担当|訪問|教え)|誰に相談|代表者.*(誰|どなた)|高崎.*(どんな人|経歴)|担当者.*誰/.test(q)) return 'company-representative';
    return null;
}

function routeInstagramIntent(q) {
    const named = /インスタ|instagram/.test(q);
    const distinctive = /ストーリ(?:ー|ーズ)|ハッシュタグ|ハイライト|インサイト/.test(q);
    if (!named && !distinctive) return null;
    if (named && /ホームページ/.test(q) && /リンク|ボタン|埋め込|設置/.test(q) && !/料金|いくら|診断/.test(q)) return 'website-connections';
    // ホームページへの設置や他媒体の相談は、既存の担当回答へ渡す。
    if (/ホームページ|診断|line|ホットペッパー|著作権|商用利用|個人情報|顧客データ|機密/.test(q)) return null;
    if (/広告費|媒体費|広告.*(料金|いくら)/.test(q)) return 'salon-channel-budget';
    if (/解約|キャンセル|契約期間|最低契約|支払|振込/.test(q)) return 'instagram-management';
    if (/料金|いくら|金額|見積|有料|無料/.test(q) && !/料金表|料金を.*(載せ|投稿)|料金設定/.test(q)) return 'instagram-price';
    if (/(?<!ハイ)ライト|スタンダード|プレミアム/.test(q)) return 'instagram-price';
    if (/自動投稿|予約投稿|投稿.*(自動|予約)|自動.*(投稿|返信)|dm.*自動/.test(q)) return 'instagram-automation';
    if (/運用代行|丸ごと|全部任せ|外注|投稿作業|投稿代行|dm対応|dm.*(任せ|代行)/.test(q)) return 'instagram-management';
    // AIでの文章・画像・動画づくりは、それぞれの具体的な回答を使う。
    if (/ai|chatgpt|dots|ドッツ|codex/.test(q)) return null;
    if (/ハッシュタグ|タグ.*(選|見直|修正|付け|つけ)/.test(q)) return 'instagram-hashtags';
    if (/分析|インサイト|数字|保存数|比較|振り返|反応.*(見|確認|調べ)/.test(q)) return 'instagram-insights';
    if (/フォロワー|いいね|リーチ|再生回数|必ず.*集客/.test(q)) return 'instagram-followers';
    if (/頻度|何時|週何回|毎日投稿|予定表|投稿.*時間|時間.*ない/.test(q)) return 'instagram-schedule';
    if (/使い分け|違い/.test(q) && /フィード|リール|ストーリ/.test(q)) return 'instagram-content';
    if (distinctive && /ストーリ|ハイライト/.test(q)) return 'instagram-stories';
    if (/プロフィール|予約|投稿.*ネタ/.test(q)) return 'salon-instagram';
    if (/画像|写真|リール|動画|dm.*返信|投稿文|文章/.test(q)) return null;
    if (/投稿.*(手伝|作|制作|内容)|何を載せ|何を投稿/.test(q)) return 'instagram-content';
    if (/運用/.test(q)) return 'instagram-management';
    if (/^(インスタ|instagram)(について|は|については)?$|について教えて|何を.*(でき|手伝)|始めたい|苦手|活用.*相談/.test(q)) return 'instagram-about';
    return null;
}

function routeDetailedTopic(q) {
    // 動画や資料の「制作料金」を、ホームページの標準制作費と混同しない。
    const asksWorkFee = /料金|いくら|有料|無料|見積(?!書)/.test(q);
    if (asksWorkFee && /ホームページ.*動画|動画.*ホームページ/.test(q) && !/診断/.test(q)) return 'website-pages-features';
    const namedWork = /動画|リール|翻訳|文字起こし|議事録|チラシ|ポスター|店内pop|シフト|勤務表/.test(q)
        || /(?:資料|請求書|見積書).*(制作|作り|作る|作っ|ひな形|整理|転記)/.test(q);
    if (asksWorkFee && namedWork && !/ホームページ|診断|ライト|スタンダード|プレミアム|月額プラン|chatgpt|dots|ドッツ|ドット|codex|work|ツール|商用利用|著作権|個人情報|顧客データ|機密/.test(q)) return 'ai-price';
    const capability = routeAiCapability(q);
    if (capability) return capability;
    // 「AI」を書かない相談は、作業と困りごとが具体的な場合だけ拾う。
    const workNeed = routeAiWorkTopic(q, false);
    if (workNeed) return workNeed;
    if (/解約|キャンセル|契約期間|支払|振込|最低契約/.test(q)) return null;
    if (/ホームページ/.test(q) && /値上げ/.test(q) && /修正/.test(q)) return 'website-renewal';
    if (/ai(?![a-z])/.test(q)) {
        if (/料金|いくら|有料|無料/.test(q)) return null;
        if (/顧客データ|お客様の情報|間違い|そのまま使|何を入力/.test(q)) return 'ai-safe-use';
        if (/自動化|定期的|全部任せ|同じ作業/.test(q)) return 'ai-automation';
        if (/売上|表を|資料を|他店|口コミをまとめ/.test(q)) return 'ai-data';
        if (/案内文|返信|キャンペーン|メニューの説明|お客様向け/.test(q)) return 'ai-writing';
        return null;
    }
    if (/ホームページ|サイト|hp|制作/.test(q) && /料金|いくら|金額/.test(q) && !/66,?000|99,?000|レッスン/.test(q)) return null;
    if (/診断/.test(q)) return null;
    const rules = [
        [/66,?000.*99,?000|99,?000.*66,?000|制作プラン.*(選|迷|違)|自分で修正.*迷/, 'website-plan-choice'],
        [/写真.*(ない|なく|用意でき|撮れば)|スマホで撮/, 'website-photos'],
        [/原稿.*(ない|ありません)|文章.*(苦手|考えて)|何を載せ|強み.*分から|内容.*決まってない/, 'website-writing'],
        [/サンプル|制作例|参考.*ホームページ|高級感.*デザイン/, 'website-samples'],
        [/スマホ.*(見やす|見れ|表示|文字)|スマートフォン対応/, 'website-mobile'],
        [/操作レッスン|修正.*レッスン|修正する方法|入れ替える練習/, 'website-lesson'],
        [/ホームページ.*(開かない|消え)|予約ボタン.*動か|画像.*表示されない|リンク.*開きません|エラーが出/, 'website-trouble'],
        [/インスタだけ|snsだけ|ホームページ.*(必要|意味)/, 'website-sns-only'],
        [/ホットペッパー.*(クーポン|写真|掲載|予約が入|文章)/, 'salon-hpb'],
        [/投稿.*(ネタ|続けられ)|何を投稿|インスタ.*(プロフィール|予約)|フォロワー/, 'salon-instagram'],
        [/line.*(配信|来店後|再来|活用)/, 'salon-line'],
        [/口コミ.*(返信|返事|活用|生か)|悪い口コミ|レビュー.*返信/, 'salon-reviews'],
        [/広告費|媒体費|ホットペッパー代|費用対効果|どの媒体|頼りすぎ/, 'salon-channel-budget'],
        [/値上げ|値引き|客単価.*上げ|安売り|メニュー.*見直|料金設定/, 'salon-menu-pricing'],
        [/リピートしない|次につながらない|戻ってこない|次回予約|常連.*減|失客が多/, 'salon-retention'],
        [/予約枠|スタッフ.*(配置|予約)|予約.*偏|接客の流れ|業務.*追われ/, 'salon-operations'],
        [/数字.*(見方|記録)|利益が出ている|お金が残らない|客数と客単価/, 'salon-metrics'],
        [/何から相談|何も決まって|まず話|まとまっていない|どのサービス/, 'contact-start']
    ];
    return rules.find(([pattern])=>pattern.test(q))?.[1] || null;
}

// 製品名だけの質問や具体的な成果物を、一般的なAI案内から分ける。
function routeAiCapability(q) {
    const dots = /(^|[^a-z])dots?(?![a-z])|ドッツ|ドット(?!絵|コム|ネット|ジェイピー)/.test(q);
    const work = /chatgptwork|chatgptワーク|(^|[^a-z])work(?![a-z])|ワークで/.test(q);
    const codex = /codex|コーデックス/.test(q);
    const ai = /(^|[^a-z])ai(?![a-z])|chatgpt|チャットgpt/.test(q) || dots || work || codex;
    if (!ai && !/excel|エクセル|スプレッドシート/.test(q)) return null;
    // 診断や制作の料金は、これまでのサービス別の回答へ回す。
    if (/診断/.test(q) || (/ホームページ.*(制作|作る|作り|作れ|作って)/.test(q) && /料金|いくら|金額/.test(q) && !dots && !work && !codex)) return null;
    if (/パスワード|認証コード|ログイン情報/.test(q)) return 'contact-security';
    if (/顧客データ|お客様の情報|個人情報|機密|何を入力/.test(q)) return 'ai-safe-use';
    if (/商用利用|著作権/.test(q) && !/サポート.*料金|制作.*(料金|いくら)/.test(q)) return 'ai-rights';
    if (dots && /無料プラン|利用条件|使える条件|誰でも|表示され|使えない|利用できない|スマホ|スマートフォン|電源|パソコン.*(切|オフ)/.test(q)) return 'ai-dots-access';
    if (/無料/.test(q) && /使える|使えます|使う|利用できる/.test(q) && !/相談|サポート|講座/.test(q)) return 'ai-tool-cost';
    const workTopic = routeAiWorkTopic(q, true);
    const asksFee = /料金|いくら|有料|無料|利用料|月額|見積もり|見積り/.test(q);
    if (workTopic && !asksFee) return workTopic;
    if (/解約|契約期間|支払|振込/.test(q)) return /サポート|相談|講座/.test(q) ? 'ai-price' : 'ai-tool-cost';
    if (/競合|他店/.test(q) && /比較|調べ|調査/.test(q) && !/サポート.*料金|利用料/.test(q)) return 'ai-research';
    if (/料金表.*(作り|作れ|制作)/.test(q) && !/いくら|利用料/.test(q)) return 'ai-documents';
    if (/値上げ.*(案内|文章|お知らせ)/.test(q)) return 'ai-writing';
    if (/料金|いくら|金額|有料|無料|利用料|月額/.test(q)) {
        if (/サポート|相談|教わる|講座|導入支援/.test(q) && !/利用料.*(含|別)/.test(q)) return 'ai-price';
        if (dots || work || codex || /chatgpt|チャットgpt|ツール/.test(q)) return 'ai-tool-cost';
        return 'ai-price';
    }
    if ((dots || work || codex || /chatgpt|チャットgpt/.test(q)) && /違い|使い分け|比較/.test(q) && !/競合|店舗|他店|売上|資料/.test(q)) return 'ai-tool-choice';
    if (/どのai|aiツール.*選/.test(q)) return 'ai-tool-choice';
    if (/顧客データ|お客様の情報|個人情報|機密|間違い|そのまま使|何を入力/.test(q)) return 'ai-safe-use';
    if (dots && /止め|停止|勝手|全部任せ|任せる範囲|自動送信|自動投稿|キャンセル/.test(q)) return 'ai-dots-control';
    if (/連携|接続|gmail|ドライブ|カレンダー|外部サービス|パソコン.*操作/.test(q)) return 'ai-connections';
    if (dots) return 'ai-dots';
    if (/excel|エクセル|スプレッドシート|グラフ|集計|数式/.test(q)) return 'ai-spreadsheets';
    if (/リマインド|締め切り|締切|毎週|毎月|定期レポート|予定.*忘れ/.test(q)) return 'ai-reminders';
    if (/画像|写真|バナー|イラスト|背景/.test(q)) return 'ai-images';
    if (/提案書|手順書|マニュアル|スライド|パワーポイント|powerpoint|研修資料|pdf.*まとめ|資料.*(制作|作り|作れ)/.test(q)) return 'ai-documents';
    if (/競合|商圏|公開情報|最新情報|調査.*(結果|比較)/.test(q)) return 'ai-research';
    if (codex || /アプリ|業務用.*ツール|ホームページ.*点検/.test(q)) return 'ai-website-tools';
    if (work) return 'ai-work';
    // ChatGPTという呼び方でも、既存の実務別回答を選べるようにする。
    if (/自動化|同じ作業|全部任せ/.test(q)) return 'ai-automation';
    if (/売上|口コミ.*(まとめ|分析)|資料.*整理/.test(q)) return 'ai-data';
    if (/案内文|返信|投稿文|キャンペーン.*文章|メニュー.*説明|(?:sns|instagram|インスタ).*投稿/.test(q)) return 'ai-writing';
    return null;
}

// 新しい用途と、製品名を使わない日常の相談を対応する説明に結び付ける。
function routeAiWorkTopic(q, explicitAi) {
    if (!explicitAi && /ホームページ|診断|訪問|交通費|月額|ライト|スタンダード|プレミアム|解約|契約|支払|振込|いくら|料金|無料|有料|見積もり|見積り/.test(q)) return null;
    if (/動画.*(作らず|いらない|不要).*文章/.test(q)) return 'ai-writing';
    if (explicitAi && /動画と画像|画像と動画/.test(q)) return ['ai-video','ai-images'];
    if (explicitAi && /スマホ|スマートフォン/.test(q) && /動画|リール/.test(q)) return ['ai-video','ai-mobile'];
    if (/商用利用|著作権|(画像|イラスト|動画).*広告.*(使|利用)|写真.*(加工|使用).*いい|音楽.*(権利|付け.*いい)/.test(q)) return explicitAi ? 'ai-rights' : null;
    if (explicitAi && /効果|何時間|どれくらい.*(時間|減ら|時短)|集客.*(増|改善|上が)|必ず.*(売上|集客)|売上.*(予測|上が|増)/.test(q)) return 'ai-effect';
    if (explicitAi && /できない|苦手なこと|任せてはいけない|間違えません|放置|だけで全部/.test(q)) return 'ai-limits';
    if (explicitAi && /スマホ|スマートフォン|パソコン.*(必要|なく|ない|なし)/.test(q)) return 'ai-mobile';
    if (explicitAi && /何.*準備|始める準備|始め方|頼み方|どう頼|何から始め|プロンプト|何を相談|お店に合う.*活用/.test(q)) return 'ai-getting-started';
    if (/議事録|文字起こし|音声.*(文章|文字)|会議.*(まとめ|メモ|決定)|打ち合わせ.*(メモ|整理)/.test(q)) return 'ai-meeting';
    if (/翻訳|英訳|和訳|外国人向け|多言語|外国語|メニュー.*英語|英語.*(お客様|返信|案内)|中国語.*案内/.test(q)) return 'ai-translation';
    if (/動画|リール|字幕|ショート動画/.test(q) && (explicitAi || /作り|作れ|作る|制作|台本|構成|付け|相談|編集|大変/.test(q))) return 'ai-video';
    if (/チラシ|店内pop|店内ポップ|ポスター/.test(q) && (explicitAi || /作り|作れ|作る|制作|考え|用意|大変/.test(q))) return 'ai-flyer';
    if (/請求書|見積書/.test(q) && (explicitAi || /作り|作れ|制作|ひな形|転記|数字.*確認/.test(q))) return 'ai-invoices';
    if (explicitAi && /インボイス.*(作り|作れ|作る|制作)/.test(q)) return 'ai-invoices';
    if (/経理|領収書|レシート|経費|会計ソフト|帳簿/.test(q) && (explicitAi || /整理|集計|入力|減ら|大変|自動化/.test(q))) return 'ai-bookkeeping';
    if (/シフト|勤務表|希望休|勤務予定/.test(q) && (explicitAi || /作り|作れ|制作|整理|大変|まとめ/.test(q))) return 'ai-shifts';
    if (/予約管理|予約対応|予約データ|予約.*(返信|確認.*文章|変更.*任せ)|予約.*修正.*任せ/.test(q) && (explicitAi || /時間|下書き|作り|作れ|整理|自動化/.test(q))) return 'ai-booking';
    if (/投稿.*(考え|文章|文を|下書き)|sns.*文章|返信|メール.*返事/.test(q) && /時間|大変|減ら|楽に|考えて|下書き/.test(q)) return 'ai-writing';
    if (/資料.*(作り|作る|作っ|制作)|説明資料|マニュアル|手順書/.test(q) && /大変|時間|楽に|減ら|作り|作れ|作る|作っ/.test(q)) return 'ai-documents';
    if (!explicitAi && /インスタ|instagram/.test(q) && /大変|時間.*かか/.test(q)) return ['salon-instagram','ai-writing'];
    if (/売上.*集計|数字.*転記/.test(q) && /時間|面倒|楽に|減ら/.test(q)) return 'ai-spreadsheets';
    return null;
}

// 「それはいくら？」など、直前に表示した回答を指す短い質問だけを扱う。
// サービス名を含む新しい質問には文脈を上書きしない。
function searchFollowUp(q, lastFaqId) {
    const last = findFaqById(lastFaqId);
    if (!last) return null;
    const result = (...ids) => {
        const candidates = ids.map(findFaqById).filter(Boolean);
        return candidates.length === 1 ? {type:'found',faq:candidates[0]}
            : candidates.length ? {type:'ambiguous',candidates} : null;
    };
    if (last.id.startsWith('ai-')) {
        if (/^(?:有料|無料)(?:は|ですか|なの|で使える|で使えますか)?$/.test(q)) return result('ai-tool-cost');
        if (/^(?:どれがいい|違いは|比較したい|使い分けは|ほかのaiは)$/.test(q)) return result('ai-agent-comparison');
        const shortTopics = {動画:'ai-video',リール:'ai-video',議事録:'ai-meeting',文字起こし:'ai-meeting',翻訳:'ai-translation',チラシ:'ai-flyer',予約管理:'ai-booking',シフト:'ai-shifts',請求書:'ai-invoices',経理:'ai-bookkeeping',スマホ:'ai-mobile',準備:'ai-getting-started'};
        const short = q.match(/^(動画|リール|議事録|文字起こし|翻訳|チラシ|予約管理|シフト|請求書|経理|スマホ|準備)(は|も|では|でも|はどう|はできる|もできる|もできますか|でもできますか|はどうですか)?$/);
        if (short) return {...result(shortTopics[short[1]]), contextFaqId:shortTopics[short[1]]};
        if (/^(ほかには|他には|ほかにできること|他にできること|具体例を教えて)$/.test(q)) return {...result('ai-support-about'),contextFaqId:'ai-support-about'};
    }
    if (last.id.startsWith('instagram-') || last.id === 'salon-instagram') {
        const topics = {ストーリーズ:'instagram-stories',ストーリー:'instagram-stories',ハイライト:'instagram-stories',ハッシュタグ:'instagram-hashtags',投稿頻度:'instagram-schedule',インサイト:'instagram-insights',運用代行:'instagram-management',自動投稿:'instagram-automation',予約投稿:'instagram-automation',画像:'ai-images',リール:'ai-video',動画:'ai-video'};
        const short = q.match(/^(ストーリーズ|ストーリー|ハイライト|ハッシュタグ|投稿頻度|インサイト|運用代行|自動投稿|予約投稿|画像|リール|動画)(は|も|はどう|はどうですか|もできますか)?$/);
        if (short) return {...result(topics[short[1]]),contextFaqId:topics[short[1]]};
    }
    if (/^(それ|これ|そのプラン|そのサービス)?(は|の)?(料金|金額|いくら)(は|ですか|なの|になりますか|を教えて|かかる|かかりますか)?$/.test(q)) {
        if (last.id.startsWith('instagram-') || last.id === 'salon-instagram') return result('instagram-price');
        if (['consultation-free','salon-self-check','website-lesson'].includes(last.id)) return result(last.id);
        if (last.category === 'AIエージェント' || ['ai-dots','ai-dots-access','ai-work','ai-website-tools','ai-tool-cost'].includes(last.id)) return result('ai-tool-cost');
        if (last.id.startsWith('audit-')) return result('audit-price');
        if (['website-extra-cost','website-after-fix','website-after-management','website-domain-hosting'].includes(last.id)) return result(last.id);
        if (['website-renewal','website-trouble'].includes(last.id)) return result('website-renewal');
        if (last.id.startsWith('website-')) return result('website-price');
        if (last.id.startsWith('ai-')) return result('ai-price');
        if (last.id.startsWith('salon-diagnosis')) return result('salon-diagnosis-price');
        if (/^salon-(light|standard|premium)-price$|^salon-opening$/.test(last.id)) return result(last.id);
        if (last.id.startsWith('salon-')) return result('salon-plan-comparison');
    }
    if (/^(それ|これ|そのプラン)?(は|の)?(期間|納期|いつできる|何日|何か月|どれくらいかかる)(は|ですか|くらい|かかりますか)?$/.test(q)) {
        if (last.id.startsWith('audit-')) return result('audit-delivery');
        if (['website-price','website-scope','website-flow','website-period','website-plan-choice','website-photos','website-writing','website-samples','website-area','website-nationwide','website-work','website-contract','website-mobile','website-sns-only'].includes(last.id)) return result('website-period');
        if (['website-lesson','website-after-fix','consultation-free'].includes(last.id)) return result(last.id);
        if (last.id.startsWith('salon-diagnosis')) return result('salon-diagnosis-details');
        if (/^salon-(light|standard|premium)-price$|^salon-plan-comparison$/.test(last.id)) return result('salon-meo-cancel');
        if(last.id==='salon-opening') return result('salon-opening');
        return {type:'message',text:'その内容の具体的な期間は、ご希望の作業や状況を確認したうえでご案内します。「問い合わせる」からご相談ください。'};
    }
    if (/^(それを|これを)?(お願いしたい|申し込みたい|相談したい|頼みたい)$/.test(q)) return result('contact-general');
    if (/^(もう少し|もっと)?詳しく(教えて|知りたい)?$/.test(q)) return last.related.length ? result(...last.related.slice(0,4)) : result(last.id);
    return null;
}

// 質問から回答を検索する（複数候補の返却に対応）
function searchAnswer(query, currentCategory = null, lastFaqId = null) {
    const normQuery = normalizeText(query);
    if (!normQuery || normQuery.length < MIN_INPUT_LENGTH || query.length > MAX_INPUT_LENGTH) return { type: "none" };

    if (/^(こんにちは|こんばんは|おはようございます|はじめまして|よろしくお願いします)$/.test(normQuery)) return {type:'message',text:'こんにちは。ホームページ制作、サロンの集客・経営相談、AI活用についてご案内します。今いちばん知りたいことをお知らせください。'};
    if (/^(ありがとう|ありがとうございます|助かりました|了解|わかりました|分かりました)$/.test(normQuery)) return {type:'message',text:'ありがとうございます。ほかに気になることがあれば続けてご質問ください。個別のご相談は「問い合わせる」からお進みいただけます。'};
    if ((currentCategory === 'ホームページ制作' || lastFaqId === 'site-security')
        && /^(?:なぜ|どうして|なんで)(?:安全|強い|サイバー攻撃に強い)(?:なの|の|のですか|なのですか|なんですか|ですか)?$/.test(normQuery)) {
        return {type:'found', faq:findFaqById(lastFaqId === 'site-security' ? 'site-security' : 'website-security')};
    }
    if ((currentCategory === 'ホームページ制作' || lastFaqId?.startsWith('website-'))
        && /^(?:サイバー攻撃|サイバーセキュリティ|セキュリティ|安全性|安全|不正アクセス|暗号化|https|ssl)(?:の?対策|に強い)?(?:は|は大丈夫|ですか|は大丈夫ですか|について)?$/.test(normQuery)) {
        return {type:'found', faq:findFaqById('website-security')};
    }
    const planContext = ['website-price','website-plan-choice'].includes(lastFaqId)
        || (!lastFaqId && currentCategory === 'ホームページ制作');
    if (planContext && /^(?:(?:私|自分|うち)には?)?(?:(?:どっち|どちら|どれ)(?:のプラン)?(?:が|を)?(?:いい|良い|おすすめ|オススメ|合う|合います|向いています|選べばいい|選ぶべき)?|違いは|何が違う|どう違う|おすすめは|比較したい)(?:の|ですか|のですか|か)?$/.test(normQuery)) {
        return {type:'found', faq:findFaqById('website-plan-choice')};
    }
    if (currentCategory === 'AIエージェント' || lastFaqId?.startsWith('ai-')) {
        // 省略した聞き返しだけを引き継ぎ、別サービス名のある質問は通常の検索に回す。
        const toolContext = currentCategory === 'AIエージェント' || ['ai-dots','ai-dots-access','ai-dots-control','ai-tool-cost','ai-work','ai-website-tools'].includes(lastFaqId);
        if (/^(?:個人情報|顧客情報|顧客データ|カルテ|プライバシー|安全|セキュリティ)(?:は|は大丈夫|は大丈夫ですか|ですか|について)?$/.test(normQuery)) return {type:'found', faq:findFaqById('ai-safe-use')};
        if (/^(?:どっち|どちら|どれ)が(?:いい|おすすめ|オススメ)(?:の|ですか|のですか)?$/.test(normQuery)) {
            const id = ['ai-chatgpt-gemini','ai-gemini'].includes(lastFaqId) ? lastFaqId : 'ai-agent-comparison';
            return {type:'found', faq:findFaqById(id)};
        }
        if (toolContext && /^(?:それ|これ)?(?:の|は)?(?:月額(?:料金)?|毎月|月に|月|利用料|導入料金|料金|金額)(?:は|が)?(?:いくら|どのくらい|どれくらい)?(?:ですか|なの|かかる|かかりますか|必要ですか|を教えて)?$/.test(normQuery)) return {type:'found', faq:findFaqById('ai-tool-cost')};
        if (!lastFaqId && /^(?:料金|いくら)(?:は|ですか)?$/.test(normQuery)) return {type:'found',faq:findFaqById('ai-tool-cost')};
        const topics = {秘書:'ai-secretary',経営:'ai-data',経営分析:'ai-data',売上分析:'ai-data',自動化:'ai-automation',安全性:'ai-safe-use',比較:'ai-agent-comparison',集客:'ai-promotion',料金比較:'ai-tool-cost',予約:'ai-booking',最新:'ai-news'};
        const topic = topics[normQuery.replace(/は$/, '')];
        if (typeof topic === 'string') return {type:'found', faq:findFaqById(topic)};
        if (/^(?:月額料金|利用料|月額)(?:は|はいくら|はいくらですか|はどれくらい必要ですか)?$/.test(normQuery)) return {type:'found',faq:findFaqById('ai-tool-cost')};
    }
    const followUp = searchFollowUp(normQuery, lastFaqId);
    if (followUp) return { ...followUp, contextFaqId: followUp.contextFaqId || lastFaqId };

    const routed = routeFaqIntent(normQuery, lastFaqId, currentCategory);
    if (routed) return routed;

    const candidates = [];

    for (const faq of faqData) {
        // 美容・素材の語に含まれる製品名を部分一致で拾わない。
        if (faq.id === 'ai-neon' && /ネオン(?:カラー|ネイル|看板)/.test(normQuery)) continue;
        if (faq.id === 'ai-carbon' && /カーボン(?:紙|素材|ニュートラル)/.test(normQuery)) continue;
        let score = 0;
        let exactMatch = false;

        // 1. questions(言い換え)との完全一致・部分一致
        for (const q of faq.questions) {
            const normQ = normalizeText(q);
            if (normQuery === normQ) {
                score = Math.max(score, 100);
                exactMatch = true;
            } else if (normQuery.includes(normQ) || normQ.includes(normQuery)) {
                score = Math.max(score, 50);
            }
        }

        // 2. キーワードの合致数
        let keywordMatches = 0;
        // 「料金・費用・価格」など、正規化後に同じ語は1回だけ数える
        const normalizedKeywords = new Set(faq.keywords.map(kw => normalizeText(kw)));
        for (const normKw of normalizedKeywords) {
            // 短すぎるキーワード（1文字）は部分一致を避ける
            if (normKw.length <= 1) continue;
            if (normQuery.includes(normKw)) {
                keywordMatches++;
                score += 10;
            }
        }

        // 複数キーワードが合致した場合のボーナス
        if (keywordMatches >= 2) {
            score += 20;
        }
        if (keywordMatches >= 3) {
            score += 15; // 3つ以上一致で追加ボーナス
        }

        // 質問自体に十分な一致がない回答は、前の話題だけで候補にしない
        if (!exactMatch && score < 20) continue;

        // 3. 質問に合致した候補だけにカテゴリーボーナスを付ける
        if (currentCategory && faq.category === currentCategory) {
            score += 5;
        }

        if (score > 0) {
            candidates.push({ faq, score, exactMatch });
        }
    }

    // スコア降順にソート
    candidates.sort((a, b) => {
        if (a.exactMatch !== b.exactMatch) return a.exactMatch ? -1 : 1;
        return b.score - a.score;
    });

    if (candidates.length === 0 || candidates[0].score < 20) {
        return { type: "none" };
    }

    // 同じカテゴリー内でも候補を絞れなければ選択肢を出す。
    if (!candidates[0].exactMatch &&
        candidates.length >= 2 &&
        candidates[0].score - candidates[1].score <= 15 &&
        candidates[0].faq.id !== candidates[1].faq.id) {
        const top = candidates.slice(0, 3).map(c => c.faq);
        return { type: "ambiguous", candidates: top };
    }

    return { type: "found", faq: candidates[0].faq };
}

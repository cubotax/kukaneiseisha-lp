import { createHash, createDecipheriv } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import part1 from './v20-part1';
import part2 from './v20-part2';
import part3 from './v20-part3';
import part4 from './v20-part4';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const headers = {
  'Cache-Control': 'private, no-store, max-age=0',
  'X-Robots-Tag': 'noindex, nofollow, noarchive, nosnippet',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src 'self' data:; font-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
};
let cached;
export function GET() {
  try {
    const key = process.env.DM_SHORT_V20_KEY;
    if (!key || !/^[a-f0-9]{64}$/.test(key)) throw Error('DM key unavailable');
    if (!cached) {
      const payload = Buffer.from(part1 + part2 + part3 + part4, 'base64');
      const decipher = createDecipheriv('aes-256-gcm', Buffer.from(key, 'hex'), payload.subarray(0,12));
      decipher.setAuthTag(payload.subarray(-16));
      const html = gunzipSync(Buffer.concat([decipher.update(payload.subarray(12,-16)),decipher.final()]));
      if (createHash('sha256').update(html).digest('hex') !== '70cabdca52acc6e433e1970cef4caef75092e0fbea992f94d58af4b052b9b5f9') throw Error('DM integrity check failed');
      const approvedHtml = html.toString('utf8');
      const stickerStyle = "alt=\"エアコン内部洗浄済シール\" data-dm-image=\"asset4\" style=\"display:block;width:76mm;height:auto;max-width:100%;margin:0 auto;\"";
      // Enlarge only the hotel sticker; keep the approved encrypted document intact.
      const withSticker = approvedHtml.replaceAll("私たちは、下請け業者を介さず自社で直接施工するため、", "空間衛生社では、下請け業者を介さず自社で施工するため、").replace(stickerStyle, stickerStyle.replace('76mm', '96mm'));
      const offerPattern = /(<div class="offer">[\s\S]*?<\/div>)(<p>[^<]*10％割引[^<]*<\/p>)/g;
      const offerMatches = [...withSticker.matchAll(offerPattern)];
      // Keep the document available even if a future source changes the markup.
      cached = offerMatches.length === 4
        ? withSticker.replace(offerPattern, '$2$1').replace('</head>', "<style id=\"offer-v23\">\n.sheet .offer{position:relative;border:1px solid var(--navy);background:#fff;box-shadow:inset 0 0 0 3px #fff,inset 0 0 0 4px var(--line);padding:5mm 6mm;width:65%;margin:3mm auto 4mm;text-align:center;break-inside:avoid;color:var(--navy)}\n.sheet .offer::before,.sheet .offer::after{content:none;display:none}\n.sheet .offer .sub:first-child{display:flex;align-items:center;justify-content:center;gap:4mm;font-size:15pt;line-height:1.35;letter-spacing:.06em;font-weight:600}\n.sheet .offer .sub:first-child::before,.sheet .offer .sub:first-child::after{content:\"\";width:15mm;height:1px;background:var(--line)}\n.sheet .offer .big{font-size:41pt;font-weight:700;line-height:1.08;letter-spacing:.035em;margin:1mm 0!important}\n.sheet .offer .sub:last-child{display:inline-block;font-size:15pt;line-height:1.35;border-top:1px solid var(--line);padding:1.4mm 8mm 0;font-weight:600;letter-spacing:.025em}\n</style></head>")
        : withSticker;
      // Omit unavailable large-facility work photos and their captions only.
      cached = cached.replaceAll("<div class=\"wide-photo\"><div class=\"placeholder large\" style=\";height:36mm!important\">実際の大型施設での施工写真を掲載</div><div class=\"figure-caption\">大型施設でのエアコン洗浄作業</div></div>", '');
      // Swap the first two photo rows; retain alternating sides and unchanged copy.
      const photoOrder = /(<section class="item"><figure><img alt="送風ファンの汚れ"[\s\S]*?<\/section>)(<section class="item reverse"><figure><img alt="ドレンパンの汚れ"[\s\S]*?<\/section>)/g;
      if ([...cached.matchAll(photoOrder)].length === 4) {
        cached = cached.replace(photoOrder, (_match, fan, drain) => drain.replace('<section class="item reverse">', '<section class="item">') + fan.replace('<section class="item">', '<section class="item reverse">'));
      }
      // Separate and emphasize the specified sentence in the three applicable DMs.
      cached = cached.replaceAll("しかし、エアコン内部は、日々の清掃だけでは手が届かない場所です。</p>", "</p><p><strong><span class=\"body-emphasis\">しかし、エアコンの内部は、日々の清掃だけでは手が届かない場所です。</span></strong></p>");
      // Update the drain-pan description only, in each industry DM.
      cached = cached.replaceAll("冷房や除湿運転で発生した結露水がたまるため、カビやニオイの温床になりやすい場所です。汚れでドレンホースが詰まると、排水できなくなり、水があふれ出して水漏れにつながるおそれがあります。", "エアコン運転で発生した結露水がたまるため、カビやニオイの温床になりやすい場所です。ゴミやヘドロでドレンホースが詰まると、排水できなくなり、水があふれ出して水漏れにつながるおそれがあります。");
      cached = cached.replaceAll("。カビへの曝露でせきや鼻づまり、喉の不快感が現れたり、喘息が悪化したりすることがあります。</p>", "。</p><p>カビへの曝露でせきや鼻づまり、喉の不快感が現れたり、喘息が悪化したりすることがあります。</p>");
      // Match only the three optional-service subheadings.
      const serviceHeadings = /<h3 class="minor">([①②③] (?:さまざまなウイルスに対応する除菌処理|専用洗剤によるカビ除去|防カビ・抗菌コーティング))<\/h3>/g;
      if ([...cached.matchAll(serviceHeadings)].length === 9) {
        cached = cached.replace(serviceHeadings, '<h3 class="minor service-underline">$1</h3>').replace('</head>', '<style>.sheet .minor.service-underline{padding-bottom:2mm;border-bottom:1px solid var(--line)}</style></head>');
      }
      // Apply the approved wording to the disinfectant description only.
      cached = cached.replaceAll("新型コロナウイルス、インフルエンザウイルス、ノロウイルスなどへの有効性が確認された除菌剤を採用しています。", "新型コロナウイルス、インフルエンザウイルス、ノロウイルスなどへの有効性が確認された、米国環境保護庁（EPA）登録の除菌剤を採用しています。").replaceAll("米国環境保護庁（EPA）に登録された除菌剤による処理を、ご希望に応じて追加できます。", "通常の洗浄に加え、菌やウイルスの除去・不活化を目的とした除菌処理を、ご希望に応じて追加できます。");
      // Replace only the hotel introduction, preserving the existing anecdote.
      cached = cached.replace("<p>今や、ホテルの客室がきれいに清掃されていることは、宿泊されるお客様にとって当たり前になっています。</p><p>しかし、どれだけ丁寧に清掃されていても、エアコンから嫌なニオイが漂ってきたらどうでしょうか。</p><p>目に見える場所はきれいなのに、空気を吸うことさえためらってしまう。</p><p>たったひとつのニオイで、せっかくきれいに清掃した客室が台無しになってしまうのです。</p><p>そして、その不快な体験は、宿泊客の満足度を下げ、口コミ評価にも影響する可能性があります。</p>", "<p>今や、ホテルの客室がきれいに清掃されていることは、宿泊されるお客様にとって当たり前になっています。</p><p>お客様に快適にお過ごしいただけるよう、日々の客室清掃にも細やかな気配りをされていることと思います。</p><p>しかし、どれだけ丁寧に清掃していても、日々の清掃だけでは手が届かない場所があります。</p><p>それが、エアコンの内部です。</p><p>見た目はきれいなエアコンでも、内部にはホコリや黒いカビ状の汚れがたまっていることがあります。</p>");
      // Hotel anecdote and separate heading for observed internal dirt.
      cached = cached.replace("せっかく丁寧に清掃された客室も、エアコンのニオイと汚れひとつで、お客様の信頼を損ない、客室変更にまで発展してしまったのです。", "目に見える場所はきれいなのに、空気を吸うことさえためらってしまう。たったひとつのニオイで、せっかく丁寧に清掃した客室が台無しになってしまったのです。</p><p>そして、その不快な体験は、お客様の信頼や満足度を損ない、口コミ評価にも影響する可能性があります。");
      const hotelSectionTitle = "ホテルのエアコン内部で目にした汚れとは？";
      const hotelDirtParagraph = "実際に私たちが洗浄してきたホテルでも、吹出口の奥には黒いカビ状の汚れがびっしりと付着し、水を受ける「ドレンパン」には大量のヘドロ状の汚れが蓄積している例を数多く目にしてきました。";
      cached = cached.replace(/<p(?:\s[^>]*)?>実際に私たちが洗浄してきたホテルでも、[^<]*<\/p>/, (paragraph) => {
        const sampleHeading = cached.match(/<h2([^>]*)>実際に、あるホテルのご担当者からこんなお話を伺いました。<\/h2>/);
        return '<h2' + (sampleHeading ? sampleHeading[1] : '') + '>' + hotelSectionTitle + '</h2>' + paragraph;
      });
      // Move the existing sticker directly after its introductory paragraph.
      const stickerPosition = /(できる「エアコン内部洗浄済シール」もご用意しています。<\/p>)([\s\S]*?)(<figure class="hotel-sticker"[^>]*>[\s\S]*?<\/figure>)/;
      cached = cached.replace(stickerPosition, '$1$3$2');
      // Move the hotel dirt introduction intact to the top of its photo page.
      const hotelDirtBlock = '<h2 class="section">' + hotelSectionTitle + '</h2><p>' + hotelDirtParagraph + '</p>';
      const hotelPhotoPageBoundary = '</div><footer class="footer"><span>01 / 07</span></footer></section><section class="sheet photo-explanation-sheet"><div class="content">';
      const hotelOverflow = hotelDirtBlock + hotelPhotoPageBoundary;
      if (cached.split(hotelOverflow).length === 2) {
        cached = cached.replace(hotelOverflow, hotelPhotoPageBoundary + hotelDirtBlock);
      }
      // Rebalance hotel pages 3 and 4 without changing text or typography.
      const hotelHealthBoundary = "</div><footer class=\"footer\"><span>03 / 07</span></footer></section><section class=\"sheet\"><div class=\"content\">";
      const hotelHealthParagraphs = "<p>米国疾病対策センター（CDC）によると、免疫機能が低下した方は、特定のカビによって感染症を起こす場合があります。</p><p>製品評価技術基盤機構（NITE）も、エアコン内部のカビが室内空気の汚染源となる可能性を指摘しています。</p>";
      const hotelHealthSplit = hotelHealthBoundary + hotelHealthParagraphs;
      if (cached.split(hotelHealthSplit).length === 2) {
        cached = cached.replace(hotelHealthSplit, hotelHealthParagraphs + hotelHealthBoundary);
      }
      // Change only hotel headings and paragraph opening after pagination.
      cached = cached.replace("実際に、あるホテルのご担当者からこんなお話を伺いました。", "あるホテルのご担当者からこんなお話を伺いました。").replace("ホテルのエアコン内部で目にした汚れとは？", "実際にホテルのエアコン内部で目にした汚れとは？").replace("実際に私たちが洗浄してきたホテルでも、", "私たちが洗浄してきたホテルでも、");
      // Focus on inspection rather than recommending washing in the corresponding paragraphs.
      cached = cached.replaceAll("そのため、内部を定期的に点検し、汚れに応じて洗浄することが大切です。", "そのため、定期的にエアコン内部を点検し、汚れの状態を把握しておくことが大切です。").replaceAll("だからこそ、日常清掃とは別にエアコン内部の状態を定期的に確認し、汚れの程度に応じて適切な洗浄を行うことが大切なのです。", "そのため、定期的にエアコン内部を点検し、汚れの状態を把握しておくことが大切です。").replaceAll("だからこそ、お客様からニオイを指摘されて初めて対応するのではなく、定期的に内部の状態を確認し、必要に応じて専門的な洗浄を行うことが大切なのです。", "だからこそ、お客様からニオイを指摘されて初めて対応するのではなく、定期的にエアコン内部を点検し、汚れの状態を把握しておくことが大切です。");
      // Shorten only the introduction to internal dirt photos, after existing pagination adjustments.
      cached = cached.replaceAll("実際に私たちが洗浄に携わった老人ホームでは、吹出口の奥に黒いカビ状の汚れが大量に付着しているだけでなく、エアコン内部の水を受ける「ドレンパン」にも、ヘドロ状の汚れが大量に蓄積していました。", "私たちが洗浄してきた施設でも、エアコン内部に想像以上の汚れが蓄積しているケースを数多く目にしてきました。").replaceAll("実際に私たちが洗浄に携わった病院では、吹出口の奥に黒いカビ状の汚れが大量に付着しているだけでなく、エアコン内部の水を受ける「ドレンパン」にも、ヘドロ状の汚れが大量に蓄積していました。", "私たちが洗浄してきた施設でも、エアコン内部に想像以上の汚れが蓄積しているケースを数多く目にしてきました。").replaceAll("私たちが洗浄してきたホテルでは、目に見える部分の黒いカビ状の汚れはもちろん、エアコン内部の水の受け皿である「ドレンパン」にも、ドロドロとしたヘドロ状の汚れが大量に蓄積していました。", "私たちが洗浄してきたホテルでも、エアコン内部に想像以上の汚れが蓄積しているケースを数多く目にしてきました。").replaceAll("実際に私たちが洗浄してきたホテルでも、吹出口の奥には黒いカビ状の汚れがびっしりと付着し、水を受ける「ドレンパン」には大量のヘドロ状の汚れが蓄積している例を数多く目にしてきました。", "私たちが洗浄してきたホテルでも、エアコン内部に想像以上の汚れが蓄積しているケースを数多く目にしてきました。").replaceAll("実際に私たちが洗浄してきた施設でも、吹出口の奥には黒いカビ状の汚れがびっしりと付着し、水を受ける「ドレンパン」には大量のヘドロ状の汚れが蓄積している例を数多く目にしてきました。", "私たちが洗浄してきた施設でも、エアコン内部に想像以上の汚れが蓄積しているケースを数多く目にしてきました。").replaceAll("私たちが洗浄してきたホテルでも、吹出口の奥には黒いカビ状の汚れがびっしりと付着し、水を受ける「ドレンパン」には大量のヘドロ状の汚れが蓄積している例を数多く目にしてきました。", "私たちが洗浄してきたホテルでも、エアコン内部に想像以上の汚れが蓄積しているケースを数多く目にしてきました。");
      // Keep the specified paragraphs with their preceding sections, without changing copy or photo dimensions.
      const previousPageMoves = [["02","<p>こうした汚れは、嫌なニオイやカビ・細菌が繁殖しやすい環境の原因になります。特にドレンパンの汚れは外観やフィルターからは見えず、分解しなければ確認できません。</p><p>そのため、定期的にエアコン内部を点検し、汚れの状態を把握しておくことが大切です。</p>",3],["04","<p>除菌・カビ除去・防カビコーティングを組み合わせ、洗浄後の衛生環境まで考えた対策をご提案します。</p>",2],["05","<p>現在の洗浄品質や衛生対策を維持しながら、費用を見直す機会としてもご活用いただけます。</p>",2]];
      for (const [page, paragraphs, expected] of previousPageMoves) {
        const boundary = '</div><footer class="footer"><span>' + page + ' / 07</span></footer></section><section class="sheet"><div class="content">';
        const source = boundary + paragraphs;
        if (cached.split(source).length - 1 === expected) {
          cached = cached.replaceAll(source, paragraphs + boundary);
        }
      }
      // Add space only above the paragraph immediately following the dirt photos.
      cached = cached.replaceAll('<p>こうした汚れは、嫌なニオイやカビ・細菌が繁殖しやすい環境の原因になります。', '<p style="padding-top:6mm">こうした汚れは、嫌なニオイやカビ・細菌が繁殖しやすい環境の原因になります。');
      // Keep the nursing-home conclusion together on page 6; leave other DMs intact.
      const nursingConclusion = '<p>私たちは、エアコン洗浄を通じて、入居者の皆様が気持ちよく暮らせる環境づくりをお手伝いしたいと考えています。</p>';
      const nursingBoundary = '</div><footer class="footer"><span>06 / 07</span></footer></section><section class="sheet"><div class="content">';
      const nursingNextParagraphs = '<p>そのための第一歩として、まずは写真付き無料点検レポートをご利用いただければと思います。</p><p>施設のエアコンの状態を一緒に確認し、必要な洗浄や今後の管理方法を考えてみませんか？</p>';
      const nursingSplit = nursingConclusion + nursingBoundary + nursingNextParagraphs;
      if (cached.split(nursingSplit).length === 2) {
        cached = cached.replace(nursingSplit, nursingConclusion + nursingNextParagraphs + nursingBoundary);
      }
      // Shorten the nursery-school introduction only.
      cached = cached.replaceAll("しかし、保育園は子どもたちが遊び、食事をし、お昼寝をするなど、一日の多くの時間を過ごす大切な生活の場です。", "しかし、保育園は子どもたちが毎日を過ごす大切な場所です。");
      // Apply the approved hygiene wording to the exact matching sentences only.
      const hygieneCopy = [
        [
          "しかし、老人ホームは入居者の皆様が毎日を過ごす大切な場所だからこそ、空気環境にも気を配りたいものです。",
          "しかし、老人ホームは入居者の皆様が毎日を過ごす大切な場所です。"
        ],
        [
          "目に見える場所を清潔に保つだけでなく、日々の生活に欠かせないエアコンだからこそ、普段は見えない内部の衛生状態にも目を向ける必要があるのではないでしょうか。",
          "目に見える場所だけでなく、日々の生活に欠かせないエアコン内部の衛生の状態にも気を配る必要があるのではないでしょうか。"
        ],
        [
          "目に見える場所だけでなく、日々の生活に欠かせないエアコン内部の衛生状態にも気を配る必要があるのではないでしょうか。",
          "目に見える場所だけでなく、日々の生活に欠かせないエアコン内部の衛生の状態にも気を配る必要があるのではないでしょうか。"
        ],
        [
          "しかし、病院は患者様が診察や治療を受ける大切な場所だからこそ、空気環境にも気を配りたいものです。",
          "しかし、病院は患者様が診察や治療を受ける大切な場所です。"
        ],
        [
          "目に見える場所を清潔に保つだけでなく、院内で使用するエアコンだからこそ、普段は見えない内部の衛生状態にも目を向ける必要があるのではないでしょうか。",
          "目に見える場所だけでなく、院内で使用するエアコン内部の衛生の状態にも気を配る必要があるのではないでしょうか。"
        ],
        [
          "目に見える場所を清潔に保つだけでなく、子どもたちが毎日過ごす空間で使用するエアコンだからこそ、普段は見えない内部の衛生状態にも目を向ける必要があるのではないでしょうか。",
          "目に見える場所だけでなく、日々使用するエアコン内部の衛生の状態にも気を配る必要があるのではないでしょうか。"
        ]
      ];
      for (const [oldCopy, newCopy] of hygieneCopy) {
        cached = cached.replaceAll(oldCopy, newCopy);
      }
      // Begin the annual planning sentence in a separate paragraph wherever it follows another sentence.
      cached = cached.replaceAll("。また、多数のエアコンを一度に洗浄することが難しい場合には、年間計画を立てて時期を分けるなど、洗浄対象や作業の進捗を管理しながら、計画的に施工を進めます。", "。</p><p>また、多数のエアコンを一度に洗浄することが難しい場合には、年間計画を立てて時期を分けるなど、洗浄対象や作業の進捗を管理しながら、計画的に施工を進めます。");
      // Apply the approved coating copy after pagination, preserving existing paragraph placement.
      const coatingCopy = [
        [
          "洗浄後も、使用に伴いカビや細菌が再び繁殖することがあります。",
          "洗浄後も、エアコンを使用する中でカビや細菌が再び繁殖することは避けられません。"
        ],
        [
          "ご希望に応じて、アルミフィンやドレンパンに防カビ・抗菌コーティングを施工できます。",
          "そこで、ご希望に応じてアルミフィンやドレンパンに防カビ・抗菌コーティングを施工することも可能です。"
        ],
        [
          "再繁殖を抑えて清潔さを長く保ち、カビ由来の嫌なニオイを抑える効果も期待できます。",
          "カビや細菌の再繁殖を抑えることで、清潔な状態を長く維持し、カビ由来の嫌なニオイの抑制も期待できます。"
        ],
        [
          "除菌・カビ除去・防カビコーティングを組み合わせ、洗浄後の衛生環境まで考えた対策をご提案します。",
          "除菌・カビ除去・防カビコーティングを組み合わせ、洗浄後の衛生環境まで考えた対策をご提案いたします。"
        ]
      ];
      for (const [oldCopy, newCopy] of coatingCopy) {
        cached = cached.replaceAll(oldCopy, newCopy);
      }
      // Apply the approved experience and operational considerations to matching industry DMs.
      const experienceCopy = [
        [
          "<p>空間衛生社は、総合病院やショッピングモール、ホテル、学校、工場などの大型施設で、壁掛け型から天井埋込型・天井吊り型まで洗浄してきました。</p>",
          "<p>空間衛生社では、これまで総合病院やショッピングモール、ホテル、学校、工場などの大型施設での施工経験を通じて、さまざまな機種への対応力や、多数台の洗浄に必要な施工管理のノウハウを培ってきました。</p><p>こうした施工経験を生かし、施設ごとの運営状況に合わせた施工にも力を入れています。</p>"
        ],
        [
          "入居者の皆様の生活や介護業務への影響をできるだけ抑えるため、食事・入浴・レクリエーションの予定に配慮しながら、休日や業務時間外の施工にも対応しています。",
          "入居者の皆様の生活や介護業務に配慮し、休日や業務時間外の施工にも対応しています。"
        ],
        [
          "患者様の療養や診療業務への影響をできるだけ抑えるため、診療・検査・面会の予定に配慮しながら、休日や業務時間外の施工にも対応しています。",
          "患者様の療養や診療業務に配慮し、休日や業務時間外の施工にも対応しています。"
        ],
        [
          "子どもたちの生活や日々の保育活動への影響をできるだけ抑えるため、食事・お昼寝・園行事などの予定に配慮しながら、休日や保育時間外の施工にも対応しています。",
          "子どもたちの生活や保育活動に配慮し、休日や保育時間外の施工にも対応しています。"
        ]
      ];
      for (const [oldCopy, newCopy] of experienceCopy) {
        cached = cached.replaceAll(oldCopy, newCopy);
      }
      // Apply the approved mold removal description to matching industry DMs.
      cached = cached.replaceAll("専用洗剤を使い、部品への影響に配慮しながら丁寧に除去します。", "こうした汚れに対しては、専用洗剤を使用し、汚れの程度や部品の材質に応じた処理を行うことで、通常洗浄では取り切れない汚れの除去を目指します。");
      // Apply the approved drain-pan wording after existing pagination adjustments.
      cached = cached.replaceAll("特にドレンパンの汚れは外観やフィルターからは見えず、分解しなければ確認できません。", "特にドレンパンの汚れは、外からでは確認しにくく、内部の状態を詳しく確認するには分解が必要です。");
      // Apply the approved periodic inspection wording after pagination across matching DMs.
      cached = cached.replaceAll("そのため、定期的にエアコン内部を点検し、汚れの状態を把握しておくことが大切です。", "そのため、定期的にエアコンを点検し、汚れの状態を把握しておくことが大切です。").replaceAll("だからこそ、お客様からニオイを指摘されて初めて対応するのではなく、定期的にエアコン内部を点検し、汚れの状態を把握しておくことが大切なのです。", "そのため、定期的にエアコンを点検し、汚れの状態を把握しておくことが大切です。");
      // Consolidate the approved hygiene conclusion into one paragraph for each industry.
      const conciseHygiene = [
        [
          [
            "しかし、老人ホームは入居者の皆様が毎日を過ごす大切な場所です。",
            "目に見える場所だけでなく、日々の生活に欠かせないエアコン内部の衛生の状態にも気を配る必要があるのではないでしょうか。"
          ],
          "しかし、老人ホームは入居者の皆様が毎日を過ごす大切な場所だからこそ、エアコン内部の衛生状態にも気を配る必要があるのではないでしょうか。"
        ],
        [
          [
            "しかし、病院は患者様が診察や治療を受ける大切な場所です。",
            "目に見える場所だけでなく、院内で使用するエアコン内部の衛生の状態にも気を配る必要があるのではないでしょうか。"
          ],
          "しかし、病院は患者様が診察や治療を受ける大切な場所だからこそ、エアコン内部の衛生状態にも気を配る必要があるのではないでしょうか。"
        ],
        [
          [
            "しかし、保育園は子どもたちが毎日を過ごす大切な場所です。",
            "目に見える場所だけでなく、日々使用するエアコン内部の衛生の状態にも気を配る必要があるのではないでしょうか。"
          ],
          "しかし、保育園は子どもたちが毎日を過ごす大切な場所だからこそ、エアコン内部の衛生状態にも気を配る必要があるのではないでしょうか。"
        ],
        [
          [
            "しかし、ホテルの客室は、お客様がくつろぎ、心身を休める大切な場所です。",
            "客室やロビーなど、お客様が過ごす空間では、空気環境への配慮も欠かせません。",
            "目に見える場所だけでなく、普段は見えないエアコン内部の衛生管理にも目を向けることが大切ではないでしょうか。"
          ],
          "しかし、ホテルの客室はお客様がくつろぎ、心身を休める大切な場所だからこそ、エアコン内部の衛生状態にも気を配る必要があるのではないでしょうか。"
        ]
      ];
      for (const [paragraphs, newCopy] of conciseHygiene) {
        const pattern = paragraphs.join('</p>\\s*<p(?:\\s[^>]*)?>\\s*');
        cached = cached.replace(new RegExp(pattern, 'g'), newCopy);
      }
      // Use available page-three space for the experience introduction, without changing copy.
      const experiencePageSplit = /(<p>メーカー・機種・年式によって分解方法や、不具合時の対応が異なります。多くの台数を短期間で洗浄するには、人員確保と工程管理も欠かせません。<\/p>)(\s*<\/div><footer class="footer"><span>03 \/ 07<\/span><\/footer><\/section>\s*<section class="sheet"><div class="content">\s*)(<p>空間衛生社では、これまで総合病院やショッピングモール、ホテル、学校、工場などの大型施設での施工経験を通じて、さまざまな機種への対応力や、多数台の洗浄に必要な施工管理のノウハウを培ってきました。<\/p>\s*<p>こうした施工経験を生かし、施設ごとの運営状況に合わせた施工にも力を入れています。<\/p>)/g;
      cached = cached.replace(experiencePageSplit, '$1$3$2');
      // Keep nursery scheduling paragraphs together with the experience section on page three.
      const nurserySchedulingSplit = /(<p>こうした施工経験を生かし、施設ごとの運営状況に合わせた施工にも力を入れています。<\/p>)(\s*<\/div><footer class="footer"><span>03 \/ 07<\/span><\/footer><\/section>\s*<section class="sheet"><div class="content">\s*)(<p>子どもたちの生活や保育活動に配慮し、休日や保育時間外の施工にも対応しています。<\/p>\s*<p>また、多数のエアコンを一度に洗浄することが難しい場合には、年間計画を立てて時期を分けるなど、洗浄対象や作業の進捗を管理しながら、計画的に施工を進めます。<\/p>)/g;
      cached = cached.replace(nurserySchedulingSplit, '$1$3$2');
      // Separate the overall service summary from the third service across matching DMs.
      cached = cached.replaceAll('<p>除菌・カビ除去・防カビコーティングを組み合わせ、洗浄後の衛生環境まで考えた対策をご提案いたします。</p>', '<p style="border-top:1px solid #a6b0b7;margin-top:4mm;padding-top:4mm;">除菌・カビ除去・防カビコーティングを組み合わせ、洗浄後の衛生環境まで考えた対策をご提案いたします。</p>');
      // Keep the nursery closing question on page six, without changing text or spacing.
      const nurseryClosingSplit = /(<p>そのための第一歩として、まずは写真付き無料点検レポートをご利用いただければと思います。<\/p>)(\s*<\/div><footer class="footer"><span>06 \/ 07<\/span><\/footer><\/section>\s*<section class="sheet"><div class="content">\s*)(<p>園内のエアコンの状態を一緒に確認し、必要な洗浄や今後の管理方法を考えてみませんか？<\/p>)/g;
      cached = cached.replace(nurseryClosingSplit, '$1$3$2');
      // Bold only the trial-wash price table's two column headings.
      cached = cached.replace(/(<th\b[^>]*>)(エアコンの種類|1台の洗浄料金)(<\/th>)/g, '$1<strong style="font-weight:700!important">$2</strong>$3');
      // Apply the approved concise scheduling wording after pagination adjustments.
      const conciseScheduling = [
        [
          "こうした施工経験を生かし、施設ごとの運営状況に合わせた施工にも力を入れています。",
          "こうした経験を生かし、施設ごとの運営状況に合わせた柔軟な対応にも力を入れています。"
        ],
        [
          "子どもたちの生活や保育活動に配慮し、休日や保育時間外の施工にも対応しています。",
          "子どもたちの生活や保育活動に配慮し、休日や保育時間外の洗浄も可能です。"
        ],
        [
          "入居者の皆様の生活や介護業務に配慮し、休日や業務時間外の施工にも対応しています。",
          "入居者の皆様の生活や介護業務に配慮し、休日や業務時間外の洗浄も可能です。"
        ],
        [
          "患者様の療養や診療業務に配慮し、休日や業務時間外の施工にも対応しています。",
          "患者様の療養や診療業務に配慮し、休日や業務時間外の洗浄も可能です。"
        ],
        [
          "また、多数のエアコンを一度に洗浄することが難しい場合には、年間計画を立てて時期を分けるなど、洗浄対象や作業の進捗を管理しながら、計画的に施工を進めます。",
          "多数のエアコンを一度に洗浄することが難しい場合には、時期を分けた段階的な施工にも対応しております."
        ]
      ];
      for (const [oldCopy, newCopy] of conciseScheduling) {
        cached = cached.replaceAll(oldCopy, newCopy);
      }
      // Replace only the three approved closing sections, preserving any existing page boundary.
      const closingSections = [
        [
          "入居者の皆様と、ご家族の安心につながる施設づくりを一緒に考えませんか？",
          "施設のエアコンの状態を一緒に確認し、必要な洗浄や今後の管理方法を考えてみませんか？",
          "一度、施設内のエアコン内部の状態を確認してみませんか？",
          [
            "普段は見ることのできないエアコンの内部。",
            "実際にどのような状態なのか、写真付きの無料点検レポートで確かめてみませんか？",
            "点検を受けたからといって、洗浄をご依頼いただく必要はありません。",
            "私たちが大切にしているのは、ただエアコンをきれいにすることだけではなく、その先にある快適な生活環境づくりです。",
            "施設の維持管理の負担を減らし、入居者の皆様にも気持ちよく毎日を過ごしていただくこと。",
            "施設にも、そこで暮らす皆様にも喜んでいただける。そんなエアコン洗浄の計画を、施設の皆様と一緒に考えていきたいと思っています。"
          ]
        ],
        [
          "患者様と職員の皆様の安心につながる院内環境づくりを一緒に考えませんか？",
          "院内のエアコンの状態を一緒に確認し、必要な洗浄や今後の管理方法を考えてみませんか？",
          "一度、院内のエアコン内部の状態を確認してみませんか？",
          [
            "普段は見ることのできないエアコンの内部。",
            "実際にどのような状態なのか、写真付きの無料点検レポートで確かめてみませんか？",
            "点検を受けたからといって、洗浄をご依頼いただく必要はありません。",
            "私たちが大切にしているのは、ただエアコンをきれいにすることだけではなく、その先にある快適な院内環境づくりです。",
            "病院の維持管理の負担を減らし、患者様や職員の皆様にも気持ちよく過ごしていただくこと。",
            "病院にも、そこで過ごす皆様にも喜んでいただける。そんなエアコン洗浄の計画を、病院の皆様と一緒に考えていきたいと思っています。"
          ]
        ],
        [
          "子どもたちと保護者の安心につながる保育環境づくりを一緒に考えませんか？",
          "園内のエアコンの状態を一緒に確認し、必要な洗浄や今後の管理方法を考えてみませんか？",
          "一度、園内のエアコン内部の状態を確認してみませんか？",
          [
            "普段は見ることのできないエアコンの内部。",
            "実際にどのような状態なのか、写真付きの無料点検レポートで確かめてみませんか？",
            "点検を受けたからといって、洗浄をご依頼いただく必要はありません。",
            "私たちが大切にしているのは、ただエアコンをきれいにすることだけではなく、その先にある快適な保育環境づくりです。",
            "園の維持管理の負担を減らし、子どもたちにも気持ちよく毎日を過ごしてもらうこと。",
            "保育園にも、そこで過ごす子どもたちにも喜んでもらえる。そんなエアコン洗浄の計画を、園の皆様と一緒に考えていきたいと思っています。"
          ]
        ]
      ];
      for (const [oldHeading, oldLast, heading, paragraphs] of closingSections) {
        const pattern = new RegExp('(<h2\\b[^>]*>)'+oldHeading+'(</h2>)([\\s\\S]*?)(<p\\b[^>]*>'+oldLast+'</p>)','g');
        cached = cached.replace(pattern, (whole, openHeading, closeHeading, body, last) => {
          const originalBody = body + last;
          const boundaryPattern = /<\/div>\s*<footer\b[^>]*>[\s\S]*?<\/footer>\s*<\/section>\s*<section\b[^>]*>\s*<div class="content">/g;
          const boundaries = [...originalBody.matchAll(boundaryPattern)];
          if (boundaries.length > 1 || /<h[1-6]\b/.test(originalBody)) return whole;
          const rendered = paragraphs.map(p => '<p>'+p+'</p>');
          if (boundaries.length === 1) {
            const b = boundaries[0];
            const trailingCount = (originalBody.slice(b.index+b[0].length).match(/<p\b/g)||[]).length;
            const split = Math.max(1, Math.min(rendered.length-1, rendered.length-trailingCount));
            rendered.splice(split, 0, b[0]);
          }
          return openHeading + heading + closeHeading + rendered.join('');
        });
      }
      // Use the same low-pressure inspection heading in all four industry DMs.
      cached = cached.replace(/(<h2\b[^>]*>)\s*一度、(?:ホテル内|施設内|院内|園内)のエアコン内部の状態を確認してみませんか？\s*(<\/h2>)/g, '$1エアコン洗浄を検討する前に、まずは内部の状態を確認してみませんか？$2');
      // Keep the hospital closing section together on page six.
      const hospitalClosingSplit = /(<p>私たちが大切にしているのは、ただエアコンをきれいにすることだけではなく、その先にある快適な院内環境づくりです。<\/p>)(\s*<\/div><footer class="footer"><span>06 \/ 07<\/span><\/footer><\/section>\s*<section class="sheet"><div class="content">\s*)(<p>病院の維持管理の負担を減らし、患者様や職員の皆様にも気持ちよく過ごしていただくこと。<\/p>\s*<p>病院にも、そこで過ごす皆様にも喜んでいただける。そんなエアコン洗浄の計画を、病院の皆様と一緒に考えていきたいと思っています。<\/p>)/g;
      cached = cached.replace(hospitalClosingSplit, '$1$3$2');
      // Move the hotel's two photo-section conclusion sentences onto page two as one paragraph.
      const hotelPhotoConclusionSplit = /(<\/div>\s*<footer class="footer"><span>02 \/ 07<\/span><\/footer>\s*<\/section>\s*<section class="sheet"><div class="content">\s*)<p(?:\s[^>]*)?>こうした汚れは、不快なニオイの原因にもなります。<\/p>\s*<p(?:\s[^>]*)?>一見きれいに見えるエアコンでも、内部には想像以上の汚れが潜んでいることがあるのです。<\/p>/g;
      cached = cached.replace(hotelPhotoConclusionSplit, '<p style="padding-top:6mm">こうした汚れは、不快なニオイの原因にもなります。一見きれいに見えるエアコンでも、内部には想像以上の汚れが潜んでいることがあるのです。</p>$1');
      // Keep the hotel's health-context conclusion on page three.
      const hotelHygieneSplit = /(<\/div>\s*<footer class="footer"><span>03 \/ 07<\/span><\/footer>\s*<\/section>\s*<section class="sheet"><div class="content">\s*)(<p(?:\s[^>]*)?>もちろん、エアコン内部にカビがあっても、必ず健康被害が起こるわけではありません。<\/p>\s*<p(?:\s[^>]*)?>しかし、ホテルの客室はお客様がくつろぎ、心身を休める大切な場所だからこそ、エアコン内部の衛生状態にも気を配る必要があるのではないでしょうか。<\/p>)/g;
      cached = cached.replace(hotelHygieneSplit, '$2$1');
      // Add the approved-style experience section only to the hotel DM, preserving all existing pages.
      const hotelExperienceBlock = "<h2 class=\"section\">ホテルのエアコン洗浄で、大切なのは洗う技術だけではありません。</h2><p>複数のエアコンを一度に洗浄するには、一般的な洗浄とは異なる技術と施工体制が必要です。</p><p>メーカー・機種・年式によって分解方法や、不具合時の対応が異なります。多くの台数を短期間で洗浄するには、人員確保と工程管理も欠かせません。</p><p>空間衛生社では、これまで総合病院やショッピングモール、ホテル、学校、工場などの大型施設での施工経験を通じて、さまざまな機種への対応力や、多数台の洗浄に必要な施工管理のノウハウを培ってきました。</p><p>こうした経験を生かし、施設ごとの運営状況に合わせた柔軟な対応にも力を入れています。</p><p>客室の稼働状況や宿泊されるお客様に配慮し、チェックアウトからチェックインまでの時間帯での洗浄も可能です。</p><p>多数のエアコンを一度に洗浄することが難しい場合には、時期を分けた段階的な施工にも対応しております。</p>";
      cached = cached.replace(/<main\b[^>]*\bid="dm-hotel"[^>]*>[\s\S]*?<\/main>/, hotel => {
        if (hotel.includes('ホテルのエアコン洗浄で、大切なのは洗う技術だけではありません。')) return hotel;
        const pageBoundary = /(<footer class="footer"><span>03 \/ 07<\/span><\/footer>\s*<\/section>\s*)(<section class="sheet"><div class="content">)/;
        const pageNumbers = [...hotel.matchAll(/(<footer class="footer"><span>)(0[1-7]) \/ 07(<\/span><\/footer>)/g)];
        if (pageNumbers.length !== 7 || !pageBoundary.test(hotel)) return hotel;
        const inserted = hotel.replace(pageBoundary, '$1<section class="sheet"><div class="content">'+hotelExperienceBlock+'</div><footer class="footer"><span>NEW / 08</span></footer></section>$2');
        return inserted.replace(/(<footer class="footer"><span>)(0[1-7]) \/ 07(<\/span><\/footer>)/g, (_, start, n, end) => start+String(Number(n)+(Number(n)>=4?1:0)).padStart(2,'0')+' / 08'+end).replace('NEW / 08','04 / 08');
      });
      // Apply approved experience copy after all page moves and hotel insertion.
      cached = cached.replaceAll("空間衛生社では、これまで総合病院やショッピングモール、ホテル、学校、工場などの大型施設での施工経験を通じて、さまざまな機種への対応力や、多数台の洗浄に必要な施工管理のノウハウを培ってきました。", "空間衛生社では、これまで総合病院やショッピングモール、ホテル、学校、工場など、さまざまな大型施設でエアコン洗浄の実績を積み重ねてきました。");
      // Move the complete hotel sticker section directly after the experience section.
      cached = cached.replace(/<main\b[^>]*\bid="dm-hotel"[^>]*>[\s\S]*?<\/main>/, hotel => {
        const stickerPageSplit = /(<p>多数のエアコンを一度に洗浄することが難しい場合には、時期を分けた段階的な施工にも対応しております。<\/p>)(\s*<\/div>\s*<footer class="footer"><span>04 \/ 08<\/span><\/footer>\s*<\/section>\s*<section class="sheet"><div class="content">\s*)(<h2\b[^>]*>エアコン内部の洗浄履歴を、お客様にも見える形に。<\/h2>[\s\S]*?<p\b[^>]*>客室の雰囲気を損なわない、シンプルで落ち着いたデザインを使用しています。<\/p>)/;
        return hotel.replace(stickerPageSplit, (whole, previous, boundary, sticker) => /<footer\b/.test(sticker) ? whole : previous + sticker + boundary);
      });
      // Apply approved inspection-introduction wording across all matching industry DMs.
      cached = cached.replaceAll("エアコン内部の汚れは外から確認しにくいため、汚れが蓄積していても気づかれず、長期間洗浄されないままになっているケースもあります。", "エアコン内部の汚れは外から確認しにくいため、汚れの蓄積に気づかないまま、長期間使用されているケースも少なくありません。");
      // Remove only the empty hotel page left by the sticker-section move, then renumber.
      cached = cached.replace(/<main\b[^>]*\bid="dm-hotel"[^>]*>[\s\S]*?<\/main>/, hotel => {
        const emptyFifthPage = /<section class="sheet">\s*<div class="content">(?:\s|<!--[\s\S]*?-->|<p>\s*<\/p>)*<\/div>\s*<footer class="footer"><span>05 \/ 08<\/span><\/footer>\s*<\/section>/;
        const numbers = [...hotel.matchAll(/<footer class="footer"><span>(0[1-8]) \/ 08<\/span><\/footer>/g)];
        if (numbers.map(n => n[1]).join(',') !== '01,02,03,04,05,06,07,08' || !emptyFifthPage.test(hotel)) return hotel;
        return hotel.replace(emptyFifthPage, '').replace(/(<footer class="footer"><span>)(0[1-8]) \/ 08(<\/span><\/footer>)/g, (_, start, n, end) => start+String(Number(n)-(Number(n)>5?1:0)).padStart(2,'0')+' / 07'+end);
      });
      // Apply approved report-description wording while preserving industry-specific benefits.
      const reportDescriptionCopy = [
        [
          "写真と汚れの評価を一覧で確認できるため、優先的に洗浄すべきエアコンと、今回は見送るエアコンを判断できます。",
          "写真と汚れの評価を一覧で確認できるため、優先的に洗浄すべきエアコンと、今回は見送るエアコンの判断が可能です。"
        ],
        [
          "実際の汚れに応じて洗浄計画を立てることで、無駄な費用を抑えながら、客室の快適さを維持できます。",
          "実際の汚れに応じた洗浄計画を立てることで、無駄な費用を抑えながら、客室の快適さを維持できます。"
        ],
        [
          "実際の汚れに応じて洗浄計画を立てることで、無駄な費用を抑えながら、施設内の快適な環境を維持できます。",
          "実際の汚れに応じた洗浄計画を立てることで、無駄な費用を抑えながら、施設内の快適な環境を維持できます。"
        ],
        [
          "実際の汚れに応じて洗浄計画を立てることで、無駄な費用を抑えながら、院内の快適さを維持できます。",
          "実際の汚れに応じた洗浄計画を立てることで、無駄な費用を抑えながら、院内の快適さを維持できます。"
        ],
        [
          "実際の汚れに応じて洗浄計画を立てることで、無駄な費用を抑えながら、園内の快適さを維持できます。",
          "実際の汚れに応じた洗浄計画を立てることで、無駄な費用を抑えながら、園内の快適さを維持できます。"
        ]
      ];
      for (const [oldCopy, newCopy] of reportDescriptionCopy) {
        cached = cached.replaceAll(oldCopy, newCopy);
      }
      // Center the print instructions and break after the first sentence only.
      cached = cached.replace(/(<small\b[^>]*\bclass="help"[^>]*>)A4縦・倍率100%・ブラウザのヘッダーとフッターをオフ。\s*印刷対象は選択中の業種のみです。(<\/small>)/g, '$1A4縦・倍率100%・ブラウザのヘッダーとフッターをオフ。<br>印刷対象は選択中の業種のみです。$2').replace('</head>', '<style>.help{display:block;text-align:center!important;width:100%;flex-basis:100%;}</style></head>');
      // Unify the trial-wash plan wording across all four DMs.
      cached = cached.replaceAll("「お試し1台洗浄」をご用意しています。", "「お試し1台洗浄の特別プラン」をご用意しています。");
      // Avoid extra blank printed sheets; allow iOS Safari printer margins without changing screen or desktop sizing.
      cached = cached.replace('</head>', "<style id=\"dm-print-pagination-fix\">\n@page{size:A4 portrait;margin:0}\n@media print{\n  html,body,.workspace,.dm-document{margin:0!important;padding:0!important;max-width:none!important;overflow:visible!important}\n  html,body{-webkit-text-size-adjust:100%}\n  .sheet{break-after:auto!important;page-break-after:auto!important;break-inside:avoid;page-break-inside:avoid}\n  .sheet+.sheet{break-before:page!important;page-break-before:always!important}\n}\n@supports (-webkit-touch-callout: none){\n  @media print{\n    .sheet{zoom:.88!important;margin:0 auto!important}\n  }\n}\n</style>" + '</head>');
      // Place the supplied common facility LINE QR beside the existing application text.
      const lineContactPattern = /(<h2\b[^>]*>無料点検・お見積もりのお申し込み方法<\/h2>)(\s*(?:<p\b[^>]*>[^<]*<\/p>\s*)*?<p\b[^>]*>[^<]*お気軽にご連絡ください。<\/p>)/g;
      if ([...cached.matchAll(lineContactPattern)].length === 4) {
        cached = cached.replace(lineContactPattern, (_, heading, copy) => heading + '<div class="dm-line-contact"><div class="dm-line-copy">' + copy + '</div>' + "<div class=\"dm-line-qr\"><strong>LINEでお申し込み</strong><img alt=\"施設共通LINE QRコード\" src=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAASwAAAEsCAIAAAD2HxkiAAAACXBIWXMAAA7EAAAOxAGVKw4bAAAGF0lEQVR4nO3dQW4cIRRAwUyU+1/ZWSfqBRLiP9quWttuz9hPSDDA5+vr6xfQ+V3/AvDTiRBiIoSYCCEmQoiJEGIihJgIISZCiIkQYiKEmAghJkKIiRBiIoSYCCEmQoiJEGIihJgIISZCiIkQYiKEmAghJkKIiRBiIoSYCCEmQoiJEGIihJgIISZCiP2Zeczn85l50LrHK4pP/J4nHrR+v/L6g9Z/z82nj73zm8YusTYSQkyEEBMhxEQIMRFCTIQQG1qieDQ2Bbw5Tb/5oHby/cR6wOa6xboL/0NOMBJCTIQQEyHERAgxEUJMhBArlygejW0vWLc5I7+5SHBi1WTzK8dWDh5d+B+yyUgIMRFCTIQQEyHERAgxEULsuiWKC42d1LS+CePEoUyPNveFXLgecCEjIcRECDERQkyEEBMhxEQIMUsUx524DWLs6evGVk2+HyMhxEQIMRFCTIQQEyHERAix65YoLpy/PrGPYXPDxKbv98u/mpEQYiKEmAghJkKIiRBiIoRYuUTR3lH8aGw1YnPDxImfuenELooL/0NOMBJCTIQQEyHERAgxEUJMhBAbWqJ49SffLzytaPOy7s2vPOHV/yGbjIQQEyHERAgxEUJMhBATIcSGlijG7mPY/Cz/2EaEzQ0T6za3LJy4oGLs6evapxsJISZCiIkQYiKEmAghJkKIfW779PqJ9YB22WPdW45FOvF+rjtxyFVbgZEQYiKEmAghJkKIiRBiIoTY0BJFO1k8tuyx/vSxZY91Y2s2r36ZJxgJISZCiIkQYiKEmAghJkKIlUsUY6cqveUj9m85DuvVt1jftm3ol5EQciKEmAghJkKIiRBiIoTYdQc9PbpwG8SFP3NTe4BSe07UiQetMxJCTIQQEyHERAgxEUJMhBB7x3XZ61954XFDP/lco/a1P7pwTc5ICDERQkyEEBMhxEQIMRFC7Lq7KN6ivTPjwnu52/0WFy48rDMSQkyEEBMhxEQIMRFCTIQQG9pFse77TVVvLs+MbRYZez/H/sQXvvZHRkKIiRBiIoSYCCEmQoiJEGLX3UVxYlb60Ymp6gs3Dbx6Z8amt1yTbiSEmAghJkKIiRBiIoSYCCFW7qLYnJV+y0fsN2e6T3z74ys68TIv3JlxISMhxEQIMRFCTIQQEyHERAix667LHnvQ2KaBsYOe1r993dgfbmyF48TfaJOREGIihJgIISZCiIkQYiKEWHnQ04m5+xNPb3dmXHgw0dgf7sSxXesc9AQ/hQghJkKIiRBiIoSYCCF23S6KE3PNJz6Mf+H2gnUnlj3GJvQv/JU2GQkhJkKIiRBiIoSYCCEmQoiVd1G02wvGbphoDxFat/kmjy17tH/3E4yEEBMhxEQIMRFCTIQQEyHEyiWKdZvrFmPz7CfWV9o1m00nzsg6sZzQrlsYCSEmQoiJEGIihJgIISZCiF23RDF2H8OFN3iPae+3eMtGmTFGQoiJEGIihJgIISZCiIkQYkPXZb/6bup2z8HYRRpj7/yYt6xbGAkhJkKIiRBiIoSYCCEmQogN7aI4MQV84bXJm7P8Y9sL1rWnPz26cFfKJiMhxEQIMRFCTIQQEyHERAix63ZRjLlwovwtN0xsane6OOgJ+J8IISZCiIkQYiKEmAghVt5FMTZZ/OpDmU58+9jc/at3e4wxEkJMhBATIcRECDERQkyEELvuuuzNueaxSxouvCJiXXup+NhyQntG1jojIcRECDERQkyEEBMhxEQIseuWKC60Pqk9NqE/diTU2GKGXRRARoQQEyHERAgxEUJMhBCzRPGPCy8/WL9Y+9GJCyouXI14yz0cj4yEEBMhxEQIMRFCTIQQEyHErluiaG8zbi9tHjuDaOxNHnuZb1mNeGQkhJgIISZCiIkQYiKEmAghVi5RvGVaeWxvxKYL73g4sRrRLmKdYCSEmAghJkKIiRBiIoSYCCH2+X4TvvAuRkKIiRBiIoSYCCEmQoiJEGIihJgIISZCiIkQYiKEmAghJkKIiRBiIoSYCCEmQoiJEGIihJgIISZCiIkQYn8BKuLnaYI6aqUAAAAASUVORK5CYII=\"><small>スマートフォンで読み取り</small></div>" + '</div>').replace('</head>', "<style>.sheet .dm-line-contact{display:grid;grid-template-columns:minmax(0,1fr) 35mm;gap:4mm;align-items:center;break-inside:avoid;margin:0 0 2.2mm}.sheet .dm-line-qr{text-align:center;border:1px solid var(--line);padding:1mm 0 1.2mm;background:#fff;color:var(--navy);font-size:10pt;line-height:1.25}.sheet .dm-line-qr img{display:block;width:30mm;height:30mm;margin:0 auto;image-rendering:pixelated}.sheet .dm-line-qr small{display:block;font-size:8pt;white-space:nowrap;color:var(--ink)}.sheet .dm-line-copy p:last-child{margin-bottom:0}</style>" + '</head>');
      }
      // Add the approved letter closing and company contacts only to each industry's final sheet.
      const dmClosing = "<div class=\"dm-letter-closing\"><p>最後までお読みいただき、誠にありがとうございます。<br>今回のお手紙が、素敵なご縁につながれば幸いです。<br>直接お会いできる機会を楽しみにしております。</p><p class=\"dm-representative\">代表　久保田泰寛</p></div>";
      const dmCompany = "<div class=\"dm-company-footer\"><div class=\"dm-company-brand\">空間衛生社</div><div class=\"dm-company-address\">〒036-8075 青森県弘前市撫牛子3-6-7</div><div class=\"dm-company-contacts\"><span>TEL：0172-75-2751</span><span>FAX：0172-75-2751</span></div><div class=\"dm-company-contacts\"><span>MAIL：info@kukaneiseisha.com</span><span>Web：kukaneiseisha.com</span></div></div>";
      cached = cached.replace(/<main\b[^>]*\bid="dm-(?:hotel|elder|hospital|hoikuen)"[^>]*>[\s\S]*?<\/main>/g, documentHtml => {
        const finalFooter = /<\/div>(\s*)<footer class="footer">\s*<span>(\d{2}) \/ \2<\/span>\s*<\/footer>/;
        const footer = finalFooter.exec(documentHtml);
        if (!footer || documentHtml.includes('dm-letter-closing')) return documentHtml;
        const start = documentHtml.lastIndexOf('<section class="sheet', footer.index);
        if (start < 0) return documentHtml;
        const isHotel = /\bid="dm-hotel"/.test(documentHtml);
        const last = documentHtml.slice(start).replace(/<section class="sheet([^"]*)"/, '<section class="sheet$1 dm-last-page' + (isHotel ? '' : ' dm-compact-closing') + '"').replace(finalFooter, (_, space, number) => dmClosing + '</div>' + space + '<footer class="footer">' + dmCompany + '<span>' + number + ' / ' + number + '</span></footer>');
        return documentHtml.slice(0, start) + last;
      }).replace('</head>', "<style id=\"dm-letter-footer\">.sheet.dm-last-page .dm-letter-closing{border-top:1px solid var(--line);text-align:center;margin-top:4mm;padding-top:3mm;break-inside:avoid}.sheet.dm-last-page .dm-letter-closing p{margin:0!important;line-height:1.65;font-size:16px}.sheet.dm-last-page .dm-letter-closing .dm-representative{margin-top:2mm!important}.sheet.dm-last-page .footer{justify-content:space-between;align-items:flex-end;margin-top:4mm;padding-top:2mm;gap:3mm}.sheet.dm-last-page .dm-company-footer{flex:1;color:var(--navy);font-size:11px;line-height:1.45;letter-spacing:0}.sheet.dm-last-page .dm-company-brand{font-size:16px;font-weight:700;margin-bottom:.7mm}.sheet.dm-last-page .dm-company-contacts{display:flex;gap:5mm;flex-wrap:wrap}.sheet.dm-last-page .footer>span{white-space:nowrap;flex:none}.sheet.dm-last-page.dm-compact-closing .content p{margin-bottom:2mm}.sheet.dm-last-page.dm-compact-closing .content > :not(h2) + h2.section{margin-top:4mm}.sheet.dm-last-page.dm-compact-closing .cta{margin:3mm 0}.sheet.dm-last-page.dm-compact-closing .offer{margin:2mm auto!important;padding-top:3mm!important;padding-bottom:3mm!important}.sheet.dm-last-page.dm-compact-closing .dm-line-contact{margin-bottom:1mm}</style>" + '</head>');
      // Present FAX and LINE as equal-width application choices, keeping the existing QR image.
      const dmApplicationOptions = /<div class="dm-line-contact"><div class="dm-line-copy">([\s\S]*?)<\/div>(<div class="dm-line-qr">[\s\S]*?<\/div>)<\/div>/g;
      if ([...cached.matchAll(dmApplicationOptions)].length === 4) {
        cached = cached.replace(dmApplicationOptions, (_, copy, qr) => '<div class="dm-line-contact">' + "<div class=\"dm-fax-option\"><strong>FAXでお申し込み</strong><p>同封のFAX返信用紙に必要事項を<br>ご記入のうえ、送信してください。</p><div class=\"dm-fax-number\">0172-75-2751</div></div>" + qr + '</div>' + "<p class=\"dm-contact-other\">メール・お電話からのご質問やご相談も、お気軽にご連絡ください。</p>").replace('</head>', "<style id=\"dm-contact-options\">.sheet .dm-line-contact{grid-template-columns:repeat(2,minmax(0,1fr));gap:4mm;align-items:stretch;margin:0 0 2mm}.sheet .dm-fax-option,.sheet .dm-line-qr{border:1px solid var(--line);background:#fff;text-align:center;padding:1.5mm 2mm;display:flex;flex-direction:column;align-items:center;justify-content:center;color:var(--navy);line-height:1.35}.sheet .dm-fax-option strong,.sheet .dm-line-qr strong{font-size:14px}.sheet .dm-fax-option p{font-size:14px;line-height:1.5;margin:2mm 0!important;color:var(--ink)}.sheet .dm-fax-number{font-size:20px;font-weight:700;letter-spacing:.02em}.sheet .dm-line-qr img{width:30mm;height:30mm;flex:none}.sheet .dm-line-qr small{font-size:8pt}.sheet .dm-contact-other{font-size:16px;margin:0 0 2mm!important;line-height:1.65}.sheet.dm-compact-closing .content>p{margin-bottom:1mm!important}.sheet.dm-compact-closing .content>h2.section{margin-top:2.5mm!important;margin-bottom:1.5mm!important}.sheet.dm-compact-closing .content>h3.minor{margin-top:2mm!important;margin-bottom:1mm!important}.sheet.dm-compact-closing .dm-letter-closing{margin-top:2mm;padding-top:2mm}.sheet.dm-compact-closing .dm-letter-closing .dm-representative{margin-top:1mm!important}.sheet.dm-compact-closing .dm-line-contact{margin-bottom:1mm}.sheet.dm-compact-closing .cta{padding-top:1mm!important;padding-bottom:1mm!important;margin-top:1mm!important;margin-bottom:1mm!important}</style>" + '</head>');
      }
      // Keep the company footer close to the right-aligned signature and remove the redundant channel labels.
      cached = cached.replace(/<div class="channel">\s*<span>FAX<\/span>\s*<span>メール<\/span>\s*<span>電話<\/span>\s*<span>LINE<\/span>\s*<\/div>/g, '').replace('</head>', "<style id=\"dm-signature-spacing\">.sheet.dm-last-page .content{flex:0 0 auto;min-height:0}.sheet.dm-last-page .dm-letter-closing .dm-representative{text-align:right!important}.sheet.dm-last-page .footer{margin-top:2mm!important}</style>" + '</head>');
      // Restore the original application paragraphs above the FAX/LINE options, with the approved limit below.
      const applicationIntro = "<div class=\"dm-application-intro\"><p>お申し込みは簡単です。同封のFAX返信用紙に必要事項をご記入のうえ、送信いただくだけでお申し込みいただけます。</p><p>また、お電話・LINE・メール・ホームページのお問い合わせフォームからのご連絡も大歓迎です。ご質問やご相談だけでも、お気軽にお問い合わせください。</p></div>";
      const applicationLimit = "<p class=\"dm-application-limit\">なお、無料点検は対応できるスタッフや日程に限りがあるため、毎月先着5社様限定とさせていただいております。ご希望の場合は、お早めにお問い合わせください。</p>";
      cached = cached.replace(/<main\b[^>]*\bid="dm-(hotel|elder|hospital|hoikuen)"[^>]*>[\s\S]*?<\/main>/g, (documentHtml, industry) => {
        let updated = documentHtml;
        if (updated.includes('<div class="dm-line-contact"><div class="dm-fax-option">')) {
          updated = updated.replace('<div class="dm-line-contact"><div class="dm-fax-option">', applicationIntro + '<div class="dm-line-contact"><div class="dm-fax-option">').replace('<small>スマートフォンで読み取り</small>', '').replace('<p class="dm-contact-other">メール・お電話からのご質問やご相談も、お気軽にご連絡ください。</p>', '');
          updated = updated.replace(/<p\b[^>]*>なお、無料点検は対応できるスタッフや日程に限りがあるため、毎月先着3(?:社|施設)様限定とさせていただいております。\s*(?:<\/p>\s*<p\b[^>]*>)?ご希望の場合は、お早めにお問い合わせください。<\/p>/, applicationLimit);
        }
        if (industry === 'hospital' || industry === 'elder') {
          updated = updated.replace(/(<p\b[^>]*>普段は見ることのできないエアコンの内部。)<\/p>\s*<p\b[^>]*>(実際にどのような状態なのか、写真付きの無料点検レポートで確かめてみませんか？<\/p>)/, '$1$2');
        }
        return updated;
      }).replace('</head>', "<style id=\"dm-application-fit\">.sheet.dm-last-page .dm-application-intro p{margin:0 0 1mm!important}.sheet.dm-last-page .dm-application-limit{margin:0 0 3mm!important}#dm-hotel .sheet.dm-last-page .offer{padding:2mm 5mm!important;margin:2mm auto!important}#dm-hotel .sheet.dm-last-page .offer .big{font-size:34pt!important}.sheet.dm-last-page .dm-line-qr,.sheet.dm-last-page .dm-fax-option{padding:1mm 2mm}.sheet.dm-last-page .offer{padding:1.5mm 5mm!important;margin:1mm auto!important}.sheet.dm-last-page .offer .big{font-size:32pt!important}.sheet.dm-last-page .offer .sub,.sheet.dm-last-page .offer .sub:first-child,.sheet.dm-last-page .offer .sub:last-child{font-size:13pt!important}.sheet.dm-last-page .content>h2.section{margin:2mm 0 1.5mm!important;padding-top:1.5mm!important;padding-bottom:1.5mm!important}.sheet.dm-last-page .content>h3.minor{margin:1.5mm 0 1mm!important}.sheet.dm-last-page .content>p{margin-bottom:1mm!important}.sheet.dm-last-page .dm-letter-closing{margin-top:9mm!important;padding-top:2mm!important}.sheet.dm-last-page .dm-letter-closing .dm-representative{margin-top:1mm!important}.sheet.dm-last-page .dm-fax-option p{margin:1mm 0!important}.sheet.dm-last-page .cta{padding:0!important;margin:1mm 0!important}</style>" + '</head>');
      // Add a blank-line-sized gap above only the application heading.
      cached = cached.replace(/(<h2\b[^>]*\bclass="section)([^"]*)(">無料点検・お見積もりのお申し込み方法<\/h2>)/g, '$1$2 dm-application-heading$3').replace('</head>', '<style>.sheet.dm-last-page .content>h2.section.dm-application-heading{margin-top:7mm!important}</style></head>');
      // Inline the exact QR modules from the supplied facility image to avoid mobile raster-image rendering issues.
      const facilityQrSvg = "<svg class=\"dm-facility-qr\" role=\"img\" aria-label=\"施設共通LINE QRコード\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 41 41\" width=\"114\" height=\"114\" shape-rendering=\"crispEdges\" style=\"display:block!important;width:30mm!important;height:30mm!important;flex:none;overflow:visible;background:#fff\"><rect width=\"41\" height=\"41\" fill=\"#fff\"/><path d=\"M4 4h1v1h-1zM5 4h1v1h-1zM6 4h1v1h-1zM7 4h1v1h-1zM8 4h1v1h-1zM9 4h1v1h-1zM10 4h1v1h-1zM12 4h1v1h-1zM13 4h1v1h-1zM14 4h1v1h-1zM15 4h1v1h-1zM17 4h1v1h-1zM18 4h1v1h-1zM19 4h1v1h-1zM22 4h1v1h-1zM23 4h1v1h-1zM25 4h1v1h-1zM28 4h1v1h-1zM30 4h1v1h-1zM31 4h1v1h-1zM32 4h1v1h-1zM33 4h1v1h-1zM34 4h1v1h-1zM35 4h1v1h-1zM36 4h1v1h-1zM4 5h1v1h-1zM10 5h1v1h-1zM15 5h1v1h-1zM16 5h1v1h-1zM17 5h1v1h-1zM18 5h1v1h-1zM19 5h1v1h-1zM23 5h1v1h-1zM25 5h1v1h-1zM26 5h1v1h-1zM28 5h1v1h-1zM30 5h1v1h-1zM36 5h1v1h-1zM4 6h1v1h-1zM6 6h1v1h-1zM7 6h1v1h-1zM8 6h1v1h-1zM10 6h1v1h-1zM13 6h1v1h-1zM15 6h1v1h-1zM17 6h1v1h-1zM18 6h1v1h-1zM22 6h1v1h-1zM23 6h1v1h-1zM24 6h1v1h-1zM25 6h1v1h-1zM28 6h1v1h-1zM30 6h1v1h-1zM32 6h1v1h-1zM33 6h1v1h-1zM34 6h1v1h-1zM36 6h1v1h-1zM4 7h1v1h-1zM6 7h1v1h-1zM7 7h1v1h-1zM8 7h1v1h-1zM10 7h1v1h-1zM14 7h1v1h-1zM15 7h1v1h-1zM18 7h1v1h-1zM19 7h1v1h-1zM21 7h1v1h-1zM25 7h1v1h-1zM26 7h1v1h-1zM27 7h1v1h-1zM30 7h1v1h-1zM32 7h1v1h-1zM33 7h1v1h-1zM34 7h1v1h-1zM36 7h1v1h-1zM4 8h1v1h-1zM6 8h1v1h-1zM7 8h1v1h-1zM8 8h1v1h-1zM10 8h1v1h-1zM14 8h1v1h-1zM15 8h1v1h-1zM16 8h1v1h-1zM17 8h1v1h-1zM19 8h1v1h-1zM21 8h1v1h-1zM22 8h1v1h-1zM23 8h1v1h-1zM25 8h1v1h-1zM26 8h1v1h-1zM28 8h1v1h-1zM30 8h1v1h-1zM32 8h1v1h-1zM33 8h1v1h-1zM34 8h1v1h-1zM36 8h1v1h-1zM4 9h1v1h-1zM10 9h1v1h-1zM13 9h1v1h-1zM15 9h1v1h-1zM17 9h1v1h-1zM18 9h1v1h-1zM21 9h1v1h-1zM22 9h1v1h-1zM24 9h1v1h-1zM26 9h1v1h-1zM27 9h1v1h-1zM30 9h1v1h-1zM36 9h1v1h-1zM4 10h1v1h-1zM5 10h1v1h-1zM6 10h1v1h-1zM7 10h1v1h-1zM8 10h1v1h-1zM9 10h1v1h-1zM10 10h1v1h-1zM12 10h1v1h-1zM14 10h1v1h-1zM16 10h1v1h-1zM18 10h1v1h-1zM20 10h1v1h-1zM22 10h1v1h-1zM24 10h1v1h-1zM26 10h1v1h-1zM28 10h1v1h-1zM30 10h1v1h-1zM31 10h1v1h-1zM32 10h1v1h-1zM33 10h1v1h-1zM34 10h1v1h-1zM35 10h1v1h-1zM36 10h1v1h-1zM12 11h1v1h-1zM13 11h1v1h-1zM16 11h1v1h-1zM18 11h1v1h-1zM26 11h1v1h-1zM28 11h1v1h-1zM4 12h1v1h-1zM5 12h1v1h-1zM7 12h1v1h-1zM8 12h1v1h-1zM10 12h1v1h-1zM13 12h1v1h-1zM16 12h1v1h-1zM17 12h1v1h-1zM18 12h1v1h-1zM19 12h1v1h-1zM20 12h1v1h-1zM21 12h1v1h-1zM24 12h1v1h-1zM26 12h1v1h-1zM30 12h1v1h-1zM36 12h1v1h-1zM6 13h1v1h-1zM7 13h1v1h-1zM8 13h1v1h-1zM9 13h1v1h-1zM11 13h1v1h-1zM12 13h1v1h-1zM14 13h1v1h-1zM18 13h1v1h-1zM21 13h1v1h-1zM22 13h1v1h-1zM23 13h1v1h-1zM24 13h1v1h-1zM25 13h1v1h-1zM27 13h1v1h-1zM28 13h1v1h-1zM32 13h1v1h-1zM34 13h1v1h-1zM35 13h1v1h-1zM4 14h1v1h-1zM5 14h1v1h-1zM10 14h1v1h-1zM11 14h1v1h-1zM12 14h1v1h-1zM13 14h1v1h-1zM16 14h1v1h-1zM18 14h1v1h-1zM24 14h1v1h-1zM25 14h1v1h-1zM27 14h1v1h-1zM29 14h1v1h-1zM35 14h1v1h-1zM36 14h1v1h-1zM4 15h1v1h-1zM6 15h1v1h-1zM7 15h1v1h-1zM8 15h1v1h-1zM9 15h1v1h-1zM11 15h1v1h-1zM12 15h1v1h-1zM18 15h1v1h-1zM19 15h1v1h-1zM21 15h1v1h-1zM22 15h1v1h-1zM24 15h1v1h-1zM26 15h1v1h-1zM27 15h1v1h-1zM28 15h1v1h-1zM29 15h1v1h-1zM30 15h1v1h-1zM31 15h1v1h-1zM32 15h1v1h-1zM33 15h1v1h-1zM34 15h1v1h-1zM7 16h1v1h-1zM8 16h1v1h-1zM9 16h1v1h-1zM10 16h1v1h-1zM13 16h1v1h-1zM14 16h1v1h-1zM17 16h1v1h-1zM18 16h1v1h-1zM24 16h1v1h-1zM26 16h1v1h-1zM27 16h1v1h-1zM30 16h1v1h-1zM31 16h1v1h-1zM35 16h1v1h-1zM36 16h1v1h-1zM4 17h1v1h-1zM5 17h1v1h-1zM7 17h1v1h-1zM9 17h1v1h-1zM11 17h1v1h-1zM13 17h1v1h-1zM14 17h1v1h-1zM16 17h1v1h-1zM22 17h1v1h-1zM23 17h1v1h-1zM26 17h1v1h-1zM27 17h1v1h-1zM28 17h1v1h-1zM30 17h1v1h-1zM31 17h1v1h-1zM4 18h1v1h-1zM5 18h1v1h-1zM6 18h1v1h-1zM7 18h1v1h-1zM8 18h1v1h-1zM9 18h1v1h-1zM10 18h1v1h-1zM11 18h1v1h-1zM12 18h1v1h-1zM13 18h1v1h-1zM18 18h1v1h-1zM19 18h1v1h-1zM23 18h1v1h-1zM26 18h1v1h-1zM28 18h1v1h-1zM29 18h1v1h-1zM32 18h1v1h-1zM4 19h1v1h-1zM5 19h1v1h-1zM8 19h1v1h-1zM16 19h1v1h-1zM17 19h1v1h-1zM18 19h1v1h-1zM20 19h1v1h-1zM22 19h1v1h-1zM24 19h1v1h-1zM26 19h1v1h-1zM28 19h1v1h-1zM31 19h1v1h-1zM34 19h1v1h-1zM36 19h1v1h-1zM6 20h1v1h-1zM9 20h1v1h-1zM10 20h1v1h-1zM12 20h1v1h-1zM15 20h1v1h-1zM16 20h1v1h-1zM19 20h1v1h-1zM22 20h1v1h-1zM23 20h1v1h-1zM27 20h1v1h-1zM30 20h1v1h-1zM31 20h1v1h-1zM32 20h1v1h-1zM33 20h1v1h-1zM35 20h1v1h-1zM36 20h1v1h-1zM5 21h1v1h-1zM6 21h1v1h-1zM8 21h1v1h-1zM11 21h1v1h-1zM13 21h1v1h-1zM15 21h1v1h-1zM23 21h1v1h-1zM24 21h1v1h-1zM28 21h1v1h-1zM30 21h1v1h-1zM31 21h1v1h-1zM32 21h1v1h-1zM35 21h1v1h-1zM36 21h1v1h-1zM4 22h1v1h-1zM5 22h1v1h-1zM6 22h1v1h-1zM8 22h1v1h-1zM9 22h1v1h-1zM10 22h1v1h-1zM13 22h1v1h-1zM14 22h1v1h-1zM16 22h1v1h-1zM17 22h1v1h-1zM18 22h1v1h-1zM20 22h1v1h-1zM21 22h1v1h-1zM23 22h1v1h-1zM24 22h1v1h-1zM25 22h1v1h-1zM26 22h1v1h-1zM27 22h1v1h-1zM28 22h1v1h-1zM31 22h1v1h-1zM36 22h1v1h-1zM5 23h1v1h-1zM6 23h1v1h-1zM7 23h1v1h-1zM11 23h1v1h-1zM12 23h1v1h-1zM15 23h1v1h-1zM17 23h1v1h-1zM19 23h1v1h-1zM20 23h1v1h-1zM26 23h1v1h-1zM27 23h1v1h-1zM28 23h1v1h-1zM31 23h1v1h-1zM32 23h1v1h-1zM34 23h1v1h-1zM35 23h1v1h-1zM36 23h1v1h-1zM4 24h1v1h-1zM5 24h1v1h-1zM7 24h1v1h-1zM10 24h1v1h-1zM14 24h1v1h-1zM15 24h1v1h-1zM17 24h1v1h-1zM20 24h1v1h-1zM23 24h1v1h-1zM24 24h1v1h-1zM26 24h1v1h-1zM31 24h1v1h-1zM4 25h1v1h-1zM6 25h1v1h-1zM8 25h1v1h-1zM9 25h1v1h-1zM11 25h1v1h-1zM16 25h1v1h-1zM17 25h1v1h-1zM20 25h1v1h-1zM23 25h1v1h-1zM25 25h1v1h-1zM26 25h1v1h-1zM27 25h1v1h-1zM28 25h1v1h-1zM32 25h1v1h-1zM33 25h1v1h-1zM35 25h1v1h-1zM4 26h1v1h-1zM6 26h1v1h-1zM7 26h1v1h-1zM9 26h1v1h-1zM10 26h1v1h-1zM11 26h1v1h-1zM12 26h1v1h-1zM13 26h1v1h-1zM15 26h1v1h-1zM17 26h1v1h-1zM19 26h1v1h-1zM21 26h1v1h-1zM22 26h1v1h-1zM24 26h1v1h-1zM25 26h1v1h-1zM26 26h1v1h-1zM27 26h1v1h-1zM30 26h1v1h-1zM35 26h1v1h-1zM36 26h1v1h-1zM4 27h1v1h-1zM7 27h1v1h-1zM11 27h1v1h-1zM12 27h1v1h-1zM13 27h1v1h-1zM15 27h1v1h-1zM16 27h1v1h-1zM17 27h1v1h-1zM19 27h1v1h-1zM21 27h1v1h-1zM22 27h1v1h-1zM23 27h1v1h-1zM24 27h1v1h-1zM29 27h1v1h-1zM31 27h1v1h-1zM32 27h1v1h-1zM34 27h1v1h-1zM4 28h1v1h-1zM5 28h1v1h-1zM8 28h1v1h-1zM10 28h1v1h-1zM12 28h1v1h-1zM14 28h1v1h-1zM15 28h1v1h-1zM16 28h1v1h-1zM17 28h1v1h-1zM19 28h1v1h-1zM23 28h1v1h-1zM26 28h1v1h-1zM28 28h1v1h-1zM29 28h1v1h-1zM30 28h1v1h-1zM31 28h1v1h-1zM32 28h1v1h-1zM33 28h1v1h-1zM35 28h1v1h-1zM12 29h1v1h-1zM14 29h1v1h-1zM17 29h1v1h-1zM18 29h1v1h-1zM20 29h1v1h-1zM21 29h1v1h-1zM23 29h1v1h-1zM25 29h1v1h-1zM26 29h1v1h-1zM28 29h1v1h-1zM32 29h1v1h-1zM33 29h1v1h-1zM35 29h1v1h-1zM4 30h1v1h-1zM5 30h1v1h-1zM6 30h1v1h-1zM7 30h1v1h-1zM8 30h1v1h-1zM9 30h1v1h-1zM10 30h1v1h-1zM14 30h1v1h-1zM15 30h1v1h-1zM16 30h1v1h-1zM17 30h1v1h-1zM19 30h1v1h-1zM20 30h1v1h-1zM22 30h1v1h-1zM23 30h1v1h-1zM24 30h1v1h-1zM25 30h1v1h-1zM26 30h1v1h-1zM27 30h1v1h-1zM28 30h1v1h-1zM30 30h1v1h-1zM32 30h1v1h-1zM34 30h1v1h-1zM4 31h1v1h-1zM10 31h1v1h-1zM15 31h1v1h-1zM23 31h1v1h-1zM28 31h1v1h-1zM32 31h1v1h-1zM33 31h1v1h-1zM34 31h1v1h-1zM4 32h1v1h-1zM6 32h1v1h-1zM7 32h1v1h-1zM8 32h1v1h-1zM10 32h1v1h-1zM12 32h1v1h-1zM14 32h1v1h-1zM18 32h1v1h-1zM25 32h1v1h-1zM26 32h1v1h-1zM27 32h1v1h-1zM28 32h1v1h-1zM29 32h1v1h-1zM30 32h1v1h-1zM31 32h1v1h-1zM32 32h1v1h-1zM33 32h1v1h-1zM35 32h1v1h-1zM36 32h1v1h-1zM4 33h1v1h-1zM6 33h1v1h-1zM7 33h1v1h-1zM8 33h1v1h-1zM10 33h1v1h-1zM12 33h1v1h-1zM13 33h1v1h-1zM14 33h1v1h-1zM15 33h1v1h-1zM16 33h1v1h-1zM17 33h1v1h-1zM18 33h1v1h-1zM19 33h1v1h-1zM21 33h1v1h-1zM22 33h1v1h-1zM24 33h1v1h-1zM27 33h1v1h-1zM28 33h1v1h-1zM29 33h1v1h-1zM33 33h1v1h-1zM35 33h1v1h-1zM36 33h1v1h-1zM4 34h1v1h-1zM6 34h1v1h-1zM7 34h1v1h-1zM8 34h1v1h-1zM10 34h1v1h-1zM13 34h1v1h-1zM15 34h1v1h-1zM19 34h1v1h-1zM20 34h1v1h-1zM21 34h1v1h-1zM23 34h1v1h-1zM24 34h1v1h-1zM26 34h1v1h-1zM27 34h1v1h-1zM28 34h1v1h-1zM32 34h1v1h-1zM34 34h1v1h-1zM35 34h1v1h-1zM36 34h1v1h-1zM4 35h1v1h-1zM10 35h1v1h-1zM12 35h1v1h-1zM14 35h1v1h-1zM16 35h1v1h-1zM18 35h1v1h-1zM19 35h1v1h-1zM26 35h1v1h-1zM27 35h1v1h-1zM29 35h1v1h-1zM30 35h1v1h-1zM32 35h1v1h-1zM33 35h1v1h-1zM34 35h1v1h-1zM35 35h1v1h-1zM36 35h1v1h-1zM4 36h1v1h-1zM5 36h1v1h-1zM6 36h1v1h-1zM7 36h1v1h-1zM8 36h1v1h-1zM9 36h1v1h-1zM10 36h1v1h-1zM12 36h1v1h-1zM13 36h1v1h-1zM16 36h1v1h-1zM17 36h1v1h-1zM18 36h1v1h-1zM19 36h1v1h-1zM21 36h1v1h-1zM22 36h1v1h-1zM23 36h1v1h-1zM24 36h1v1h-1zM25 36h1v1h-1zM27 36h1v1h-1zM28 36h1v1h-1zM29 36h1v1h-1z\" fill=\"#000\"/></svg>";
      const facilityQrImg = /<img\b[^>]*\balt="施設共通LINE QRコード"[^>]*>/g;
      if ([...cached.matchAll(facilityQrImg)].length === 4) cached = cached.replace(facilityQrImg, facilityQrSvg);
      // Reserve a visible line of space immediately after the guarantee, independent of heading margin rules.
      cached = cached.replace(/(<p\b[^>]*>施工後30日以内に[^<]*無料で再施工いたします。<\/p>)(\s*)(<h2\b[^>]*>無料点検・お見積もりのお申し込み方法<\/h2>)/g, '$1<div class="dm-guarantee-gap" aria-hidden="true" style="display:block;height:5mm;flex:none"></div>$2$3').replace('</head>', '<style>.sheet .dm-guarantee-gap+h2.section{margin-top:2mm!important}.sheet .dm-facility-qr{visibility:visible!important;opacity:1!important;max-width:none!important}</style></head>');
      // Apply the same explicit spacing even when the application heading is nested in a CTA wrapper.
      cached = cached.replace(/<div class="dm-guarantee-gap"[^>]*><\/div>/g, '');
      const allApplicationHeadings = /<h2\b[^>]*>\s*無料点検・お見積もりのお申し込み方法\s*<\/h2>/g;
      if ([...cached.matchAll(allApplicationHeadings)].length === 4) {
        cached = cached.replace(allApplicationHeadings, heading => '<div class="dm-application-gap" aria-hidden="true" style="display:block!important;height:7mm!important;min-height:7mm!important;flex:none!important"></div>' + heading);
      }
      cached = cached.replace('</head>', '<style id="dm-all-industry-spacing">.sheet .dm-application-gap+h2.section{margin-top:0!important}.sheet.dm-last-page .content>h2.section.dm-application-heading{margin-top:0!important}.sheet.dm-last-page .dm-letter-closing{margin-top:9mm!important}</style></head>');
      // Normalize the approved health-section introduction across all industries.
      cached = cached.replace(/ここで注目したいの[はが]、室内のカビと健康(?:との|の)関係です。/g, "ここで注目したいのが、室内のカビと健康との関係です。");
      // Apply approved attributed health wording after all existing pagination operations.
      const approvedHealthCopy = [["米国疾病対策センター（CDC）によると、免疫機能が低下した方は、特定のカビによって感染症を起こす場合があります。","米国疾病対策センター（CDC）によると、免疫機能が低下した方は、特定のカビによって肺などに感染症を起こし、重症化することもあるとされています。"],["製品評価技術基盤機構（NITE）も、エアコン内部のカビが室内空気の汚染源となる可能性を指摘しています。","製品評価技術基盤機構（NITE）も、エアコン内部に繁殖したカビが、運転時に室内空気の汚染源になり得ると指摘しています。"],["米国の疾病対策センター（CDC）によると、免疫機能が低下している方は、特定のカビによって肺などに感染症を引き起こす場合があり、重症化することもあります。","米国疾病対策センター（CDC）によると、免疫機能が低下した方は、特定のカビによって肺などに感染症を起こし、重症化することもあるとされています。"],["また、日本の製品評価技術基盤機構（NITE）も、エアコン内部に繁殖したカビが、稼働時に室内空気の汚染源となる可能性を指摘しています。","製品評価技術基盤機構（NITE）も、エアコン内部に繁殖したカビが、運転時に室内空気の汚染源になり得ると指摘しています。"],["呼吸器に疾患を抱える方はもちろん、治療などによって免疫機能が低下している方もいらっしゃいます。","呼吸器疾患や持病のある方、治療などによって免疫機能が低下している方もいらっしゃいます。"],["呼吸器に疾患を抱える方や、持病のある方、治療などによって免疫機能が低下している方もいらっしゃいます。","呼吸器疾患や持病のある方、治療などによって免疫機能が低下している方もいらっしゃいます。"],["呼吸器疾患や持病のある方、治療などで免疫機能が低下した方もいます。","呼吸器疾患や持病のある方、治療などによって免疫機能が低下している方もいらっしゃいます。"],["米国疾病対策センター（CDC）によると、免疫機能が低下した方は、特定のカビによって肺などに感染症を起こし、重症化する場合があります。","米国疾病対策センター（CDC）によると、免疫機能が低下した方は、特定のカビによって肺などに感染症を起こし、重症化することもあるとされています。"],["製品評価技術基盤機構（NITE）も、エアコン内部のカビが稼働時に室内空気の汚染源となる可能性を指摘しています。","製品評価技術基盤機構（NITE）も、エアコン内部に繁殖したカビが、運転時に室内空気の汚染源になり得ると指摘しています。"]];
      for (const [oldCopy, newCopy] of approvedHealthCopy) cached = cached.replaceAll(oldCopy, newCopy);
      // Apply the approved concise health-section copy after all pagination changes.
      const conciseHealthCopy = [["カビへの曝露で、せきや鼻づまり、喉の不快感が現れたり、喘息が悪化したりする場合があります。","具体的な症状として挙げられるのが、せきや鼻づまり、喉の不快感、喘息の悪化などです。"],["米国疾病対策センター（CDC）によると、免疫機能が低下した方は、特定のカビによって肺などに感染症を起こし、重症化することもあるとされています。","米国疾病対策センター（CDC）によると、免疫機能が低下した方では、特定のカビによる感染症が重症化するケースもあるようです。"],["もちろん、エアコン内部にカビがあっても、必ず健康被害が起こるわけではありません。","もちろん、エアコン内部にカビがあるからといって、必ず健康被害が起きるわけではありません。"],["目に見える場所だけでなく、普段は見えないエアコン内部の衛生管理にも目を向けることが大切ではないでしょうか。","目に見える場所を清潔に保つだけでなく、普段は見えないエアコン内部の衛生状態にも目を向ける必要があるのではないでしょうか。"],["具体的には、カビへの曝露によって、せきや鼻づまり、喉の不快感などの症状が現れたり、もともと喘息のある方では症状が悪化したりすることがあります。","具体的な症状として挙げられるのが、せきや鼻づまり、喉の不快感、喘息の悪化などです。"],["もちろん、エアコン内部にカビがあるからといって、必ず健康被害が発生するわけではありません。","もちろん、エアコン内部にカビがあるからといって、必ず健康被害が起きるわけではありません。"],["目に見える場所を清潔に保つだけでなく、お客様が快適に過ごすために欠かせないエアコンだからこそ、普段は見えない内部の衛生状態にも目を向ける必要があるのではないでしょうか。","目に見える場所を清潔に保つだけでなく、普段は見えないエアコン内部の衛生状態にも目を向ける必要があるのではないでしょうか。"],["もちろん、エアコン内部にカビがあっても、必ず健康被害が起きるわけではありません。","もちろん、エアコン内部にカビがあるからといって、必ず健康被害が起きるわけではありません。"],["目に見える場所を清潔に保つだけでなく、患者様が日々吸い込む空気に関わる設備だからこそ、普段は見えないエアコン内部の衛生状態にも目を向ける必要があるのではないでしょうか。","目に見える場所を清潔に保つだけでなく、普段は見えないエアコン内部の衛生状態にも目を向ける必要があるのではないでしょうか。"],["目に見える場所を清潔に保つだけでなく、日々の生活に欠かせないエアコンだからこそ、普段は見えない内部の衛生状態にも目を向ける必要があるのではないでしょうか。","目に見える場所を清潔に保つだけでなく、普段は見えないエアコン内部の衛生状態にも目を向ける必要があるのではないでしょうか。"],["そして、老人ホームや介護施設で特に注意したいのが、患者様によって病状や身体の状態が異なる点です。","そして、老人ホームや介護施設で特に注意したいのが、入居者の皆様一人ひとりの健康状態や身体の状態が異なる点です。"],["カビへの曝露でせきや鼻づまり、喉の不快感が現れたり、喘息が悪化したりすることがあります。","具体的な症状として挙げられるのが、せきや鼻づまり、喉の不快感、喘息の悪化などです。"],["目に見える場所を清潔に保つだけでなく、院内で使用するエアコンだからこそ、普段は見えない内部の衛生状態にも目を向ける必要があるのではないでしょうか。","目に見える場所を清潔に保つだけでなく、普段は見えないエアコン内部の衛生状態にも目を向ける必要があるのではないでしょうか。"],["もちろん、内部にカビがあっても必ず健康被害が起きるわけではありません。","もちろん、エアコン内部にカビがあるからといって、必ず健康被害が起きるわけではありません。"],["目に見える場所を清潔に保つだけでなく、子どもたちが毎日過ごす空間で使用するエアコンだからこそ、普段は見えない内部の衛生状態にも目を向ける必要があるのではないでしょうか。","目に見える場所を清潔に保つだけでなく、普段は見えないエアコン内部の衛生状態にも目を向ける必要があるのではないでしょうか。"],["カビへの曝露でせきや鼻づまり、喉の不快感が現れたり、喘息が悪化したりすることがあるとされています。","具体的な症状として挙げられるのが、せきや鼻づまり、喉の不快感、喘息の悪化などです。"]];
      for (const [oldCopy, newCopy] of conciseHealthCopy) cached = cached.replaceAll(oldCopy, newCopy);
      // Final approved WHO, symptom and NITE phrasing shared by all four industries.
      const finalHealthCopy = [["世界保健機関（WHO）は、湿気やカビのある室内環境と、呼吸器症状やアレルギー、喘息の悪化との関連を報告しています。","世界保健機関（WHO）では、湿気やカビのある室内環境と、呼吸器症状・アレルギー・喘息の悪化との関連が報告されています。"],["具体的な症状として挙げられるのが、せきや鼻づまり、喉の不快感、喘息の悪化などです。","具体的な症状としては、せきや鼻づまり、喉の不快感、喘息の悪化などが挙げられています。"],["製品評価技術基盤機構（NITE）も、エアコン内部に繁殖したカビが、運転時に室内空気の汚染源になり得ると指摘しています。","さらに、製品評価技術基盤機構（NITE）も、エアコン内部に繁殖したカビが、運転時に室内空気の汚染源になり得ると指摘しています。"],["世界保健機関（WHO）は、湿気やカビのある室内環境と、呼吸器症状やアレルギー、喘息の悪化などとの関連を報告しています。","世界保健機関（WHO）では、湿気やカビのある室内環境と、呼吸器症状・アレルギー・喘息の悪化との関連が報告されています。"],["世界保健機関（WHO）は、湿気やカビのある室内環境と、呼吸器症状・アレルギー・喘息の悪化との関連を報告しています。","世界保健機関（WHO）では、湿気やカビのある室内環境と、呼吸器症状・アレルギー・喘息の悪化との関連が報告されています。"]];
      for (const [oldCopy, newCopy] of finalHealthCopy) cached = cached.replaceAll(oldCopy, newCopy);
      // Match the established body emphasis for the first-page problem statement, including hotels.
      cached = cached.replace(/<p(\s[^>]*)?>\s*(?:<strong[^>]*>\s*)?(?:<span[^>]*>\s*)?それが、エアコンの内部(?:の汚れ)?です。\s*(?:<\/span>\s*)?(?:<\/strong>\s*)?<\/p>/g, (_, attrs = '') => '<p' + attrs + '><strong><span class="body-emphasis">それが、エアコンの内部の汚れです。</span></strong></p>');
      // Approved shared disassembly introduction and emphasis, including the hotel photo section.
      const disassemblyLead = '<p><strong><span class="body-emphasis">しかし、エアコン内部の汚れを取り除くためには、本体の分解が必要となり、専門的な知識や技術が求められます。</span></strong></p><p>そのため、汚れに気づかないまま、長期間放置されているケースも珍しくありません。</p>';
      const priorDisassemblyLead = /<p(?:\s[^>]*)?>\s*(?:<strong[^>]*>\s*)?(?:<span[^>]*>\s*)?しかし、エアコン(?:の)?内部は、(?:そうした)?日々の清掃だけでは(?:なかなか)?手が届かない場所です。\s*(?:<\/span>\s*)?(?:<\/strong>\s*)?<\/p>/g;
      cached = cached.replace(priorDisassemblyLead, disassemblyLead);
      cached = cached.replace(/(<h2\b[^>]*>(?:実際に)?ホテルのエアコン内部で目にした汚れとは？<\/h2>\s*)(<p\b[^>]*>(?:実際に)?私たちが洗浄してきたホテルでも、エアコン内部に想像以上の汚れが蓄積しているケースを数多く目にしてきました。<\/p>)/g, '$1<p>ホテルの清掃スタッフの皆様は、日々、お客様が快適に過ごせるよう、丁寧な客室清掃や衛生管理に取り組まれていることと思います。</p>' + disassemblyLead + '$2');

      cached = cached.replaceAll("<p>見た目はきれいなエアコンでも、内部にはホコリや黒いカビ状の汚れがたまっていることがあります。</p>", "<p>フィルターや吹き出し口をいくらきれいにしていても、エアコン内部に蓄積した汚れまで外からは確認できません。</p>");
      cached = cached.replace(/(?:実際に、?)?私たちが洗浄してきた(?:施設|ホテル)でも、エアコン内部に想像以上の汚れが蓄積しているケースを数多く目にしてきました。/g, "実際に、私たちが洗浄してきた施設でも、エアコン内部に想像以上の汚れが蓄積しているケースを数多く目にしてきました。");
      cached = cached.replace(/<main\b[^>]*\bid="dm-(hotel|elder|hospital|hoikuen)"[^>]*>[\s\S]*?<\/main>/g, (html, industry) => html.replace("実際に、私たちが洗浄してきた施設でも、エアコン内部に想像以上の汚れが蓄積しているケースを数多く目にしてきました。", "実際に、私たちが洗浄してきた施設でも、エアコン内部に想像以上の汚れが蓄積しているケースを数多く目にしてきました。".replace('施設でも', ({hotel:'ホテル',elder:'老人ホーム',hospital:'病院',hoikuen:'保育園'})[industry]+'でも')));
      // One blank line after the hotel experience paragraph.
      cached = cached.replace(/(実際に、私たちが洗浄してきたホテルでも、エアコン内部に想像以上の汚れが蓄積しているケースを数多く目にしてきました。<\/p>)/g, '$1<div aria-hidden="true" style="height:6mm;min-height:6mm;flex:none"></div>');
      // Approved hospital and nursing-home opening sentence updates.
      for (const [before, after] of [["手指消毒や換気、日々の清掃など、患者様の安心のために対策を重ねているのではないでしょうか。","日々の清掃はもちろんのこと、手指消毒や換気など、患者様が安心して療養できるよう、さまざまな対策を重ねているのではないでしょうか。"],["手指の消毒や換気、日々の清掃など、患者様が安心して診療を受けられるよう、さまざまな対策に取り組まれているのではないでしょうか。","日々の清掃はもちろんのこと、手指消毒や換気など、患者様が安心して療養できるよう、さまざまな対策を重ねているのではないでしょうか。"],["手指消毒や換気、日々の清掃など、入居者の安心のために対策を重ねているのではないでしょうか。","日々の清掃はもちろんのこと、手指消毒や換気など、入居者の皆様が安心して生活できるよう、さまざまな対策を重ねているのではないでしょうか。"],["手指の消毒や換気、毎日の清掃など、入居者の皆様が安心して暮らせるよう、さまざまな対策に取り組まれているのではないでしょうか。","日々の清掃はもちろんのこと、手指消毒や換気など、入居者の皆様が安心して生活できるよう、さまざまな対策を重ねているのではないでしょうか。"]]) cached = cached.replaceAll(before, after);
      // Approved shared trial and free-inspection copy, preserving each industry's audience.
      cached = cached.replace(/代表的な1台で、仕上がりやスタッフの対応、(ホテルの営業|介護業務|診療|保育活動)への配慮をご確認ください。/g, (_, activity) => 'まずは代表的な1台で、洗浄品質やスタッフの対応、'+activity+'への配慮などを実感していただければと思います。');
      const freeInspectionCopy='無料点検のみのご利用も可能ですので、この機会にぜひご活用ください。';
      cached = cached.replaceAll('無料点検のみの利用も可能で、洗浄のご依頼は不要です。',freeInspectionCopy);
      cached = cached.replace(/(<p\b[^>]*>(?:お試し利用後も|お試し洗浄をご利用いただいた場合も)、本施工には初回10％OFFを適用できます。<\/p>)(?!\s*<p\b[^>]*>\s*無料点検のみのご利用も可能ですので)/g, '$1<p>'+freeInspectionCopy+'</p>');
      cached = cached.replaceAll("点検を受けたからといって、洗浄をご依頼いただく必要はありません。", "点検を受けたからといって、必ずしも洗浄をご依頼いただく必要はありません。");
      cached = cached.replaceAll("※割引額は初回施工金額の10％（上限10万円）です。施工金額10万円以上が対象。他の割引との併用不可。", "※初回施工金額の10％割引（10万円以上の施工が対象）。お試し洗浄後も適用可能です。");
      // Keep only the two approved paragraphs and merge the trial introduction.
      cached = cached.replace(/(<p\b[^>]*>まずは代表的な1台で、洗浄品質やスタッフの対応、[^<]*?実感していただければと思います。<\/p>)\s*<p\b[^>]*>(?:お試し利用後も|お試し洗浄をご利用いただいた場合も)、本施工には初回10％OFFを適用できます。<\/p>(\s*<p\b[^>]*>無料点検のみのご利用も可能ですので、この機会にぜひご活用ください。<\/p>)/g,'$1$2');
      cached = cached.replace(/(初めての業者に[^<]*?任せるのは、不安もあると思います。)<\/p>\s*<p\b[^>]*>(そこで、本施工前に品質を確かめられる「お試し1台洗浄(?:の特別プラン)?」をご用意しています。)/g,'$1$2');
      cached = cached.replaceAll("※初回施工金額の10％割引（10万円以上の施工が対象）。お試し洗浄後も適用可能です。", "<span style=\"display:block;text-align:center!important\">※初回施工金額の10％割引（10万円以上の施工が対象）。お試し洗浄後も適用可能です。</span>");
      // Approved common prose: vary endings and combine overlapping patient descriptions.
      cached = cached.replaceAll("具体的な症状としては、せきや鼻づまり、喉の不快感、喘息の悪化などが挙げられています。", "具体的な症状として挙げられるのは、せきや鼻づまり、喉の不快感、喘息の悪化などです。").replaceAll("こうした経験を生かし、施設ごとの運営状況に合わせた柔軟な対応にも力を入れています。", "こうした経験を生かし、施設ごとの運営状況に合わせた柔軟な施工にも力を入れています。");
      cached = cached.replace(/多数のエアコンを一度に洗浄することが難しい場合には、時期を分けた段階的な施工にも対応しております[。.]/g, "また、多数のエアコンを一度に洗浄することが難しい場合には、時期を分けた施工も承っております。");
      const healthAudiencePairs = [["そして、病院で特に注意したいのが、患者様によって病状や身体の状態が異なる点です。","病院には、呼吸器疾患や持病のある方、治療などによって免疫機能が低下している方など、さまざまな健康状態の患者様がいらっしゃいます。"],["そして、老人ホームや介護施設で特に注意したいのが、入居者の皆様一人ひとりの健康状態や身体の状態が異なる点です。","老人ホームや介護施設には、呼吸器疾患や持病のある方、治療などによって免疫機能が低下している方など、さまざまな健康状態の方が入居されています。"]];
      for(const [before,after] of healthAudiencePairs){
        cached = cached.replace(new RegExp(before+'<\\/p>\\s*<p\\b[^>]*>'+"呼吸器疾患や持病のある方、治療などによって免疫機能が低下している方もいらっしゃいます。",'g'),after);
      }
      // Unify shared headings and hotel offer wording.
      for(const [from,to] of [["保育園のエアコン洗浄で、大切なのは洗う技術だけではありません。","エアコン洗浄で、大切なのは洗う技術だけではありません。"],["老人ホームのエアコン洗浄で、大切なのは洗う技術だけではありません。","エアコン洗浄で、大切なのは洗う技術だけではありません。"],["ホテルのエアコン洗浄で、大切なのは洗う技術だけではありません。","エアコン洗浄で、大切なのは洗う技術だけではありません。"],["病院のエアコン洗浄で、大切なのは洗う技術だけではありません。","エアコン洗浄で、大切なのは洗う技術だけではありません。"],["多数台の洗浄には、一般的な洗浄とは異なる技術と施工体制が必要です。","複数のエアコンを一度に洗浄するには、一般的な洗浄とは異なる技術と施工体制が必要です。"],["すでにエアコン洗浄を実施されているホテル様へ","すでに定期的なエアコン洗浄を実施されているホテル様へ"],["写真付き無料点検レポートをお申し込みいただいたホテル様は、初回のエアコン洗浄費用を10％割引いたします。","無料点検を申し込まれたホテル様は、初回施工費を10％割引します。"]]) cached = cached.replaceAll(from,to);
      for(const oldHeading of ["問題は、保育園の日常清掃が不十分なことではありません。","問題は、施設の日常清掃が不十分なことではありません。","問題は、普段の客室清掃が不十分なことではありません。","問題は、病院の日常清掃が不十分なことではありません。"]) cached = cached.replaceAll(oldHeading,"問題は、日常清掃が不十分なことではありません。");
      // Hotel only: one problem heading before the photo section, shared conclusion after the photos.
      cached = cached.replace(/<main\b[^>]*\bid="dm-hotel"[^>]*>[\s\S]*?<\/main>/, hotel => {
        const remove = ["問題は、日常清掃が不十分なことではありません。","ホテルの清掃スタッフの皆様は、日々、客室の清潔さを保つために丁寧な清掃を行っています。","しかし、エアコンの熱交換器や送風ファンなど、内部の汚れは日常清掃では取り除けません。","機種によっては、分解しなければ確認できない汚れもあります。","一見きれいに見えるエアコンでも、内部には想像以上の汚れが潜んでいることがあるのです。"];
        return hotel.replace(/<(h2|p)\b[^>]*>[\s\S]*?<\/\1>/g, (block,tag) => {
          const copy=block.replace(/<[^>]*>/g,'').trim();
          const open=block.match(/^<[^>]*>/)[0];
          if(tag==='h2' && /^(?:実際に)?ホテルのエアコン内部で目にした汚れとは？$/.test(copy)) return open+"問題は、客室清掃が不十分なことではありません。"+'</h2>';
          if(remove.includes(copy)) return '';
          if(tag==='p' && /^(?:こうした汚れは、不快なニオイの原因にもなります。)(?:一見きれいに見えるエアコンでも、内部には想像以上の汚れが潜んでいることがあるのです。)?$/.test(copy)) return open+"こうした汚れは、嫌なニオイやカビ・細菌が繁殖しやすい環境の原因になります。特にドレンパンの汚れは、外からでは確認しにくく、内部の状態を詳しく確認するには分解が必要です。"+'</p>';
          if(tag==='p' && copy==='だからこそ、お客様からニオイを指摘されて初めて対応するのではなく、定期的にエアコン内部を点検し、汚れの状態を把握しておくことが大切です。') return open+"そのため、定期的にエアコンを点検し、汚れの状態を把握しておくことが大切です。"+'</p>';
          return block;
        });
      });
      cached = cached.replaceAll("衛生管理に一層気を配られて", "衛生管理により一層気を配られて");
      cached = cached.replace(/(?:日々の清掃だけでは手が|普段のお手入れでは手の|普段の掃除では手の|日常の清掃だけでは手が)届かない場所があります。/g, '日常清掃だけでは手が届かない場所があります。');
      cached = cached.replace(/<p\b[^>]*>フィルターや吹き出し口をきれいにしていても、その奥にある汚れまではなかなか確認できません。<\/p>\s*<p\b[^>]*>一見きれいに見えるエアコンでも、内部の衛生状態は外側からでは分からないものです。<\/p>/g, "<p>フィルターや吹き出し口をいくらきれいにしていても、エアコン内部に蓄積した汚れまで外からは確認できません。</p>");
      // Add the dental edition without changing the original four layouts.
      const dentalUi = function dentalViewer(){
  function init(){
    const source=document.getElementById('dm-hospital');
    if(!source||document.getElementById('dm-dental'))return;
    const norm=s=>(s||'').replace(/\s+/g,'').trim();
    const find=(root,sel,txt)=>Array.from(root.querySelectorAll(sel)).find(e=>norm(e.textContent)===norm(txt));
    const dental=source.cloneNode(true); dental.id='dm-dental'; dental.setAttribute('aria-label','歯科医院向けDM');
    const sheets=Array.from(dental.querySelectorAll('.sheet'));
    if(sheets.length!==7)return;
    const page1=sheets[0];
    const heading=find(page1,'h1,h2,div,p','患者様の健康と向き合う病院だからこそ、見えない場所の衛生管理まで。')||page1.querySelector('h1');
    if(!heading)return;
    heading.innerHTML='大切な患者様を迎える<br>空間だからこそ、<br>見えない場所の衛生管理まで。';
    const kicker=find(page1,'p,div,span','病院の衛生管理についてのご提案');
    if(kicker)kicker.textContent='歯科医院の衛生管理についてのご提案';
    const start=find(page1,'p','新型コロナ流行以降、病院では、衛生管理により一層気を配られていることと思います。');
    const lead=Array.from(page1.querySelectorAll('p')).find(p=>norm(p.textContent).includes('エアコン内部の汚れを取り除くためには、本体の分解が必要となり、専門的な知識や技術が求められます。'));
    if(!start||!lead||start.parentNode!==lead.parentNode)return;
    const intro=document.createElement('template');
    intro.innerHTML='<p>新型コロナ流行以降、歯科医院をはじめとする医療機関では、衛生管理により一層気を配られていることと思います。</p><p>日々の清掃はもちろんのこと、診療器具の消毒や滅菌など、患者様が安心して治療を受けられるよう、さまざまな対策を重ねているのではないでしょうか。</p><p>しかし、院内をどれだけきれいにしていても、日常清掃だけでは手が届かない場所があります。</p><p><strong><span class="body-emphasis">それが、エアコンの内部の汚れです。</span></strong></p><p>フィルターや吹き出し口をいくらきれいにしていても、エアコン内部に蓄積した汚れまで外からは確認できません。</p>';
    const originalProblem=find(page1,'h2,h3,h4,p',"問題は、日常清掃が不十分なことではありません。");
    const originalStaff=find(page1,'p','病院の職員の皆様は、日々、患者様が安心して過ごせるよう、丁寧な清掃や衛生管理に取り組まれていることと思います。');
    const problem=originalProblem?originalProblem.cloneNode(true):document.createElement('h2');
    if(!originalProblem)problem.className='section';
    problem.textContent='問題は、日常清掃が不十分なことではありません。';
    const staff=originalStaff?originalStaff.cloneNode(true):document.createElement('p');
    staff.textContent='歯科医院のスタッフの皆様は、日々、患者様が安心して治療を受けられるよう、丁寧な清掃や衛生管理に取り組まれていることと思います。';
    intro.content.append(problem,staff);
    start.before(intro.content);
    let node=start;while(node&&node!==lead){const next=node.nextSibling;node.remove();node=next;}
    const health=find(dental,'h2,h3','エアコン内部のカビや汚れが、健康に及ぼす影響とは？');
    const experience=find(dental,'h2,h3',"エアコン洗浄で、大切なのは洗う技術だけではありません。");
    if(!health||!experience)return;
    const healthSheet=health.closest('.sheet'),content=experience.parentElement;
    if(!healthSheet||!content)return;
    const air=document.createElement('template');
    air.innerHTML='<h2 class="'+health.className+'">歯科医院の空調設備に潜む、見えない衛生リスク</h2><p>歯科医院では、歯の切削による粉じんや、唾液・血液を含むエアロゾルなど、診療に伴ってさまざまな微細な粒子が発生します。</p><p>そのため、口腔外バキュームや空気清浄機の活用、定期的な換気など、院内の空気環境にも気を配られていることと思います。</p><p>こうした歯科医院特有の空気環境において、忘れてはならないのが、エアコンや換気設備そのものの衛生管理です。</p><p>2022年に米国のロマリンダ大学歯学部が行った研究では、歯科診療室の空調設備の排気口付近で、他の場所よりも多くの微生物が検出されたことが報告されています。</p><p>さらに、米国疾病予防管理センター（CDC）の医療施設向けガイドラインでは、エアコンや換気設備などの空調設備内部にホコリや水分が蓄積することで、微生物が増殖しやすい環境となり、カビや細菌の拡散リスクが高まることが指摘されています。</p><p><strong><span class="body-emphasis">院内の空気環境を整えるためのエアコンそのものが、カビや細菌の温床になってしまう可能性があるのです。</span></strong></p><p>診療に伴ってさまざまな微細な粒子が発生する歯科医院だからこそ、空気中の汚れへの対策だけでなく、エアコン内部の衛生状態にも目を向ける必要があるのではないでしょうか。</p>';
    // Give the expanded dental air-hygiene section its own A4 page.
    const airSheet=healthSheet.cloneNode(false);
    airSheet.removeAttribute('id');
    const airContent=health.parentElement.cloneNode(false);
    airContent.removeAttribute('id');
    airContent.appendChild(air.content);
    airSheet.appendChild(airContent);
    const airFooter=healthSheet.querySelector('footer');
    if(airFooter)airSheet.appendChild(airFooter.cloneNode(true));
    healthSheet.before(airSheet);
    const newSheet=healthSheet.cloneNode(false);
    const newContent=content.cloneNode(false);
    newSheet.appendChild(newContent);
    const oldFooter=healthSheet.querySelector('footer');
    if(oldFooter)newSheet.appendChild(oldFooter.cloneNode(true));
    let moving=experience;while(moving){const next=moving.nextSibling;newContent.appendChild(moving);moving=next;}
    const scheduling=Array.from(sheets[3].querySelectorAll('p')).filter(p=>/^(患者様の療養や診療業務に配慮し|(?:また、)?多数のエアコンを一度に洗浄することが難しい場合には)/.test(p.textContent.trim()));
    scheduling.forEach(p=>newContent.appendChild(p));
    healthSheet.after(newSheet);
    const reflowSheets=[airSheet,healthSheet,newSheet];
    const pairs=[
      ['私たちが洗浄してきた病院でも','私たちが洗浄してきた歯科医院でも'],
      ['病院のエアコン洗浄で、大切なのは洗う技術だけではありません。','エアコン洗浄で、大切なのは洗う技術だけではありません。'],
      ['複数のエアコンを一度に洗浄するには、一般的な洗浄とは異なる技術と施工体制が必要です。','診療室や待合室など、設置場所や機種に合わせた技術と施工体制が必要です。'],
      ['多くの台数を短期間で洗浄するには、人員確保と工程管理も欠かせません。','診療への影響を抑えるための工程管理も欠かせません。'],
      ['患者様の療養や診療業務に配慮し、休日や業務時間外の洗浄も可能です。','診療への影響を考慮し、休診日や診療時間外の洗浄も可能です。'],
      ["また、多数のエアコンを一度に洗浄することが難しい場合には、時期を分けた施工も承っております。",'また、複数のエアコンを一度に洗浄することが難しい場合には、時期を分けた施工も承っております。'],
      ["病院には、呼吸器疾患や持病のある方、治療などによって免疫機能が低下している方など、さまざまな健康状態の患者様がいらっしゃいます。",'歯科医院には、呼吸器疾患や持病のある方、免疫機能が低下している方など、さまざまな健康状態の患者様が来院されます。'],
      ['しかし、病院は患者様が診察や治療を受ける大切な場所だからこそ、エアコン内部の衛生状態にも気を配る必要があるのではないでしょうか。','患者様が安心して治療を受けられる空間づくりの一環として、エアコン内部の衛生状態にも気を配りたいものです。'],
      ['初めての業者に院内の多くのエアコンを任せるのは、不安もあると思います。','初めての業者に院内のエアコンを任せるのは、不安もあると思います。'],
      ['病院の維持管理の負担を減らし、患者様や職員の皆様にも気持ちよく過ごしていただくこと。','医院の維持管理の負担を減らし、患者様やスタッフの皆様にも気持ちよく過ごしていただくこと。'],
      ['病院にも、そこで過ごす皆様にも喜んでいただける。そんなエアコン洗浄の計画を、病院の皆様と一緒に考えていきたいと思っています。','歯科医院にも、そこで過ごす皆様にも喜んでいただける。そんなエアコン洗浄の計画を、医院の皆様と一緒に考えていきたいと思っています。'],
      ['病院様','歯科医院様'],['職員の皆様','スタッフの皆様']
    ];
    const walk=document.createTreeWalker(dental,NodeFilter.SHOW_TEXT);let t;
    while(t=walk.nextNode()){for(const [from,to] of pairs)t.nodeValue=t.nodeValue.split(from).join(to);}
    // Reuse the hotel's complete sticker section and image, adapting only audience wording.
    const hotel=document.getElementById('dm-hotel');
    const stickerHeading=hotel&&find(hotel,'h2,h3','エアコン内部の洗浄履歴を、お客様にも見える形に。');
    const stickerEnd=hotel&&find(hotel,'p','客室の雰囲気を損なわない、シンプルで落ち着いたデザインを使用しています。');
    if(stickerHeading&&stickerEnd&&stickerHeading.parentElement===stickerEnd.parentElement){
      const stickerSheet=newSheet.cloneNode(false);
      stickerSheet.removeAttribute('id');
      const stickerContent=newContent.cloneNode(false);
      stickerContent.removeAttribute('id');
      const range=document.createRange();
      range.setStartBefore(stickerHeading);
      range.setEndAfter(stickerEnd);
      stickerContent.appendChild(range.cloneContents());
      const stickerPairs=[
        ['エアコン内部の洗浄履歴を、お客様にも見える形に。','エアコン内部の洗浄履歴を、患者様にも見える形に。'],
        ['ホテルの衛生管理への取り組みをお客様にも','歯科医院の衛生管理への取り組みを患者様にも'],
        ['客室のエアコンに貼付し','院内のエアコンに貼付し'],
        ['宿泊されるお客様にも','患者様にも'],
        ['客室の雰囲気','院内の雰囲気']
      ];
      const stickerWalk=document.createTreeWalker(stickerContent,NodeFilter.SHOW_TEXT);
      let stickerText;
      while(stickerText=stickerWalk.nextNode()){for(const [a,b] of stickerPairs)stickerText.nodeValue=stickerText.nodeValue.split(a).join(b);}
      stickerSheet.appendChild(stickerContent);
      const stickerFooter=newSheet.querySelector('footer');
      if(stickerFooter)stickerSheet.appendChild(stickerFooter.cloneNode(true));
      newSheet.after(stickerSheet);
      reflowSheets.push(stickerSheet);
    }
    let allSheets=[];
    function renumberDental(){
      allSheets=Array.from(dental.querySelectorAll('.sheet'));
      allSheets.forEach((s,i)=>{const number=Array.from(s.querySelectorAll('footer span')).find(e=>/^\d{2}\s*\/\s*\d{2}$/.test(e.textContent.trim()));if(number)number.textContent=String(i+1).padStart(2,'0')+' / '+String(allSheets.length).padStart(2,'0');});
    }
    renumberDental();
    // Pack the four adjacent text sections at paragraph boundaries; preserve all other pages.
    // Continue into the optional virus/mold treatments instead of forcing a new page.
    const treatmentHeading=find(dental,'h2,h3','目に見える汚れだけでなく、ウイルスやカビへの対策も。');
    const treatmentSheet=treatmentHeading?.closest('.sheet');
    if(treatmentSheet&&treatmentSheet.previousElementSibling===reflowSheets[reflowSheets.length-1]&&!reflowSheets.includes(treatmentSheet)){
      reflowSheets.push(treatmentSheet);
    }
    const originalBlocks=reflowSheets.flatMap(s=>Array.from(s.querySelector('.content').children));
    const blockGroups=[];
    for(let i=0;i<originalBlocks.length;i++){
      const el=originalBlocks[i], group=[el];
      if(/^H[234]$/.test(el.tagName)&&originalBlocks[i+1]){
        group.push(originalBlocks[++i]);
        if(originalBlocks[i+1]?.matches('figure.hotel-sticker'))group.push(originalBlocks[++i]);
      }
      blockGroups.push(group);
    }
    const pageTemplate=airSheet.cloneNode(false),bodyTemplate=airContent.cloneNode(false),footerTemplate=airFooter?.cloneNode(true);
    let packedPages=reflowSheets.slice(), packing=false;
    function packDental(){
      if(packing||!footerTemplate||!dental.isConnected||!blockGroups.length)return;
      packing=true;
      const measure=dental.cloneNode(false);
      measure.removeAttribute('id');measure.setAttribute('aria-hidden','true');
      for(const [k,v] of Object.entries({display:'block',position:'fixed',left:'-10000px',top:'0',width:'210mm',maxWidth:'none',minWidth:'210mm',margin:'0',padding:'0',visibility:'hidden',overflow:'visible',pointerEvents:'none',zoom:'1',transform:'none'}))measure.style.setProperty(k.replace(/[A-Z]/g,m=>'-'+m.toLowerCase()),v,'important');
      document.body.appendChild(measure);
      const planned=[];
      try{
        const test=pageTemplate.cloneNode(false),body=bodyTemplate.cloneNode(false),footer=footerTemplate.cloneNode(true);
        for(const [k,v] of Object.entries({boxSizing:'border-box',display:'flex',flexDirection:'column',width:'210mm',minWidth:'210mm',maxWidth:'210mm',height:'297mm',minHeight:'297mm',maxHeight:'297mm',margin:'0',position:'relative',overflow:'visible',zoom:'1',transform:'none'}))test.style.setProperty(k.replace(/[A-Z]/g,m=>'-'+m.toLowerCase()),v,'important');
        test.append(body,footer);measure.append(test);
        const pageRect=test.getBoundingClientRect(),style=getComputedStyle(test);
        const footerRect=footer.getBoundingClientRect();
        const footerMargin=parseFloat(getComputedStyle(footer).marginTop)||0;
        const reserve=12;
        const limit=Math.min(pageRect.bottom-(parseFloat(style.paddingBottom)||0)-footerRect.height-Math.max(footerMargin,0),footerRect.top)-reserve;
        if(!pageRect.height||!footerRect.height||limit<=body.getBoundingClientRect().top)return;
        let current=[];
        for(const group of blockGroups){
          const copies=group.map(el=>el.cloneNode(true));
          body.append(...copies);
          const last=copies[copies.length-1];
          const bottom=Math.max(...Array.from(body.children).map(el=>el.getBoundingClientRect().bottom))+(parseFloat(getComputedStyle(last).marginBottom)||0);
          if(bottom>limit&&current.length){
            planned.push(current);current=[];
            body.replaceChildren(...copies);
          }
          current.push(...group);
        }
        if(current.length)planned.push(current);
        if(!planned.length||planned.length>blockGroups.length)return;
        const marker=packedPages[0];
        if(!marker?.parentElement)return;
        const replacement=planned.map(group=>{
          const page=pageTemplate.cloneNode(false),content=bodyTemplate.cloneNode(false);
          content.append(...group);page.append(content,footerTemplate.cloneNode(true));
          marker.before(page);return page;
        });
        packedPages.forEach(s=>s.remove());packedPages=replacement;
        renumberDental();
      }finally{measure.remove();packing=false;}
    }
    const hospitalButton=Array.from(document.querySelectorAll('button')).find(b=>norm(b.textContent)==='中小規模病院');
    if(!hospitalButton)return;
    const btn=hospitalButton.cloneNode(false);
    for(const attr of Array.from(btn.attributes)){if(attr.name!=='class'&&attr.name!=='style')btn.removeAttribute(attr.name);}
    btn.type='button';btn.id='dm-dental-button';btn.textContent='歯科医院';btn.setAttribute('aria-pressed','false');
    btn.classList.remove('active','is-active','selected','is-selected');
    source.after(dental);hospitalButton.after(btn);
    const root=document.documentElement;
    const existingButtons=Array.from(document.querySelectorAll('button')).filter(b=>b!==btn&&['保育園','老人ホーム','ホテル','中小規模病院'].includes(norm(b.textContent)));
    const buttonStyles=existingButtons.map(b=>{const s=getComputedStyle(b);return {bg:s.backgroundColor,fg:s.color,border:s.borderColor,shadow:s.boxShadow};});
    const signature=s=>JSON.stringify(s);
    const groups=new Map();
    for(const s of buttonStyles){const k=signature(s);groups.set(k,(groups.get(k)||0)+1);}
    const inactive=buttonStyles.slice().sort((a,b)=>groups.get(signature(b))-groups.get(signature(a)))[0]||{bg:'#fff',fg:'#20394b',border:'#cbd5df',shadow:'none'};
    const active=buttonStyles.find(s=>signature(s)!==signature(inactive))||{bg:'#20394b',fg:'#fff',border:'#20394b',shadow:'none'};
    for(const b of existingButtons)b.classList.add('dm-existing-industry-button');
    for(const [key,s] of [['inactive',inactive],['active',active]]){for(const [k,v] of Object.entries(s))root.style.setProperty('--dm-tab-'+key+'-'+k,v);}

    const count=()=>Array.from(document.querySelectorAll('body *')).find(e=>e.children.length===0&&/^全\s*\d+\s*ページ$/.test(e.textContent.trim()));
    const refreshDentalCount=()=>{const c=count();if(c&&root.classList.contains('dm-dental-active'))c.textContent='全'+allSheets.length+'ページ';};
    const repackDental=()=>{packDental();refreshDentalCount();};
    const selectDental=()=>{root.classList.add('dm-dental-active');btn.setAttribute('aria-pressed','true');repackDental();document.title='空間衛生社 DM｜歯科医院';};
    if(document.fonts)document.fonts.ready.then(repackDental);
    for(const image of originalBlocks.flatMap(el=>Array.from(el.querySelectorAll('img')))){if(!image.complete)image.addEventListener('load',repackDental,{once:true});}
    window.addEventListener('beforeprint',()=>{if(root.classList.contains('dm-dental-active'))repackDental();});
    const clearDental=()=>{if(!root.classList.contains('dm-dental-active'))return;root.classList.remove('dm-dental-active');btn.setAttribute('aria-pressed','false');const c=count();if(c)c.textContent='全7ページ';};
    btn.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();if(location.hash!=='#dental')history.replaceState(null,'','#dental');selectDental();window.scrollTo(0,0);});
    document.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&b!==btn&&['保育園','老人ホーム','ホテル','中小規模病院'].includes(norm(b.textContent))){clearDental();if(location.hash==='#dental')history.replaceState(null,'','#'+({'保育園':'hoikuen','老人ホーム':'elder','ホテル':'hotel','中小規模病院':'hospital'}[norm(b.textContent)]));}},true);
    window.addEventListener('hashchange',()=>{if(location.hash==='#dental')selectDental();else clearDental();});
    if(location.hash==='#dental')selectDental();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
};
      cached = cached.replace('</head>', '<style id="dm-dental-viewer">#dm-dental{display:none!important}html.dm-dental-active .dm-document:not(#dm-dental),html.dm-dental-active main[id^="dm-"]:not(#dm-dental){display:none!important}html.dm-dental-active #dm-dental{display:block!important}#dm-dental-button,html.dm-dental-active .dm-existing-industry-button{background:var(--dm-tab-inactive-bg,#fff)!important;color:var(--dm-tab-inactive-fg,#20394b)!important;border-color:var(--dm-tab-inactive-border,#cbd5df)!important;box-shadow:var(--dm-tab-inactive-shadow,none)!important}html.dm-dental-active #dm-dental-button{background:var(--dm-tab-active-bg,#20394b)!important;color:var(--dm-tab-active-fg,#fff)!important;border-color:var(--dm-tab-active-border,#20394b)!important;box-shadow:var(--dm-tab-active-shadow,none)!important}#dm-dental .sheet{break-inside:avoid}</style></head>').replace('</body>', '<script>('+dentalUi.toString()+')();</script></body>');
      // Factory and office editions: reuse the approved seven-sheet hospital template,
      // retaining shared photos, offers, reports and application details.
      const workplaceUi = function workplaceViewer(){
        function init(){
          const source=document.getElementById('dm-hospital');
          const hospitalButton=Array.from(document.querySelectorAll('button')).find(b=>b.textContent.trim()==='中小規模病院');
          if(!source||!hospitalButton||document.getElementById('dm-factory'))return;
          const norm=s=>(s||'').replace(/\s+/g,'').trim();
          const settings={
            factory:{
              label:'工場',address:'工場内',heading:'良い製品を生み出す<br>大切な職場環境だからこそ、<br>見えない場所の衛生管理まで。',
              kicker:'工場の空調設備管理についてのご提案',
              intro:[
                '新型コロナ流行以降、多くの企業では、職場の衛生管理により一層気を配られていることと思います。',
                '日々の清掃はもちろんのこと、従業員の皆様が安心して働ける環境を維持するために、さまざまな工夫をされているのではないでしょうか。'
              ],
              staff:'工場の清掃を担当される方も、従業員の皆様が気持ちよく働けるよう、日頃から職場環境の整備に取り組まれていることと思います。',
              healthHeading:'エアコン内部のカビや汚れが、健康に及ぼす影響とは？',
              health:[
                'ここで注目したいのが、室内のカビと健康との関係です。',
                '世界保健機関（WHO）では、湿気やカビのある室内環境と、呼吸器症状・アレルギー・喘息の悪化との関連が報告されています。',
                '具体的な症状として挙げられるのは、せきや鼻づまり、喉の不快感、喘息の悪化などです。',
                'さらに、製品評価技術基盤機構（NITE）も、エアコン内部に繁殖したカビが、運転時に室内空気の汚染源になり得ると指摘しています。',
                'もちろん、エアコン内部にカビがあるからといって、必ず健康被害が起きるわけではありません。',
                'しかし、工場は従業員の皆様が一日の多くの時間を過ごす職場です。',
                'エアコンからの嫌なニオイや空気中の汚れにも気を配り、従業員の皆様が快適に働ける環境を整えることも大切ではないでしょうか。'
              ],
              equipmentHeading:'エアコン内部の汚れによる影響は、衛生面だけではありません。',
              equipment:[
                '製造現場では、製品へのホコリや異物の付着を防ぐため、日々、さまざまな対策を講じられていることと思います。',
                'しかし、エアコン内部に蓄積したホコリなどの汚れが、運転時に風とともに室内へ飛散することもあります。',
                '長年洗浄せずに使用していると、ドレンパンに汚れが詰まり、排水できなくなった水がエアコンから流れ落ちてくることもあります。',
                'さらに、熱交換器の隙間に汚れが詰まると、冷暖房の効率が低下し、余計な電気代がかかる原因にもなります。',
                '衛生管理や製品の品質管理に加え、設備の予防保全という視点からも、定期的にエアコン内部の状態を確認し、必要に応じて洗浄することが大切です。'
              ],
              schedule:'生産ラインや作業場の稼働状況に配慮し、休日や操業時間外の洗浄も可能です。',
              report:'実際の汚れに応じて洗浄計画を立てることで、無駄な費用を抑えながら、空調設備の維持管理にも役立てられます。',
              trial:'まずは代表的な1台で、洗浄品質やスタッフの対応、操業への配慮などを実感していただければと思います。',
              closing:['私たちが大切にしているのは、ただエアコンをきれいにすることだけではなく、その先にある働きやすい作業環境づくりです。','設備管理の負担を減らし、従業員の皆様にも快適に働いていただくこと。','工場の稼働状況や設備の状態に合わせたエアコン洗浄の計画を、設備管理のご担当者様と一緒に考えていきたいと思っています。']
            },
            office:{
              label:'オフィス',address:'オフィス内',heading:'従業員が毎日を過ごす<br>大切な空間だからこそ、<br>見えない場所の衛生管理まで。',
              kicker:'オフィスの衛生管理についてのご提案',
              intro:[
                '新型コロナ流行以降、多くの企業では、職場の衛生管理により一層気を配られていることと思います。',
                '日々の清掃はもちろんのこと、従業員の皆様が安心して働ける環境を維持するために、さまざまな工夫をされているのではないでしょうか。'
              ],
              staff:'オフィスの清掃を担当される方も、従業員の皆様が気持ちよく働けるよう、日頃から職場環境の整備に取り組まれていることと思います。',
              healthHeading:'エアコン内部のカビや汚れが、健康に及ぼす影響とは？',
              health:[
                'ここで注目したいのが、室内のカビと健康との関係です。',
                '世界保健機関（WHO）では、湿気やカビのある室内環境と、呼吸器症状・アレルギー・喘息の悪化との関連が報告されています。',
                '具体的な症状として挙げられるのは、せきや鼻づまり、喉の不快感、喘息の悪化などです。',
                'さらに、製品評価技術基盤機構（NITE）も、エアコン内部に繁殖したカビが、運転時に室内空気の汚染源になり得ると指摘しています。',
                'もちろん、エアコン内部にカビがあるからといって、必ず健康被害が起きるわけではありません。',
                'しかし、オフィスは従業員の皆様が一日の多くの時間を過ごす職場です。',
                '目に見える場所を清潔に保つだけでなく、普段は見えないエアコン内部の衛生状態にも気を配ることが、快適な職場環境づくりにつながるのではないでしょうか。'
              ],
              equipmentHeading:'エアコン内部の汚れによる影響は、衛生面だけではありません。',
              equipment:[
                'オフィスでは、従業員の皆様が快適に働けるよう、季節を問わずエアコンを長時間使用されていることと思います。',
                'しかし、使用を重ねるうちに内部にはホコリやカビなどの汚れが蓄積し、嫌なニオイが発生することもあります。',
                '熱交換器の隙間に汚れが詰まれば、冷暖房の効率が低下し、余計な電気代がかかってしまうのです。',
                '長年洗浄せずに使用していると、ドレンパンに汚れが詰まり、排水できなくなった水がエアコンから流れ落ちてくることもあります。',
                '快適な職場環境の維持だけでなく、設備の予防保全という視点からも、定期的に内部の状態を確認し、必要に応じて洗浄することが大切です。'
              ],
              schedule:'日々の業務への影響をできる限り抑えるため、休日や業務時間外の洗浄も可能です。',
              report:'実際の汚れに応じて洗浄計画を立てることで、無駄な費用を抑えながら、オフィスの空調設備の維持管理にも役立てられます。',
              trial:'まずは代表的な1台で、洗浄品質やスタッフの対応、業務への配慮などを実感していただければと思います。',
              closing:['私たちが大切にしているのは、ただエアコンをきれいにすることだけではなく、その先にある快適な職場環境づくりです。','空調設備の維持管理の負担を減らし、従業員の皆様にも気持ちよく働いていただくこと。','オフィスの利用状況や設備の状態に合わせたエアコン洗浄の計画を、ご担当者様と一緒に考えていきたいと思っています。']
            }
          };
          settings.restaurant={
            label:'飲食店',address:'店内',heading:'毎日の営業を支える<br>大切な空間だからこそ、<br>見えない場所の衛生管理まで。',
            kicker:'飲食店の空調設備管理についてのご提案',
            intro:[
              '飲食店では、お客様に安心してお食事を楽しんでいただけるよう、日々、店内の清掃や衛生管理に取り組まれていることと思います。',
              '客席やテーブルの清掃はもちろんのこと、食品を扱う厨房では、衛生管理にも細心の注意を払われているのではないでしょうか。'
            ],
            staff:'日頃から、清潔で快適なお店づくりに取り組まれていることと思います。',
            healthHeading:'エアコン内部の油汚れが、余計な電気代につながっていませんか？',
            health:[
              '飲食店では、快適な環境を維持するため、毎日のようにエアコンを使用されていることと思います。',
              'しかし、エアコン内部のアルミフィンに油汚れやホコリが蓄積すると、空気の通りが悪くなり、熱交換効率も低下します。',
              'その結果、室内を設定温度まで冷やしたり暖めたりするために、余計な電力を消費する原因となるのです。',
              '毎日使用する設備だからこそ、わずかな効率の低下でも、長期的には電気代の負担につながります。'
            ],
            equipmentHeading:'長期間放置した油汚れは、エアコンの寿命にも影響します。',
            equipment:[
              'エアコン内部に付着した油汚れは、時間の経過とともに固着し、通常の洗浄では取り除くことが難しくなる場合があります。',
              'また、油分の多い環境では、熱交換器などの部品が劣化するおそれもあります。',
              '一度腐食してしまった部品は、洗浄しても元の状態には戻りません。',
              '大切な設備を少しでも長く使用するためにも、汚れが深刻になる前に、定期的に内部の状態を確認しておくことが大切です。'
            ],
            schedule:'日々の営業への影響をできる限り抑えるため、定休日や営業時間外の洗浄も可能です。',
            report:'実際の汚れに応じて洗浄計画を立てることで、無駄な費用を抑えながら、店舗の空調設備の維持管理にも役立てられます。',
            trial:'まずは代表的な1台で、洗浄品質やスタッフの対応、営業への配慮などを実感していただければと思います。',
            closing:['私たちが大切にしているのは、ただエアコンをきれいにすることだけではなく、その先にある清潔で快適なお店づくりです。','空調設備の維持管理の負担を減らし、お客様にもスタッフの皆様にも気持ちよく過ごしていただくこと。','お店の営業状況や設備の状態に合わせたエアコン洗浄の計画を、ご担当者様と一緒に考えていきたいと思っています。']
          };
          const documents={},buttons={};
          for(const [key,s] of Object.entries(settings)){
            const dm=source.cloneNode(true);dm.id='dm-'+key;dm.setAttribute('aria-label',s.label+'向けDM');
            const first=dm.querySelector('.sheet');
            if(!first)continue;
            const heading=Array.from(first.querySelectorAll('h1,h2,div,p')).find(el=>norm(el.textContent)==='患者様の健康と向き合う病院だからこそ、見えない場所の衛生管理まで。')||first.querySelector('h1');
            const kicker=Array.from(first.querySelectorAll('p,div,span')).find(el=>norm(el.textContent)==='病院の衛生管理についてのご提案');
            if(!heading)continue;
            heading.innerHTML=s.heading;if(kicker)kicker.textContent=s.kicker;
            const ps=Array.from(first.querySelectorAll('p'));
            const start=ps.find(el=>norm(el.textContent).startsWith('新型コロナ流行以降、病院では'));
            const second=ps.find(el=>norm(el.textContent).startsWith('日々の清掃はもちろんのこと、手指消毒や換気'));
            if(!start||!second)continue;
            start.textContent=s.intro[0];second.textContent=s.intro[1];
            const health=Array.from(dm.querySelectorAll('h2,h3')).find(el=>norm(el.textContent)==='エアコン内部のカビや汚れが、健康に及ぼす影響とは？');
            const experience=Array.from(dm.querySelectorAll('h2,h3')).find(el=>norm(el.textContent)==='エアコン洗浄で、大切なのは洗う技術だけではありません。');
            if(!health||!experience||health.parentElement!==experience.parentElement)continue;
            health.textContent=s.healthHeading;
            let node=health.nextSibling;
            while(node&&node!==experience){const next=node.nextSibling;node.remove();node=next;}
            for(const copy of s.health){const p=document.createElement('p');p.textContent=copy;experience.before(p);}
            if(s.equipment){
              const original=health.closest('.sheet');
              const content=health.parentElement;
              const footer=original?.querySelector('footer');
              if(!original||!footer||!content)continue;
              const page=original.cloneNode(false);
              page.removeAttribute('id');
              const body=content.cloneNode(false);
              body.removeAttribute('id');
              const title=health.cloneNode(false);
              title.textContent=s.equipmentHeading;
              body.append(title);
              for(let i=0;i<s.equipment.length;i++){
                const p=document.createElement('p');
                p.textContent=s.equipment[i];
                body.append(p);
              }
              const experiencePage=original.cloneNode(false);
              experiencePage.removeAttribute('id');
              const experienceBody=content.cloneNode(false);
              experienceBody.removeAttribute('id');
              let moving=experience;
              while(moving){const next=moving.nextSibling;experienceBody.append(moving);moving=next;}
              page.append(body,footer.cloneNode(true));
              experiencePage.append(experienceBody,footer.cloneNode(true));
              original.after(page,experiencePage);
              // The first two scheduling paragraphs belong with the experience section.
              const nextSheet=experiencePage.nextElementSibling;
              if(nextSheet){
                for(const p of Array.from(nextSheet.querySelectorAll('p'))){
                  const t=norm(p.textContent);
                  if(t.startsWith('患者様の療養や診療業務に配慮し')||t.startsWith('また、多数のエアコンを一度に洗浄することが難しい場合には'))experienceBody.append(p);
                }
              }
            }
            for(const p of dm.querySelectorAll('p')){
              const t=norm(p.textContent);
              if(t.startsWith('病院の職員の皆様は、日々、'))p.textContent=s.staff;
              else if(t.startsWith('実際に、私たちが洗浄してきた病院でも'))p.textContent='実際に、私たちが洗浄してきた施設でも、エアコン内部に想像以上の汚れが蓄積しているケースを数多く目にしてきました。';
              else if(t.startsWith('患者様の療養や診療業務に配慮し'))p.textContent=s.schedule;
              else if(t.startsWith('実際の汚れに応じ')&&t.includes('院内の快適さ'))p.textContent=s.report;
              else if(t.startsWith('まずは代表的な1台で、洗浄品質'))p.textContent=s.trial;
              else if(t.startsWith('私たちが大切にしているのは、ただエアコン'))p.textContent=s.closing[0];
              else if(t.startsWith('病院の維持管理の負担を減らし'))p.textContent=s.closing[1];
              else if(t.startsWith('病院にも、そこで過ごす皆様にも'))p.textContent=s.closing[2];
            }
            // Adapt the remaining audience-specific offer and trial wording, not the shared claims.
            const pairs=[
              ['「当院では定期的に洗浄しているから大丈夫」','「当社では定期的に洗浄しているから大丈夫」'],
              ['病院様','企業様'],['院内の多くのエアコン',s.address+'の多くのエアコン'],
              ['院内',s.address],['患者様や職員の皆様','従業員の皆様'],
              ['患者様','従業員の皆様'],['診療への配慮','業務への配慮']
            ];
            const walk=document.createTreeWalker(dm,NodeFilter.SHOW_TEXT);let t;
            while(t=walk.nextNode()){for(const [from,to] of pairs)t.nodeValue=t.nodeValue.split(from).join(to);}
            const oldHeading=Array.from(dm.querySelectorAll('h2,h3')).find(el=>norm(el.textContent).startsWith('すでに定期的なエアコン洗浄を実施されている'));
            if(oldHeading)oldHeading.textContent='すでに定期的なエアコン洗浄を実施されている企業様へ';
            if(key==='factory'){
              // Adjust only the factory edition's shared paragraphs where the
              // sentence endings would otherwise repeat three or more times.
              const tweaks=[
                ['しかし、どれだけ丁寧にお手入れしていても、日常清掃だけでは手が届かない場所があります。','しかし、どれだけ丁寧に清掃していても、日常清掃だけでは手が届かない場所があります。'],
                ['多くの台数を短期間で洗浄するには、人員確保と工程管理も欠かせません。','多くの台数を短期間で洗浄するには、人員確保と工程管理も重要です。'],
                ['こうした経験を生かし、施設ごとの運営状況に合わせた柔軟な施工にも力を入れています。','こうした経験を生かし、工場ごとの稼働状況に合わせた柔軟な施工をご提案いたします。'],
                ['また、多数のエアコンを一度に洗浄することが難しい場合には、時期を分けた施工も承っております。','一度に多数のエアコンを洗浄することが難しい場合は、時期を分けた施工にも対応可能です。'],
                ['通常洗浄に加え、3つの追加サービスをご用意しています。','通常洗浄に加え、3つの追加サービスをご利用いただけます。'],
                ['長年使用したエアコンには、通常洗浄では落ちにくいカビ状の汚れが残ることがあります。','長年使用したエアコンには、通常洗浄では落ちにくいカビ状の汚れが残っている場合も少なくありません。'],
                ['カビや細菌の再繁殖を抑えることで、清潔な状態を長く維持し、カビ由来の嫌なニオイの抑制も期待できます。','カビや細菌の再繁殖を抑え、清潔な状態の維持やカビ由来の嫌なニオイの抑制につなげるための施工です。'],
                ['写真と汚れの評価を一覧で確認できるため、優先的に洗浄すべきエアコンと、今回は見送るエアコンの判断が可能です。','写真と汚れの評価を一覧にすることで、優先的に洗浄すべきエアコンと、今回は見送るエアコンを判断できます。'],
                ['また、除菌やカビ対策などの追加サービスもご用意しており、施工前後の写真付き報告書は無料でお渡ししています。','除菌やカビ対策などの追加サービスもご用意しています。施工前後の写真付き報告書は無料です。'],
                ['毎月先着5社様限定','毎月先着5社限定']
              ];
              const w=document.createTreeWalker(dm,NodeFilter.SHOW_TEXT);let n;
              while(n=w.nextNode()){for(const [from,to] of tweaks)n.nodeValue=n.nodeValue.split(from).join(to);}
              // Retain the existing inspection photo captions, with a short
              // factory-specific emphasis on leakage rather than repeating it.
              for(const p of dm.querySelectorAll('p')){
                if(norm(p.textContent).startsWith('こうした汚れは、嫌なニオイやカビ・細菌が繁殖しやすい環境の原因になります。')){
                  p.textContent='こうした汚れは、嫌なニオイの原因になるほか、カビや細菌が繁殖しやすい環境にもつながります。特にドレンパンの汚れは、外からでは確認しにくい箇所の一つです。';
                }
              }
            }
            if(key==='office'){
              const tweaks=[
                ['しかし、どれだけ丁寧にお手入れしていても、日常清掃だけでは手が届かない場所があります。','しかし、どれだけ丁寧に清掃していても、日常清掃だけでは手が届かない場所があります。'],
                ['多くの台数を短期間で洗浄するには、人員確保と工程管理も欠かせません。','多くの台数を短期間で洗浄するには、人員確保と工程管理も重要です。'],
                ['こうした経験を生かし、施設ごとの運営状況に合わせた柔軟な施工にも力を入れています。','こうした経験を生かし、オフィスごとの利用状況に合わせた柔軟な施工にも力を入れています。'],
                ['また、多数のエアコンを一度に洗浄することが難しい場合には、時期を分けた施工も承っております。','一度に複数のエアコンを洗浄することが難しい場合は、フロアや部署ごとに時期を分けた施工にも対応しております。'],
                ['通常洗浄に加え、3つの追加サービスをご用意しています。','通常洗浄に加え、3つの追加サービスをご利用いただけます。'],
                ['新型コロナウイルス、インフルエンザウイルス、ノロウイルスなどへの有効性が確認された、米国環境保護庁（EPA）登録の除菌剤を採用しています。','採用しているのは、新型コロナウイルス、インフルエンザウイルス、ノロウイルスなどへの有効性が確認された、米国環境保護庁（EPA）登録の除菌剤です。'],
                ['長年使用したエアコンには、通常洗浄では落ちにくいカビ状の汚れが残ることがあります。','長年使用したエアコンには、通常洗浄では落ちにくいカビ状の汚れが残っている場合も少なくありません。'],
                ['カビや細菌の再繁殖を抑えることで、清潔な状態を長く維持し、カビ由来の嫌なニオイの抑制も期待できます。','カビや細菌の再繁殖を抑え、清潔な状態の維持やカビ由来の嫌なニオイの抑制につなげるための施工です。'],
                ['また、除菌やカビ対策などの追加サービスもご用意しており、施工前後の写真付き報告書は無料でお渡ししています。','除菌やカビ対策などの追加サービスもご用意しています。施工前後の写真付き報告書は無料です。'],
                ['無料点検のみのご利用も可能ですので、この機会にぜひご活用ください。','無料点検のみのご利用も可能ですので、この機会にぜひご活用ください。']
              ];
              const w=document.createTreeWalker(dm,NodeFilter.SHOW_TEXT);let n;
              while(n=w.nextNode()){for(const [from,to] of tweaks)n.nodeValue=n.nodeValue.split(from).join(to);}
            }
            if(key==='restaurant'){
              const introTemplate=document.createElement('template');
              introTemplate.innerHTML='<p>'+s.intro[0]+'</p><p>'+s.intro[1]+'</p><p>しかし、どれだけ丁寧に清掃していても、日常清掃だけでは手が届かない場所があります。</p><p><strong><span class="body-emphasis">それが、エアコンの内部です。</span></strong></p><p>飲食店のエアコン内部には、ホコリやカビだけでなく、調理の際に発生する油分も蓄積していきます。</p><p>こうした油汚れは、決して油を多く使用する飲食店だけの問題ではありません。</p><h2 class="section">問題は、日常の清掃が不十分なことではありません。</h2><p>エアコン内部の汚れを取り除くには、部品を分解する必要があり、専門的な知識や技術が求められます。</p><p>しかし、飲食店のエアコン内部に蓄積した汚れは、衛生面だけでなく、電気代の増加や水漏れなど、店舗運営にも影響を及ぼすことがあります。</p>';
              const lead=Array.from(first.querySelectorAll('p')).find(p=>norm(p.textContent).includes('エアコン内部の汚れを取り除くためには、本体の分解が必要となり、専門的な知識や技術が求められます。'));
              if(lead&&start.parentNode===lead.parentNode){
                start.before(introTemplate.content);
                let current=start;
                while(current){const next=current.nextSibling;current.remove();if(current===lead)break;current=next;}
              }else{
                start.before(introTemplate.content);start.remove();second.remove();
              }
              const photoSheet=dm.querySelector('.sheet.photo-explanation-sheet')||dm.querySelectorAll('.sheet')[1];
              const photoContent=photoSheet?.querySelector('.content');
              const photoMarkup="<p><strong style=\"font-weight:700!important;text-decoration:underline!important;text-underline-offset:3px\">以下は、とある厨房で私たちが実際にエアコン洗浄を行った際の写真です。</strong></p><p>油汚れだけでなく、ホコリやカビ状の汚れ、ヘドロ状の汚れなどが大量に蓄積し、非常に不衛生な状態となっていました。</p><section class=\"restaurant-photo\"><figure><div class=\"restaurant-rotated\"><img width=\"637\" height=\"850\" alt=\"厨房のドレンパンのヘドロ状の汚れ\" src=\"/dm/short-assets/restaurant-drain-pan-20261203.jpg\"></div></figure><div><h3>ドレンパン（結露水の受け皿）</h3><p>エアコン内部で発生した結露水を受け止める部品です。写真のように大量のヘドロ状の汚れが蓄積すると、カビや細菌が繁殖しやすくなり、非常に不衛生な状態となります。</p><p>さらに、排水経路が詰まると、水があふれ出して水漏れにつながるおそれもあります。</p></div></section><section class=\"restaurant-photo reverse\"><figure><div class=\"restaurant-rotated\"><img width=\"637\" height=\"850\" alt=\"厨房のアルミフィンの複合汚れ\" src=\"/dm/short-assets/restaurant-fin-20261203.jpg\"></div></figure><div><h3>アルミフィン（熱交換器）</h3><p>熱交換器には、油汚れやホコリ、カビ状の汚れ、ヘドロ状の汚れが幾重にも付着し、非常に不衛生な状態となっていました。本来、室内の空気を冷やしたり暖めたりするための部品ですが、これほど汚れが蓄積すると、衛生面だけでなく、冷暖房効率にも影響を及ぼします。</p></div></section>";
              if(photoContent&&photoSheet!==first&&photoSheet!==health.closest('.sheet'))photoContent.innerHTML=photoMarkup;
              else {
                const extra=health.closest('.sheet').cloneNode(false),body=health.parentElement.cloneNode(false);
                body.innerHTML=photoMarkup;extra.append(body,health.closest('.sheet').querySelector('footer').cloneNode(true));health.closest('.sheet').before(extra);
              }
              // Retain only the two kitchen photographs in this restaurant edition.
              const photoIntroText='実際に、私たちが洗浄してきた施設でも、エアコン内部に想像以上の汚れが蓄積しているケースを数多く目にしてきました。';
              const touchedSheets=new Set();
              const removePhotoBlock=el=>{const sheet=el.closest('.sheet');if(sheet)touchedSheets.add(sheet);el.remove();};
              for(const p of Array.from(dm.querySelectorAll('p'))){
                if(norm(p.textContent).replace(/^実際に、?/,'')===norm(photoIntroText).replace(/^実際に、?/,''))removePhotoBlock(p);
              }
              for(const row of Array.from(dm.querySelectorAll('.item'))){
                if(Array.from(row.querySelectorAll('img')).some(img=>/^(ドレンパン|送風ファン|アルミフィン)/.test(img.alt||'')||/dm-(drain-pan|fan|fin)-20261127\.jpg/.test(img.getAttribute('src')||'')))removePhotoBlock(row);
              }
              for(const sheet of touchedSheets){
                const body=sheet.querySelector('.content');
                if(sheet!==first&&body&&!body.textContent.trim()&&!body.querySelector('img,svg,canvas,video'))sheet.remove();
              }
              // Match the kitchen captions to the unchanged hotel reference without displaying its photographs here.
              const referenceHotel=document.getElementById('dm-hotel');
              const syncKitchenPhotoTypography=()=>{
                const reference=referenceHotel&&Array.from(referenceHotel.querySelectorAll('.item p')).find(p=>norm(p.textContent).startsWith('エアコン運転で発生した結露水がたまるため'));
                if(!reference||!reference.isConnected)return;
                const style=getComputedStyle(reference);
                dm.style.setProperty('--restaurant-photo-copy-size',style.fontSize);
                dm.style.setProperty('--restaurant-photo-copy-line',style.lineHeight);
              };
              requestAnimationFrame(syncKitchenPhotoTypography);
              if(document.fonts)document.fonts.ready.then(syncKitchenPhotoTypography);
              const data=document.createElement('div');data.className='restaurant-energy';
              data.innerHTML='<h3>エアコン洗浄による電気代削減効果（試算）</h3><div class="restaurant-energy-metrics"><div class="restaurant-energy-metric"><div class="restaurant-energy-label">年間削減額</div><div class="restaurant-energy-big">81,000<span class="restaurant-energy-unit">円</span></div></div><div class="restaurant-energy-metric"><div class="restaurant-energy-label">電気代削減率</div><div class="restaurant-energy-big"><span class="restaurant-energy-unit">約</span>27<span class="restaurant-energy-unit">%</span></div></div></div><div class="restaurant-bar-label"><span>洗浄前の電気代</span><b>300,000円</b></div><div class="restaurant-bar before"></div><div class="restaurant-bar-label"><span>洗浄後の電気代</span><b>219,000円</b></div><div class="restaurant-bar after"><span></span><b>27％削減</b></div><p class="restaurant-note">年間のエアコン電気代を30万円、削減率を27％と仮定した試算です。飲食店での実測値ではなく、実際の効果は機種・汚れの程度・使用環境などによって異なります。</p><p class="restaurant-note">出典：令和2年度 近畿経済産業局主催「中小企業向け省エネセミナー」講演資料「中小企業向け省エネ対策」p.39（大阪環境カウンセラー協会の診断事例）。</p>';
              const sourceP=document.createElement('p');sourceP.innerHTML='<strong style="font-weight:700!important;text-decoration:underline!important;text-underline-offset:3px">近畿経済産業局の省エネセミナーでは、事務所のエアコンの熱交換器を洗浄し、冷暖房に使うエネルギーを約27％削減した事例が紹介されています。</strong>';health.parentElement.append(sourceP,data);
              const nextP=document.createElement('p');nextP.textContent='内部洗浄は、エアコンをきれいにするだけでなく、日々の営業にかかる電気代を見直す機会にもなります。';health.parentElement.append(nextP);
              const equipment=Array.from(dm.querySelectorAll('h2,h3')).find(el=>norm(el.textContent)===norm(s.equipmentHeading));
              if(equipment){
                const water=document.createElement('template');
                water.innerHTML='<h2 class="section">突然の水漏れ。その原因はエアコン内部の汚れかもしれません。</h2><p>冷房や除湿運転で発生する結露水は、ドレンパンで受け止められ、ドレンホースを通って排出されます。</p><p>しかし、ドレンパンにゴミやヘドロ状の汚れが蓄積し、排水経路が詰まると、エアコンから水があふれ出すおそれがあります。</p><p>営業中に客席や厨房で水漏れが起きれば、お客様へのご迷惑だけでなく、営業にも支障をきたしかねません。</p><p><strong><span class="body-emphasis">衛生管理だけでなく、突発的な設備トラブルを予防するためにも、エアコン内部の定期的な点検が大切です。</span></strong></p>';
                equipment.parentElement.append(water.content);
              }
              // Omit the multi-unit experience and scheduling section in the restaurant edition only.
              const experienceBlocks=Array.from(dm.querySelectorAll('.sheet .content')).flatMap(body=>Array.from(body.children));
              const experienceIndex=experienceBlocks.indexOf(experience);
              if(experienceIndex>=0){
                const end=experienceBlocks.findIndex((el,i)=>i>experienceIndex&&el.matches('h2,h3,h4'));
                if(end>experienceIndex){
                  const affected=new Set();
                  experienceBlocks.slice(experienceIndex,end).forEach(el=>{const page=el.closest('.sheet');if(page)affected.add(page);el.remove();});
                  for(const page of affected){
                    const body=page.querySelector('.content');
                    if(page!==first&&body&&!body.textContent.trim()&&!body.querySelector('img,svg,canvas,video'))page.remove();
                  }
                }
              }
              // Omit the complete optional hygiene treatment section in the restaurant edition only.
              const treatmentBlocks=Array.from(dm.querySelectorAll('.sheet .content')).flatMap(body=>Array.from(body.children));
              const treatmentIndex=treatmentBlocks.findIndex(el=>el.matches('h2,h3')&&['目に見える汚れだけでなく、ウイルスやカビへの対策も。','汚れの状態に合わせた追加の衛生対策も。'].includes(norm(el.textContent)));
              if(treatmentIndex>=0){
                const treatmentEnd=treatmentBlocks.findIndex((el,i)=>i>treatmentIndex&&el.matches('h2,h3.section')&&!/^[①②③]/.test(norm(el.textContent)));
                if(treatmentEnd>treatmentIndex){
                  const affected=new Set();
                  treatmentBlocks.slice(treatmentIndex,treatmentEnd).forEach(el=>{const page=el.closest('.sheet');if(page)affected.add(page);el.remove();});
                  for(const page of affected){
                    const body=page.querySelector('.content');
                    if(page!==first&&body&&!body.textContent.trim()&&!body.querySelector('img,svg,canvas,video'))page.remove();
                  }
                }
              }
              const restaurantPairs=[
                ['すでに定期的なエアコン洗浄を実施されている企業様へ','すでに定期的なエアコン洗浄を実施されている店舗様へ'],
                ['企業様','店舗様'],['「当社では定期的に洗浄しているから大丈夫」','「当店では定期的に洗浄しているから大丈夫」'],
                ['従業員の皆様','スタッフの皆様'],['施設ごとの運営状況','店舗ごとの営業状況'],
                ['診療への配慮','営業への配慮'],['業務への配慮','営業への配慮'],
                ['目に見える汚れだけでなく、ウイルスやカビへの対策も。','汚れの状態に合わせた追加の衛生対策も。'],
                ['毎月先着5社様限定','毎月先着5店舗様限定']
              ];
              const rw=document.createTreeWalker(dm,NodeFilter.SHOW_TEXT);let rt;
              while(rt=rw.nextNode()){for(const [a,b] of restaurantPairs)rt.nodeValue=rt.nodeValue.split(a).join(b);}
              const offerHeading=Array.from(dm.querySelectorAll('h2,h3')).find(el=>norm(el.textContent).startsWith('すでに定期的なエアコン洗浄を実施されている'));
              if(offerHeading)offerHeading.textContent='すでに定期的なエアコン洗浄を実施されている店舗様へ';
            }
            const pages=Array.from(dm.querySelectorAll('.sheet'));
            pages.forEach((p,i)=>{const n=Array.from(p.querySelectorAll('footer span')).find(el=>/^\d{2}\s*\/\s*\d{2}$/.test(el.textContent.trim()));if(n)n.textContent=String(i+1).padStart(2,'0')+' / '+String(pages.length).padStart(2,'0');});
            source.parentElement.append(dm);documents[key]=dm;
            const btn=hospitalButton.cloneNode(false);
            for(const attr of Array.from(btn.attributes))if(attr.name!=='class'&&attr.name!=='style')btn.removeAttribute(attr.name);
            btn.type='button';btn.id='dm-'+key+'-button';btn.textContent=s.label;btn.classList.remove('active','is-active','selected','is-selected');btn.setAttribute('aria-pressed','false');btn.classList.add('dm-workplace-button');
            const previous=(key==='restaurant'?buttons.office:buttons.factory)||document.getElementById('dm-dental-button')||hospitalButton;
            previous.after(btn);buttons[key]=btn;
          }
          const root=document.documentElement;
          function clear(){
            root.removeAttribute('data-dm-workplace');
            for(const b of Object.values(buttons)){b.setAttribute('aria-pressed','false');b.style.setProperty('background','#fff','important');b.style.setProperty('color','#20394b','important');b.style.setProperty('border-color','#aab6c1','important');}
          }
          function packWorkplace(key){
            const dm=documents[key],s=settings[key];
            if(!dm||dm.dataset.workplacePacking==='yes')return;
            const health=Array.from(dm.querySelectorAll('h2,h3')).find(el=>norm(el.textContent)===norm(s.healthHeading));
            const sheets=Array.from(dm.querySelectorAll('.sheet'));
            const regularPage=health?.closest('.sheet');
            const start=key==='restaurant'?sheets[0]:regularPage,i=sheets.indexOf(start);
            if(i<0||!start.getBoundingClientRect().height)return;
            const original=sheets.slice(i),last=original[original.length-1];
            const bodies=original.map(p=>p.querySelector('.content'));
            const closingFooter=last.querySelector('footer');
            const normalFooter=dm.querySelector('.sheet footer');
            if(!normalFooter||!closingFooter||bodies.some(x=>!x)||original.some(p=>p.parentElement!==start.parentElement))return;
            const snapshots=bodies.map(body=>Array.from(body.children)),blocks=snapshots.flat();
            if(!blocks.length)return;
            if(!blocks.some(el=>el.dataset.workplaceClosing==='yes')){
              snapshots[snapshots.length-1].forEach(el=>el.dataset.workplaceClosing='yes');
            }
            const isClosing=el=>el.dataset.workplaceClosing==='yes';
            const images=blocks.flatMap(el=>[...(el.matches('img')?[el]:[]),...el.querySelectorAll('img')]);
            for(const img of images){
              img.loading='eager';
              if(!img.complete&&!img.dataset.workplaceLoad){
                img.dataset.workplaceLoad='yes';
                const again=()=>{delete dm.dataset.workplacePacked;if(root.getAttribute('data-dm-workplace')===key)select(key);};
                img.addEventListener('load',again,{once:true});img.addEventListener('error',again,{once:true});
              }
            }
            if(images.some(img=>!img.complete))return;
            if(dm.dataset.workplacePacked==='done')return;
            const applicationIndex=blocks.findIndex(el=>el.matches('h2,h3,h4')&&norm(el.textContent)==='無料点検・お見積もりのお申し込み方法');
            if(applicationIndex<0)return;
            const applicationStart=applicationIndex>0&&blocks[applicationIndex-1].matches('.dm-application-gap')?applicationIndex-1:applicationIndex;
            const applicationBlocks=blocks.slice(applicationStart);
            const groups=[];
            for(let n=0;n<applicationStart;n++){
              const el=blocks[n],t=norm(el.textContent);
              if(isClosing(el)&&t.startsWith('本DMをご覧いただいた')){
                const group=[el];
                while(n+1<applicationStart&&!blocks[n+1].matches('h2,h3,h4,.dm-application-gap'))group.push(blocks[++n]);
                groups.push(group);continue;
              }
              if(el.matches('.dm-application-gap')&&n+1<applicationStart){
                const group=[el,blocks[++n]];
                if(n+1<applicationStart)group.push(blocks[++n]);
                groups.push(group);continue;
              }
              if(el.matches('h2,h3,h4')&&n+1<applicationStart){
                const group=[el];
                while(n+1<applicationStart&&blocks[n+1].matches('h2,h3,h4'))group.push(blocks[++n]);
                if(n+1<applicationStart)group.push(blocks[++n]);
                groups.push(group);
              }else if(el.matches('.dm-line-contact')&&n+1<applicationStart&&blocks[n+1].matches('.dm-application-limit')){
                groups.push([el,blocks[++n]]);
              }else groups.push([el]);
            }
            groups.push(applicationBlocks);
            const makePage=(firstPage=false)=>{
              const opening=key==='restaurant'&&firstPage;
              const template=key==='restaurant'&&!opening?regularPage:start;
              const templateBody=template.querySelector('.content');
              const p=opening?template.cloneNode(true):template.cloneNode(false);
              const body=opening?p.querySelector('.content'):templateBody.cloneNode(false);
              if(opening){body.replaceChildren();p.querySelector('footer')?.remove();}
              p.removeAttribute('id');body.removeAttribute('id');
              p.classList.remove('dm-last-page','dm-compact-closing','dm-contact-blank-line');
              p.classList.add('workplace-packed-page');
              for(const [prop,val] of Object.entries({'box-sizing':'border-box','height':'297mm','min-height':'297mm','max-height':'297mm'}))p.style.setProperty(prop,val,'important');
              body.style.setProperty('flex','0 0 auto','important');body.style.setProperty('min-height','0','important');
              if(!body.isConnected&&body.parentNode!==p)p.append(body);
              return {p,body,foot:null};
            };
            function mode(page,items,isFinal){
              const compact=isFinal;
              page.p.classList.toggle('workplace-application-page',isFinal);
              page.p.classList.toggle('dm-last-page',compact);
              page.p.classList.toggle('dm-compact-closing',compact);
              page.foot?.remove();
              const foot=(isFinal?closingFooter:normalFooter).cloneNode(true);
              foot.removeAttribute('id');foot.style.setProperty('flex-shrink','0','important');
              if(!isFinal)foot.style.setProperty('margin-top','auto','important');
              page.p.append(foot);page.foot=foot;
            }
            function fits(page){
              const pr=page.p.getBoundingClientRect(),fr=page.foot.getBoundingClientRect();
              if(!pr.height||!fr.height)return false;
              const scale=pr.height/(page.p.offsetHeight||pr.height);
              const pad=(parseFloat(getComputedStyle(page.p).paddingBottom)||0)*scale;
              const visible=Array.from(page.body.querySelectorAll('*')).filter(el=>el.getClientRects().length);
              const bottom=Math.max(page.body.getBoundingClientRect().bottom,...visible.map(el=>el.getBoundingClientRect().bottom+Math.max(0,parseFloat(getComputedStyle(el).marginBottom)||0)*scale));
              const limit=pr.bottom-pad-fr.height-12*scale;
              return bottom<=limit&&page.body.getBoundingClientRect().bottom<=fr.top+2*scale&&fr.bottom<=pr.bottom-pad+2*scale;
            }
            function measureCopy(el){
              const clone=el.cloneNode(true);
              const originals=[...(el.matches('img')?[el]:[]),...el.querySelectorAll('img')];
              const copies=[...(clone.matches('img')?[clone]:[]),...clone.querySelectorAll('img')];
              copies.forEach((img,n)=>{
                const src=originals[n];img.loading='eager';
                if(src?.offsetWidth&&src?.offsetHeight){
                  img.style.setProperty('width',src.offsetWidth+'px','important');
                  img.style.setProperty('height',src.offsetHeight+'px','important');
                }
              });
              return clone;
            }
            let test=makePage(true);
            test.p.setAttribute('aria-hidden','true');test.p.style.setProperty('visibility','hidden','important');
            start.before(test.p);
            const planned=[],created=[];
            dm.dataset.workplacePacking='yes';
            let committed=false;
            const resetTest=()=>{
              if(key!=='restaurant'){test.body.replaceChildren();return;}
              test.p.remove();test=makePage(planned.length===0);
              test.p.setAttribute('aria-hidden','true');test.p.style.setProperty('visibility','hidden','important');
              start.before(test.p);
            };
            try{
              let current=[];
              for(let n=0;n<groups.length;n++){
                const group=groups[n],isFinal=n===groups.length-1;
                const coatingBreak=key==='factory'&&group.some(el=>el.matches('h2,h3,h4')&&norm(el.textContent)==='③防カビ・抗菌コーティング');
                if((isFinal||coatingBreak)&&current.length){
                  planned.push(current);current=[];resetTest();
                }
                let copies=group.map(measureCopy);
                test.body.append(...copies);mode(test,[...current,...group],isFinal);
                if(!fits(test)){
                  copies.forEach(el=>el.remove());
                  if(!current.length)return;
                  planned.push(current);current=[];resetTest();
                  copies=group.map(measureCopy);test.body.replaceChildren(...copies);mode(test,group,isFinal);
                  if(!fits(test))return;
                }
                current.push(...group);
              }
              if(current.length)planned.push(current);
              if(!planned.length)return;
              for(let n=0;n<planned.length;n++){
                const group=planned[n],page=makePage(n===0);
                page.body.append(...group);mode(page,group,n===planned.length-1);
                start.before(page.p);created.push(page.p);
                if(!fits(page))return;
              }
              original.forEach(p=>p.remove());committed=true;
              dm.dataset.workplacePacked='done';
            }finally{
              if(!committed){snapshots.forEach((nodes,n)=>bodies[n].replaceChildren(...nodes));created.forEach(p=>p.remove());}
              test.p.remove();delete dm.dataset.workplacePacking;
            }
          }
          function numberWorkplace(key){
            const dm=documents[key];if(!dm)return;
            const pages=Array.from(dm.querySelectorAll('.sheet'));
            pages.forEach((p,n)=>{
              const number=Array.from(p.querySelectorAll('footer span')).find(el=>/^\d{2}\s*\/\s*\d{2}$/.test(el.textContent.trim()));
              if(number)number.textContent=String(n+1).padStart(2,'0')+' / '+String(pages.length).padStart(2,'0');
            });
            if(root.getAttribute('data-dm-workplace')===key){
              const counter=Array.from(document.querySelectorAll('body *')).find(el=>el.children.length===0&&/^全\s*\d+\s*ページ$/.test(el.textContent.trim()));
              if(counter)counter.textContent='全'+pages.length+'ページ';
            }
          }
          function select(key){
            if(!documents[key])return;
            root.classList.remove('dm-dental-active');
            document.getElementById('dm-dental-button')?.setAttribute('aria-pressed','false');
            root.setAttribute('data-dm-workplace',key);
            for(const [k,b] of Object.entries(buttons)){const on=k===key;b.style.setProperty('background',on?'#20394b':'#fff','important');b.style.setProperty('color',on?'#fff':'#20394b','important');b.style.setProperty('border-color',on?'#20394b':'#aab6c1','important');}
            packWorkplace(key);
            numberWorkplace(key);
            requestAnimationFrame(()=>numberWorkplace(key));
            for(const [k,b] of Object.entries(buttons))b.setAttribute('aria-pressed',String(k===key));
            document.title='空間衛生社 DM｜'+settings[key].label;
            const counter=Array.from(document.querySelectorAll('body *')).find(el=>el.children.length===0&&/^全\s*\d+\s*ページ$/.test(el.textContent.trim()));
            if(counter)counter.textContent='全'+documents[key].querySelectorAll('.sheet').length+'ページ';
          }
          function sync(){const key=location.hash.slice(1);if(documents[key])select(key);else clear();}
          document.addEventListener('click',e=>{
            const btn=e.target.closest('button');if(!btn)return;
            const key=Object.keys(buttons).find(k=>buttons[k]===btn);
            if(key){e.preventDefault();e.stopImmediatePropagation();history.replaceState(null,'','#'+key);select(key);window.scrollTo(0,0);return;}
            const map={'保育園':'hoikuen','老人ホーム':'elder','ホテル':'hotel','中小規模病院':'hospital','歯科医院':'dental'};
            if(map[btn.textContent.trim()]&&root.hasAttribute('data-dm-workplace')){clear();history.replaceState(null,'','#'+map[btn.textContent.trim()]);}
          },true);
          window.addEventListener('hashchange',()=>requestAnimationFrame(sync));
          if(document.fonts)document.fonts.ready.then(()=>{const key=root.getAttribute('data-dm-workplace');if(documents[key]){delete documents[key].dataset.workplacePacked;select(key);}});
          window.addEventListener('beforeprint',()=>{const key=root.getAttribute('data-dm-workplace');if(documents[key]){delete documents[key].dataset.workplacePacked;select(key);numberWorkplace(key);}});
          sync();
        }
        if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
      };
      cached = cached.replace('</head>', '<style id="dm-workplace-viewer">#dm-restaurant{display:none!important}html[data-dm-workplace="restaurant"] #dm-restaurant{display:block!important}#dm-restaurant .sheet{break-inside:avoid}#dm-restaurant .workplace-packed-page .content{flex:0 0 auto!important;min-height:0!important}#dm-restaurant .workplace-packed-page footer{flex-shrink:0!important;margin-top:auto}#dm-restaurant .workplace-application-page .dm-application-gap{display:none!important;height:0!important;min-height:0!important}#dm-restaurant .workplace-packed-page:not(.workplace-application-page) .content>p{margin-bottom:3mm!important}#dm-restaurant .restaurant-photo{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5mm;align-items:start;margin:3mm 0;break-inside:avoid}#dm-restaurant .restaurant-photo.reverse{grid-template-columns:repeat(2,minmax(0,1fr))}#dm-restaurant .restaurant-photo.reverse figure{grid-column:2;grid-row:1}#dm-restaurant .restaurant-photo.reverse>div{grid-column:1;grid-row:1}#dm-restaurant .restaurant-photo figure{margin:0}#dm-restaurant .restaurant-photo img{display:block;width:100%;height:auto;aspect-ratio:4/3;object-fit:contain}#dm-restaurant .restaurant-rotated{position:relative;width:100%;aspect-ratio:4/3;overflow:hidden}#dm-restaurant .restaurant-rotated img{position:absolute;width:75%;height:133.3333%;left:12.5%;top:-16.6667%;aspect-ratio:auto;object-fit:contain;transform:rotate(90deg)}#dm-restaurant .restaurant-photo h3{font-size:var(--restaurant-photo-copy-size,inherit)!important;line-height:var(--restaurant-photo-copy-line,1.55)!important;margin:0 0 2mm;padding-bottom:1.5mm;border-bottom:1px solid var(--line,#aab6c1);color:var(--navy)}#dm-restaurant .restaurant-photo p{font-size:var(--restaurant-photo-copy-size,inherit)!important;line-height:var(--restaurant-photo-copy-line,1.55)!important;margin:0}#dm-restaurant .restaurant-energy{border:1px solid var(--line);padding:4mm 6mm;margin:4mm 0;break-inside:avoid}#dm-restaurant .restaurant-energy h3,#dm-restaurant .restaurant-energy-label,#dm-restaurant .restaurant-energy-big{text-align:center;color:var(--navy)}#dm-restaurant .restaurant-energy h3{font-size:13pt;margin:0 0 2mm}#dm-restaurant .restaurant-energy-label{font-size:11pt}#dm-restaurant .restaurant-energy-big{font-size:36pt;line-height:1.2;font-weight:700;margin:1mm 0 0;white-space:nowrap}#dm-restaurant .restaurant-energy-big .restaurant-energy-unit{font-size:0.55em;vertical-align:baseline}#dm-restaurant .restaurant-energy-metrics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:stretch;border-top:1px solid #c1cbd3;border-bottom:1px solid #c1cbd3;padding:3mm 0;margin:3mm 0 4mm}#dm-restaurant .restaurant-energy-metric{display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:0;padding:0 2mm}#dm-restaurant .restaurant-energy-metric+.restaurant-energy-metric{border-left:1px solid #c1cbd3}#dm-restaurant .restaurant-energy-metric .restaurant-energy-label{color:#52616d}#dm-restaurant .restaurant-bar-label{display:flex;justify-content:space-between;font-size:10pt;margin:2mm 0 1mm}#dm-restaurant .restaurant-bar{height:7mm;border-radius:1mm;overflow:hidden}#dm-restaurant .restaurant-bar.before{background:#a0adba}#dm-restaurant .restaurant-bar.after{display:flex;background:#e4edf5}#dm-restaurant .restaurant-bar.after span{width:73%;background:#2068a2}#dm-restaurant .restaurant-bar.after b{width:27%;display:flex;align-items:center;justify-content:center;color:#184a76;font-size:9pt}#dm-restaurant .restaurant-note{font-size:8.5pt;line-height:1.5;margin:2mm 0 0}html[data-dm-workplace="restaurant"] #dm-restaurant-button{background:#20394b!important;color:#fff!important;border-color:#20394b!important}#dm-factory,#dm-office{display:none!important}html[data-dm-workplace] main[id^="dm-"],html[data-dm-workplace] .dm-document{display:none!important}html[data-dm-workplace="factory"] #dm-factory,html[data-dm-workplace="office"] #dm-office{display:block!important}.dm-workplace-button,html[data-dm-workplace] .dm-existing-industry-button,html[data-dm-workplace] #dm-dental-button{background:var(--dm-tab-inactive-bg,#fff)!important;color:var(--dm-tab-inactive-fg,#20394b)!important;border-color:var(--dm-tab-inactive-border,#cbd5df)!important;box-shadow:var(--dm-tab-inactive-shadow,none)!important}html #dm-factory-button,html #dm-office-button{background:#fff!important;color:#20394b!important;border-color:#aab6c1!important;box-shadow:none!important}html[data-dm-workplace="factory"] #dm-factory-button,html[data-dm-workplace="office"] #dm-office-button{background:#20394b!important;color:#fff!important;border-color:#20394b!important;box-shadow:none!important}#dm-factory .sheet,#dm-office .sheet{break-inside:avoid}#dm-factory .workplace-packed-page .content,#dm-office .workplace-packed-page .content{flex:0 0 auto!important;min-height:0!important}#dm-factory .workplace-packed-page footer,#dm-office .workplace-packed-page footer{flex-shrink:0!important;margin-top:auto}#dm-factory .workplace-application-page .dm-application-gap,#dm-office .workplace-application-page .dm-application-gap{display:none!important;height:0!important;min-height:0!important}#dm-factory .workplace-packed-page:not(.workplace-application-page) .content>p,#dm-office .workplace-packed-page:not(.workplace-application-page) .content>p{margin-bottom:3mm!important}</style></head>').replace('</body>', '<script>('+workplaceUi.toString()+')();</script></body>');
      // Repage only the hotel DM; keep the original image and text styles.
      const hotelPaginationUi = function hotelPagination(){
  function init(){
    const hotel=document.getElementById('dm-hotel');
    if(!hotel||hotel.dataset.hotelPagination==='done')return;
    const sheets=()=>Array.from(hotel.querySelectorAll('.sheet'));
    const fin=Array.from(hotel.querySelectorAll('.item')).find(el=>Array.from(el.querySelectorAll('img')).some(img=>img.alt.includes('アルミフィン'))||Array.from(el.querySelectorAll('h2,h3,h4')).some(h=>h.textContent.includes('アルミフィン')));
    const health=Array.from(hotel.querySelectorAll('h2,h3')).find(h=>h.textContent.replace(/\s/g,'').startsWith('エアコン内部のカビや汚れが、健康'));
    if(!fin||!health)return;
    const photo=fin.closest('.sheet'),content=photo?.querySelector('.content');
    const direct=(node,parent)=>{while(node&&node.parentElement!==parent)node=node.parentElement;return node;};
    if(!photo||!content)return;
    const rows=Array.from(content.querySelectorAll('.item'));
    const finIndex=rows.indexOf(fin);
    if(finIndex<1)return;
    function split(page,node,photoStyle){
      const body=page.querySelector('.content'),footer=page.querySelector('footer.footer');
      if(!body||!footer||!body.contains(node))return null;
      const next=page.cloneNode(false),nextBody=body.cloneNode(false);
      next.removeAttribute('id');nextBody.removeAttribute('id');
      if(!photoStyle)next.classList.remove('photo-explanation-sheet');
      next.append(nextBody,footer.cloneNode(true));
      // Split at the individual photo row, not its shared wrapper.
      const range=document.createRange();
      range.setStartBefore(node);
      range.setEnd(body,body.childNodes.length);
      nextBody.append(range.extractContents());
      page.after(next);
      return next;
    }
    const alumPage=split(photo,fin,true);
    if(!alumPage)return;
    const healthPage=health.closest('.sheet'),healthBody=healthPage?.querySelector('.content');
    const healthBlock=healthBody&&direct(health,healthBody);
    if(healthBlock&&healthPage===alumPage&&healthBlock.previousElementSibling){
      split(alumPage,healthBlock,false);
    }else if(healthBlock&&healthPage!==alumPage&&healthPage.previousElementSibling===alumPage){
      const alumBody=alumPage.querySelector('.content');
      while(healthBody.firstChild&&healthBody.firstChild!==healthBlock)alumBody.append(healthBody.firstChild);
    }
    // Pack the middle pages greedily at full A4 size. Preserve the opening,
    // first photo page, and the complete application/closing page.
    // Allow the hotel sticker section to share the preceding page.
    const stickerHeading=Array.from(hotel.querySelectorAll('h2,h3')).find(el=>el.textContent.replace(/\s/g,'')==="エアコン内部の洗浄履歴を、お客様にも見える形に。");
    const stickerPage=stickerHeading?.closest('.sheet');
    const stickerBody=stickerPage?.querySelector('.content');
    const stickerBlock=stickerBody&&direct(stickerHeading,stickerBody);
    // Do not force a page break at the sticker heading.
    const initialPages=sheets();
    const firstIndex=initialPages.indexOf(alumPage);
    const middle=initialPages.slice(firstIndex,-1);
    const normal=middle.find(p=>!p.classList.contains('photo-explanation-sheet'));
    const entries=middle.flatMap(p=>Array.from(p.querySelector('.content')?.children||[]));
    const stickerStart=entries.indexOf(stickerBlock);
    const stickerEnd=entries.findIndex((el,i)=>i>=stickerStart&&el.textContent.trim()==='客室の雰囲気を損なわない、シンプルで落ち着いたデザインを使用しています。');
    const stickerParts=stickerStart>=0&&stickerEnd>stickerStart?entries.slice(stickerStart,stickerEnd+1):[];
    const stickerImage=stickerParts.flatMap(el=>[...(el.matches('img')?[el]:[]),...el.querySelectorAll('img')]).find(img=>img.closest('figure.hotel-sticker')||img.alt.includes('洗浄済'));
    const stickerLast=stickerParts[stickerParts.length-1];
    const stickerPrevious=stickerParts[stickerParts.length-2];
    const canMerge=stickerPrevious?.tagName==='P'&&stickerLast?.tagName==='P'&&stickerPrevious.textContent.trim()==='ご希望に応じて客室のエアコンに貼付し、内部まで洗浄していることを宿泊されるお客様にもお伝えできます。';
    const originalImageStyle=stickerImage?.getAttribute('style');
    const originalLastStyle=stickerLast?.getAttribute('style');
    let mergedText=null;
    function resetSticker(){
      if(mergedText){mergedText.remove();mergedText=null;}
      if(stickerImage){if(originalImageStyle===null)stickerImage.removeAttribute('style');else stickerImage.setAttribute('style',originalImageStyle);}
      if(stickerLast){if(originalLastStyle===null)stickerLast.removeAttribute('style');else stickerLast.setAttribute('style',originalLastStyle);}
    }
    function mergeSticker(){
      if(!canMerge||mergedText)return;
      mergedText=document.createTextNode(stickerLast.textContent.trim());
      stickerPrevious.appendChild(mergedText);
      stickerLast.style.setProperty('display','none','important');
    }
    const groups=[];
    for(let i=0;i<entries.length;i++){
      const el=entries[i],group=[el];
      if(i===stickerStart&&stickerParts.length){groups.push(stickerParts);i=stickerEnd;continue;}
      if(/^H[1-4]$/.test(el.tagName)&&entries[i+1]){
        group.push(entries[++i]);
        // Keep stacked headings with the first paragraph.
        while(/^H[1-4]$/.test(group[group.length-1].tagName)&&entries[i+1])group.push(entries[++i]);
      }
      groups.push(group);
    }
    const pageTemplate=normal?.cloneNode(false),photoTemplate=alumPage.cloneNode(false);
    const bodyTemplate=normal?.querySelector('.content')?.cloneNode(false);
    const photoBodyTemplate=alumPage.querySelector('.content')?.cloneNode(false);
    const footerTemplate=normal?.querySelector('footer.footer')?.cloneNode(true);
    let packedPages=middle.slice(),packing=false;
    function renumber(){
      const pages=sheets();
      pages.forEach((page,i)=>{
        const footer=page.querySelector('footer.footer');
        const number=footer&&Array.from(footer.querySelectorAll('span')).find(e=>/^\d{2}\s*\/\s*\d{2}$/.test(e.textContent.trim()));
        if(number)number.textContent=String(i+1).padStart(2,'0')+' / '+String(pages.length).padStart(2,'0');
      });
    }
    function updateCount(){
      if(location.hash!=='#hotel')return;
      const counter=Array.from(document.querySelectorAll('body *')).find(e=>e.children.length===0&&/^全\s*\d+\s*ページ$/.test(e.textContent.trim()));
      if(counter)counter.textContent='全'+sheets().length+'ページ';
    }
    function packHotel(){
      if(packing||firstIndex<1||middle.length<2||!groups.length||!pageTemplate||!bodyTemplate||!photoBodyTemplate||!footerTemplate||!packedPages[0]?.isConnected)return;
      // Measure in the actual hotel document, with the same styles, width and
      // zoom as the visible/printed pages. Never infer the footer position.
      if(!hotel.getClientRects().length||getComputedStyle(hotel).display==='none')return;
      if(entries.some(el=>[...(el.matches('img')?[el]:[]),...el.querySelectorAll('img')].some(img=>!img.complete)))return;
      packing=true;
      resetSticker();
      const marker=packedPages[0],oldPages=packedPages.slice(),created=[];
      const oldLocations=entries.map(el=>({el,parent:el.parentNode}));
      let committed=false;
      try{
        let page,body,footer,current=[];
        function newPage(first){
          page=(first?photoTemplate:pageTemplate).cloneNode(false);
          body=(first?photoBodyTemplate:bodyTemplate).cloneNode(false);
          footer=footerTemplate.cloneNode(true);
          page.classList.add('hotel-packed-page');
          body.style.setProperty('flex','0 0 auto','important');
          body.style.setProperty('min-height','0','important');
          footer.style.setProperty('flex-shrink','0','important');
          page.append(body,footer);marker.before(page);created.push(page);
          current=[];
        }
        function fits(){
          const pr=page.getBoundingClientRect(),fr=footer.getBoundingClientRect();
          if(!pr.height||!fr.height)return false;
          const scale=pr.height/(page.offsetHeight||pr.height);
          const pad=(parseFloat(getComputedStyle(page).paddingBottom)||0)*scale;
          const reserve=24*scale;
          const bottomLimit=Math.min(fr.top,pr.bottom-pad-fr.height)-reserve;
          const blocks=Array.from(body.querySelectorAll('*')).filter(el=>el.getClientRects().length);
          const bottom=Math.max(body.getBoundingClientRect().bottom,...blocks.map(el=>el.getBoundingClientRect().bottom+Math.max(0,parseFloat(getComputedStyle(el).marginBottom)||0)*scale));
          return bottom<=bottomLimit&&fr.bottom<=pr.bottom-pad+2*scale;
        }
        newPage(true);
        for(const group of groups){
          body.append(...group);
          const isSticker=group===stickerParts&&!!stickerImage;
          if(isSticker&&!fits()){
            const baseWidth=stickerImage.offsetWidth;
            const resize=ratio=>{
              if(baseWidth<=0)return;
              stickerImage.style.setProperty('width',Math.round(baseWidth*ratio)+'px','important');
              stickerImage.style.setProperty('max-width','100%','important');
              stickerImage.style.setProperty('height','auto','important');
              stickerImage.style.setProperty('max-height','none','important');
            };
            // First retain the original paragraphs and try modest reductions.
            for(const ratio of [0.95,0.9,0.85,0.8]){resize(ratio);if(fits())break;}
            // Prefer removing the extra paragraph break to excessive shrinking.
            if(!fits()&&canMerge){
              resetSticker();mergeSticker();
              if(!fits())for(const ratio of [0.95,0.9,0.85,0.8,0.75]){resize(ratio);if(fits())break;}
            }
            if(!fits())resetSticker();
          }
          if(!fits()){
            if(!current.length)return;
            // Remove the entire heading/paragraph group, not just the overflow.
            group.forEach(el=>el.remove());
            newPage(false);
            body.append(...group);
            if(!fits())return;
          }
          current.push(...group);
        }
        if(!created.length)return;
        oldPages.forEach(p=>p.remove());packedPages=created.slice();committed=true;
      }finally{
        if(!committed){
          resetSticker();
          // Restore the complete original content, in order, if measurement fails.
          for(const {el,parent} of oldLocations)parent.appendChild(el);
          created.forEach(p=>p.remove());
        }
        packing=false;renumber();updateCount();
      }
    }
    hotel.dataset.hotelPagination='done';
    renumber();updateCount();
    let queued=false;
    function queue(){
      if(queued)return;queued=true;
      requestAnimationFrame(()=>{queued=false;packHotel();});
    }
    if(document.fonts)document.fonts.ready.then(queue);
    for(const img of entries.flatMap(el=>[...(el.matches('img')?[el]:[]),...el.querySelectorAll('img')]))if(!img.complete)img.addEventListener('load',queue,{once:true});
    window.addEventListener('load',queue,{once:true});
    window.addEventListener('beforeprint',()=>{if(location.hash==='#hotel')packHotel();});
    window.addEventListener('hashchange',()=>{if(location.hash==='#hotel')queue();requestAnimationFrame(updateCount);});
    document.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&b.textContent.trim()==='ホテル'){queue();requestAnimationFrame(updateCount);}});
    queue();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
};
      cached = cached.replace('</head>', '<style id="dm-hotel-packed-safety">#dm-hotel .hotel-packed-page .content{flex:0 0 auto!important;min-height:0!important}#dm-hotel .hotel-packed-page .footer{flex-shrink:0!important;margin-top:auto}</style></head>').replace('</body>', '<script>('+hotelPaginationUi.toString()+')();</script></body>');
      // Add one line of space before the application boxes only when the A4 page fits.
      const contactGapUi = function fitContactGap(){
  function measure(){
    const sheets=Array.from(document.querySelectorAll('main[id^="dm-"] .sheet.dm-last-page')).filter(s=>s.querySelector('.dm-application-intro')&&s.querySelector('.dm-line-contact'));
    for(const sheet of sheets){
      sheet.classList.remove('dm-contact-blank-line');
      const main=sheet.closest('main');
      const wrapper=main.cloneNode(false);
      wrapper.removeAttribute('hidden');
      wrapper.setAttribute('aria-hidden','true');
      for(const [key,value] of Object.entries({display:'block',position:'fixed',left:'-3000px',top:'0',width:'210mm',height:'auto',minWidth:'0',maxWidth:'none',margin:'0',padding:'0',visibility:'hidden',pointerEvents:'none',overflow:'visible'}))wrapper.style.setProperty(key.replace(/[A-Z]/g,m=>'-'+m.toLowerCase()),value,'important');
      const clone=sheet.cloneNode(true);
      clone.classList.add('dm-contact-blank-line');
      for(const [key,value] of Object.entries({display:'flex',position:'relative',boxSizing:'border-box',width:'210mm',minWidth:'210mm',maxWidth:'210mm',height:'297mm',minHeight:'297mm',maxHeight:'297mm',margin:'0',overflow:'visible',zoom:'1',transform:'none'}))clone.style.setProperty(key.replace(/[A-Z]/g,m=>'-'+m.toLowerCase()),value,'important');
      wrapper.append(clone);
      main.parentElement.append(wrapper);
      try{
        const intro=clone.querySelector('.dm-application-intro');
        const last=intro.lastElementChild;
        const line=parseFloat(getComputedStyle(last).lineHeight)||parseFloat(getComputedStyle(last).fontSize)*1.5||24;
        clone.style.setProperty('--dm-contact-blank-height',line+'px');
        const page=clone.getBoundingClientRect(), style=getComputedStyle(clone);
        const limit=page.bottom-(parseFloat(style.paddingBottom)||0);
        const children=Array.from(clone.querySelectorAll('.content, .content > *, .footer, .footer > *')).filter(e=>e.getClientRects().length);
        const bottom=Math.max(...children.map(e=>e.getBoundingClientRect().bottom));
        const fits=page.height>0&&children.length>0&&bottom<=limit+1&&clone.scrollHeight<=clone.clientHeight+1;
        if(fits){sheet.style.setProperty('--dm-contact-blank-height',line+'px');sheet.classList.add('dm-contact-blank-line');}
        else sheet.style.removeProperty('--dm-contact-blank-height');
      }finally{wrapper.remove();}
    }
  }
  let scheduled=false;
  function queue(){if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;measure();});}
  function init(){
    queue();
    if(document.fonts)document.fonts.ready.then(queue);
    window.addEventListener('load',queue,{once:true});
    window.addEventListener('resize',queue);
    window.addEventListener('beforeprint',measure);
    window.addEventListener('afterprint',queue);
    const print=window.matchMedia('print');
    if(print.addEventListener)print.addEventListener('change',e=>{if(e.matches)measure();else queue();});
    document.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&['ホテル','老人ホーム','保育園','中小規模病院','歯科医院'].includes(b.textContent.trim()))queue();});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
};
      cached = cached.replace('</head>', "<style id=\"dm-fit-contact-blank-line\">.sheet.dm-last-page.dm-contact-blank-line .dm-application-intro{padding-bottom:var(--dm-contact-blank-height,6mm)!important}</style></head>").replace('</body>', '<script>('+contactGapUi.toString()+')();</script></body>');
      // Normalize only the direct-construction clause in rendered DM text, even across inline markup.
      const directServiceWordingUi = function normalizeDirectServiceWording(){
        const pattern=/(?:私たちは|私どもは|当社では|空間衛生社では)[\s、，,]*下請け業者を介さず[\s、，,]*自社で[\s、，,]*(?:直接[\s]*)?施工するため[\s、，,]*/g;
        const replacement='空間衛生社では、下請け業者を介さず自社で施工するため、';
        function normalize(){
          for(const p of document.querySelectorAll('main[id^="dm-"] p, .dm-document p')){
            const walker=document.createTreeWalker(p,NodeFilter.SHOW_TEXT);
            const nodes=[];let n,offset=0;
            while(n=walker.nextNode()){nodes.push({node:n,start:offset,end:offset+n.length});offset+=n.length;}
            const text=nodes.map(x=>x.node.nodeValue).join('');
            const matches=Array.from(text.matchAll(pattern)).reverse();
            for(const m of matches){
              if(m[0]===replacement)continue;
              const start=m.index,end=start+m[0].length;
              const affected=nodes.filter(x=>x.start<end&&x.end>start);
              for(let i=affected.length-1;i>=0;i--){
                const x=affected[i],a=Math.max(0,start-x.start),b=Math.min(x.end-x.start,end-x.start);
                x.node.replaceData(a,b-a,i===0?replacement:'');
              }
            }
          }
        }
        if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',normalize);else normalize();
        window.addEventListener('beforeprint',normalize);
      };
      cached = cached.replace('</body>', '<script>('+directServiceWordingUi.toString()+')();</script></body>');
    }
    return new Response(cached, { headers: { ...headers, 'Content-Type': 'text/html; charset=utf-8' } });
  } catch {
    return new Response('DM viewer unavailable', { status: 503, headers });
  }
}

# アプリ一覧

調査日：2026-10-09。版・確認区分は[台帳入口](README.md)参照。URLはコード／設定に基づく入口です。全件の本番疎通・利用中かどうかは未確認です。

## 主なアプリ

| 名前 | URL | GitHubリポジトリ・主な関連パス | 現在の状態 |
| --- | --- | --- | --- |
| 我が家 HOME | [https://cetus.fun/wagaya/](https://cetus.fun/wagaya/) | kids-app / [cloudflare/home-worker/](https://github.com/sizuku-slowdays/kids-app/tree/9cf5cb27197e851d91a5e9f9146da76cf9fc1dbb/cloudflare/home-worker/) | HOME認証・表示・設定の実装あり。利用者からログイン／ホーム画面利用の報告あり。現在の本番版は未確認 |
| つうちょう | [https://cetus.fun/wagaya/apps/passbook/](https://cetus.fun/wagaya/apps/passbook/) | kids-app / [cloudflare/home-worker/src/passbook.ts](https://github.com/sizuku-slowdays/kids-app/blob/9cf5cb27197e851d91a5e9f9146da76cf9fc1dbb/cloudflare/home-worker/src/passbook.ts) | 銀行＋お手伝いポイント統合の実装あり。利用者から運用開始の報告あり。実DB残高・最新版反映は未確認 |
| カレンダー | [https://cetus.fun/wagaya/apps/calendar/](https://cetus.fun/wagaya/apps/calendar/) | kids-app / [cloudflare/home-worker/src/calendar.ts](https://github.com/sizuku-slowdays/kids-app/blob/9cf5cb27197e851d91a5e9f9146da76cf9fc1dbb/cloudflare/home-worker/src/calendar.ts) | HOME本人連携・共有予定の投稿／登録者のみ編集の実装あり。最新calendar-workerの手動反映は未確認 |
| 筋肉貯金（HOME版） | [https://cetus.fun/wagaya/apps/muscle-bank/](https://cetus.fun/wagaya/apps/muscle-bank/) | kids-app / [cloudflare/home-worker/src/muscle-bank.js](https://github.com/sizuku-slowdays/kids-app/blob/9cf5cb27197e851d91a5e9f9146da76cf9fc1dbb/cloudflare/home-worker/src/muscle-bank.js) | 本人限定のクラウド保存・画像・日替わり運動の実装あり。本番の実データは未確認 |
| じいちゃん／ばあちゃん | [https://cetus.fun/wagaya/apps/kidney/](https://cetus.fun/wagaya/apps/kidney/) | kids-app / [cloudflare/home-worker/src/kidney.ts](https://github.com/sizuku-slowdays/kids-app/blob/9cf5cb27197e851d91a5e9f9146da76cf9fc1dbb/cloudflare/home-worker/src/kidney.ts) | person=grandpa／grandmaで食事記録を分離。家庭共有。実機確認は未確認 |
| 遊ぶやくそく（HOME入口） | [https://cetus.fun/wagaya/apps/play-agreement/](https://cetus.fun/wagaya/apps/play-agreement/) | kids-app / [cloudflare/home-worker/public/apps/play-agreement/](https://github.com/sizuku-slowdays/kids-app/tree/9cf5cb27197e851d91a5e9f9146da76cf9fc1dbb/cloudflare/home-worker/public/apps/play-agreement/) | HOME認証付きの管理入口。外部Sitesの管理画面へ接続。外部サービスの内部実装は未確認 |
| 家計簿 | [https://cetus.fun/kanriapp/kakeibo-index.html](https://cetus.fun/kanriapp/kakeibo-index.html) | kids-app / [kanriapp/kakeibo-index.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kanriapp/kakeibo-index.html) | 入力・一覧・予算・固定費・資金繰りの静的ページあり。HOME共通認証への移行完了は確認できない |
| アルバム | [https://cetus.fun/wagaya/album/](https://cetus.fun/wagaya/album/) | kids-app / [wagaya/album/app.js](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/wagaya/album/app.js) | IndexedDB＋専用API方式。アクセスキー使用。HOME共通認証・データ共有権限への移行完了は未確認 |
| 通知センター | [https://cetus.fun/kanriapp/notification-center.html](https://cetus.fun/kanriapp/notification-center.html) | kids-app / [kanriapp/notification-center.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kanriapp/notification-center.html) | 専用API・合言葉・端末登録の方式。HOME共通認証への移行完了は未確認 |
| 時間割 | [https://cetus.fun/wagaya/timetable.html](https://cetus.fun/wagaya/timetable.html) | kids-app / [wagaya/timetable.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/wagaya/timetable.html) | 旧app-data方式、4年生／2年生を固定表示。先週／今週あり。人数可変の新HOME版は未実装 |
| からだパワー | [https://cetus.fun/karada_power/](https://cetus.fun/karada_power/) | kids-app / [karada_power/app.js](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/karada_power/app.js) | 端末保存＋端末トークンでクラウド接続する実装あり。APIのWorkerソース／実DB名は未確認 |
| 筋肉貯金（端末版） | [https://cetus.fun/muscle-bank/](https://cetus.fun/muscle-bank/) | kids-app / [muscle-bank/storage.js](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/muscle-bank/storage.js) | IndexedDB保存。HOME版と別保存先。自動同期ではない |
| からだカレンダー | [https://cetus.fun/kanriapp/karada_calendar.html](https://cetus.fun/kanriapp/karada_calendar.html) | kids-app / [kanriapp/karada_calendar.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kanriapp/karada_calendar.html) | calendar-workerのperiod系API、旧認証のまま。HOME連携カレンダーとは別機能 |
| 学習・ゲーム／プリント | [https://cetus.fun/kids-app/](https://cetus.fun/kids-app/) | kids-app / [kids-app/index.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kids-app/index.html) | 静的ページ多数。maker／wagaya/keisan／quiz-labにもあり。全件は下表 |

`home-worker.sslowdayss.workers.dev`のHOMEも設定上有効。cetus.funとはCookieのホストが異なるため、ログイン状態が自動共有される前提にしません。旧入口`/kanriapp/calendar.html`はmainでHOME入口へ誘導する変更履歴があります。

## mainの静的HTML全件（diaryを除く）

調査した89ファイルを列挙します。名前はHTMLのtitle。バックアップ／試験／別版を含むので、全件を現役アプリとみなしてはいけません。ソースがあることを確認した一覧であり、公開中・利用中・正常稼働は未確認です。外部JS側のAPIがある場合、HTMLだけでは表示されません。

| 名前（title） | 想定URL／ソース | リポジトリ | コード上の区分・本番状態 |
| --- | --- | --- | --- |
| 幻水酒場 | [開く](https://cetus.fun/bar/index.html) / [bar/index.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/bar/index.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| 草原のレイン | [開く](https://cetus.fun/bar2/index.html) / [bar2/index.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/bar2/index.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| 草原のレイン v2 | [開く](https://cetus.fun/bar3/index.html) / [bar3/index.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/bar3/index.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| 草原のレイン v2 | [開く](https://cetus.fun/bar3/rain-v2.html) / [bar3/rain-v2.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/bar3/rain-v2.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| はろーぼくじょう こうみんかん | [開く](https://cetus.fun/haro/hello-bokujou.html) / [haro/hello-bokujou.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/haro/hello-bokujou.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| cetus.fun | [開く](https://cetus.fun/index.html) / [index.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/index.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| ママ銀行 👀 | [開く](https://cetus.fun/kanriapp/BUmama-bank-view.html) / [kanriapp/BUmama-bank-view.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kanriapp/BUmama-bank-view.html) | kids-app / main | バックアップ候補（BU接頭辞）。本番・利用状況：未確認 |
| ママ銀行 | [開く](https://cetus.fun/kanriapp/BUmama-bank.html) / [kanriapp/BUmama-bank.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kanriapp/BUmama-bank.html) | kids-app / main | バックアップ候補（BU接頭辞）。本番・利用状況：未確認 |
| 家族カレンダー | [開く](https://cetus.fun/kanriapp/calendar.html) / [kanriapp/calendar.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kanriapp/calendar.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| いいことポイント 管理画面 | [開く](https://cetus.fun/kanriapp/iikoto-admin.html) / [kanriapp/iikoto-admin.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kanriapp/iikoto-admin.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| きょうのいいこと 🌸 | [開く](https://cetus.fun/kanriapp/iikoto1.html) / [kanriapp/iikoto1.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kanriapp/iikoto1.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| きょうのいいこと 🦄 | [開く](https://cetus.fun/kanriapp/iikoto2.html) / [kanriapp/iikoto2.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kanriapp/iikoto2.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| 管理アプリ | [開く](https://cetus.fun/kanriapp/index.html) / [kanriapp/index.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kanriapp/index.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| 家計簿 | [開く](https://cetus.fun/kanriapp/kakeibo-app.html) / [kanriapp/kakeibo-app.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kanriapp/kakeibo-app.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| 家計簿 | [開く](https://cetus.fun/kanriapp/kakeibo-app2.html) / [kanriapp/kakeibo-app2.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kanriapp/kakeibo-app2.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| 資金繰り | [開く](https://cetus.fun/kanriapp/kakeibo-cashflow.html) / [kanriapp/kakeibo-cashflow.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kanriapp/kakeibo-cashflow.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| 固定費設定 | [開く](https://cetus.fun/kanriapp/kakeibo-fixed-master.html) / [kanriapp/kakeibo-fixed-master.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kanriapp/kakeibo-fixed-master.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| 家計簿メニュー | [開く](https://cetus.fun/kanriapp/kakeibo-index.html) / [kanriapp/kakeibo-index.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kanriapp/kakeibo-index.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| 支出を入力 | [開く](https://cetus.fun/kanriapp/kakeibo-input.html) / [kanriapp/kakeibo-input.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kanriapp/kakeibo-input.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| 予算・積み立て | [開く](https://cetus.fun/kanriapp/kakeibo-plan.html) / [kanriapp/kakeibo-plan.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kanriapp/kakeibo-plan.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| 家計簿 | [開く](https://cetus.fun/kanriapp/kakeibo_gdrive.html) / [kanriapp/kakeibo_gdrive.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kanriapp/kakeibo_gdrive.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| からだカレンダー | [開く](https://cetus.fun/kanriapp/karada_calendar.html) / [kanriapp/karada_calendar.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kanriapp/karada_calendar.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| 矯正チェック日記 🦷 | [開く](https://cetus.fun/kanriapp/kyosei-check.html) / [kanriapp/kyosei-check.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kanriapp/kyosei-check.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| ママ銀行 👀 | [開く](https://cetus.fun/kanriapp/mama-bank-view.html) / [kanriapp/mama-bank-view.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kanriapp/mama-bank-view.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| ママ銀行 | [開く](https://cetus.fun/kanriapp/mama-bank.html) / [kanriapp/mama-bank.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kanriapp/mama-bank.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| 通知センター | [開く](https://cetus.fun/kanriapp/notification-center.html) / [kanriapp/notification-center.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kanriapp/notification-center.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| きょうの記録 | [開く](https://cetus.fun/kanriapp/notification-today.html) / [kanriapp/notification-today.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kanriapp/notification-today.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| おてつだいポイント | [開く](https://cetus.fun/kanriapp/otetsuday-points.html) / [kanriapp/otetsuday-points.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kanriapp/otetsuday-points.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| おてつだい当番 | [開く](https://cetus.fun/kanriapp/otetsuday-toban.html) / [kanriapp/otetsuday-toban.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kanriapp/otetsuday-toban.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| 学校チェック 管理画面 | [開く](https://cetus.fun/kanriapp/school-check-admin.html) / [kanriapp/school-check-admin.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kanriapp/school-check-admin.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| 学校チェック送信テスト | [開く](https://cetus.fun/kanriapp/school-check-test.html) / [kanriapp/school-check-test.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kanriapp/school-check-test.html) | kids-app / main | 試験ページ（ファイル名）。本番・利用状況：未確認 |
| 学校チェック | [開く](https://cetus.fun/kanriapp/school-check.html) / [kanriapp/school-check.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kanriapp/school-check.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| からだパワー | [開く](https://cetus.fun/karada_power/index.html) / [karada_power/index.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/karada_power/index.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| 🎱 BINGO 抽選機 | [開く](https://cetus.fun/kids-app/bingo.html) / [kids-app/bingo.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kids-app/bingo.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| 🎱 ビンゴカード | [開く](https://cetus.fun/kids-app/bingocard.html) / [kids-app/bingocard.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kids-app/bingocard.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| ちいさい「っ」みつけ | [開く](https://cetus.fun/kids-app/chiisai-tsu.html) / [kids-app/chiisai-tsu.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kids-app/chiisai-tsu.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| ひっ算れんしゅう | [開く](https://cetus.fun/kids-app/hissan.html) / [kids-app/hissan.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kids-app/hissan.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| キッズアプリ | [開く](https://cetus.fun/kids-app/index.html) / [kids-app/index.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kids-app/index.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| 都道府県パズル | [開く](https://cetus.fun/kids-app/japan_map_quiz_v5.html) / [kids-app/japan_map_quiz_v5.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kids-app/japan_map_quiz_v5.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| かんじ書き順マスター | [開く](https://cetus.fun/kids-app/kanji-stroke-app.html) / [kids-app/kanji-stroke-app.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kids-app/kanji-stroke-app.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| 漢字れんしゅう | [開く](https://cetus.fun/kids-app/kanji_review.html) / [kids-app/kanji_review.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kids-app/kanji_review.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| 漢字れんしゅう | [開く](https://cetus.fun/kids-app/kanji_review_multi_grade_v1.html) / [kids-app/kanji_review_multi_grade_v1.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kids-app/kanji_review_multi_grade_v1.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| 5もんチャレンジ | [開く](https://cetus.fun/kids-app/keisan/5mon-challenge.html) / [kids-app/keisan/5mon-challenge.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kids-app/keisan/5mon-challenge.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| 計算フラッシュ | [開く](https://cetus.fun/kids-app/keisan/keisan-flash.html) / [kids-app/keisan/keisan-flash.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kids-app/keisan/keisan-flash.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| けいさんドリル | [開く](https://cetus.fun/kids-app/keisan_drill.html) / [kids-app/keisan_drill.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kids-app/keisan_drill.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| ことばあつめゲーム | [開く](https://cetus.fun/kids-app/kotoba-atsume.html) / [kids-app/kotoba-atsume.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kids-app/kotoba-atsume.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| ことばクイズ🌟 | [開く](https://cetus.fun/kids-app/kotoba-quiz.html) / [kids-app/kotoba-quiz.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kids-app/kotoba-quiz.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| 99×99マスター | [開く](https://cetus.fun/kids-app/kuku-99.html) / [kids-app/kuku-99.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kids-app/kuku-99.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| 九九マスター | [開く](https://cetus.fun/kids-app/kuku-app-v3.html) / [kids-app/kuku-app-v3.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kids-app/kuku-app-v3.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| 九九マスター | [開く](https://cetus.fun/kids-app/kuku-app.html) / [kids-app/kuku-app.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kids-app/kuku-app.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| おくすりタイマー🌈 | [開く](https://cetus.fun/kids-app/medicine-game.html) / [kids-app/medicine-game.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kids-app/medicine-game.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| ピンポンブザー | [開く](https://cetus.fun/kids-app/pinpon-buzzer.html) / [kids-app/pinpon-buzzer.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kids-app/pinpon-buzzer.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| ポイっ | [開く](https://cetus.fun/kids-app/poiQ.html) / [kids-app/poiQ.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kids-app/poiQ.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| ルーレット 1〜9 | [開く](https://cetus.fun/kids-app/roulette.html) / [kids-app/roulette.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kids-app/roulette.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| 世界の国と首都クイズ | [開く](https://cetus.fun/kids-app/sekai-quiz.html) / [kids-app/sekai-quiz.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kids-app/sekai-quiz.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| おみせやさん けいさんゲーム | [開く](https://cetus.fun/kids-app/shop_calc.html) / [kids-app/shop_calc.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kids-app/shop_calc.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| おみせやさん けいさんゲーム | [開く](https://cetus.fun/kids-app/shop_calc1.html) / [kids-app/shop_calc1.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kids-app/shop_calc1.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| とけい はじめてまなぶ | [開く](https://cetus.fun/kids-app/tokei-nyumon.html) / [kids-app/tokei-nyumon.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kids-app/tokei-nyumon.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| とけいタイムマシン | [開く](https://cetus.fun/kids-app/tokei-time.html) / [kids-app/tokei-time.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kids-app/tokei-time.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| 時計れんしゅう | [開く](https://cetus.fun/kids-app/tokei.html) / [kids-app/tokei.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kids-app/tokei.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| 漢字書き順プリントメーカー | [開く](https://cetus.fun/maker/10kanji-stroke-print-maker.html) / [maker/10kanji-stroke-print-maker.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/maker/10kanji-stroke-print-maker.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| ひっ算プリントメーカー 明朝体版 | [開く](https://cetus.fun/maker/1hissan-print-maker-mincho.html) / [maker/1hissan-print-maker-mincho.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/maker/1hissan-print-maker-mincho.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| ひっ算プリントメーカー | [開く](https://cetus.fun/maker/1hissan-print-maker.html) / [maker/1hissan-print-maker.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/maker/1hissan-print-maker.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| 九九プリントメーカー 明朝体版 | [開く](https://cetus.fun/maker/2kuku-print-maker-mincho.html) / [maker/2kuku-print-maker-mincho.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/maker/2kuku-print-maker-mincho.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| 九九プリントメーカー | [開く](https://cetus.fun/maker/2kuku-print-maker.html) / [maker/2kuku-print-maker.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/maker/2kuku-print-maker.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| 時計よみプリントメーカー | [開く](https://cetus.fun/maker/3clock-print-maker.html) / [maker/3clock-print-maker.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/maker/3clock-print-maker.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| お金・お買い物計算プリントメーカー | [開く](https://cetus.fun/maker/4money-print-maker.html) / [maker/4money-print-maker.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/maker/4money-print-maker.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| 都道府県プリントメーカー | [開く](https://cetus.fun/maker/5prefecture-print-maker.html) / [maker/5prefecture-print-maker.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/maker/5prefecture-print-maker.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| ことばプリントメーカー | [開く](https://cetus.fun/maker/6kotoba-print-maker.html) / [maker/6kotoba-print-maker.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/maker/6kotoba-print-maker.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| わり算筆算プリントメーカー | [開く](https://cetus.fun/maker/7warizan-print-maker.html) / [maker/7warizan-print-maker.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/maker/7warizan-print-maker.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| 文章問題プリントメーカー | [開く](https://cetus.fun/maker/8bunsho-print-maker.html) / [maker/8bunsho-print-maker.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/maker/8bunsho-print-maker.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| 計算プリントメーカー 明朝体版 | [開く](https://cetus.fun/maker/9keisanprint-maker.html) / [maker/9keisanprint-maker.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/maker/9keisanprint-maker.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| プリントメーカー | [開く](https://cetus.fun/maker/index.html) / [maker/index.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/maker/index.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| 筋肉貯金 | [開く](https://cetus.fun/muscle-bank/index.html) / [muscle-bank/index.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/muscle-bank/index.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| 家族用ポータル | [開く](https://cetus.fun/portal/index.html) / [portal/index.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/portal/index.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| クイズラボ | [開く](https://cetus.fun/quiz-lab/index.html) / [quiz-lab/index.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/quiz-lab/index.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| 大人の数学チャレンジ | [開く](https://cetus.fun/quiz-lab/math-quiz.html) / [quiz-lab/math-quiz.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/quiz-lab/math-quiz.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| S-BOX | [開く](https://cetus.fun/s-box/index.html) / [s-box/index.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/s-box/index.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| おうちアルバム｜わが家アプリ | [開く](https://cetus.fun/wagaya/album/index.html) / [wagaya/album/index.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/wagaya/album/index.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| アプリ一覧｜わが家アプリ | [開く](https://cetus.fun/wagaya/apps.html) / [wagaya/apps.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/wagaya/apps.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| わが家アプリ | [開く](https://cetus.fun/wagaya/index.html) / [wagaya/index.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/wagaya/index.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| 5もんチャレンジ | [開く](https://cetus.fun/wagaya/keisan/5mon-challenge.html) / [wagaya/keisan/5mon-challenge.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/wagaya/keisan/5mon-challenge.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| 計算アプリ | [開く](https://cetus.fun/wagaya/keisan/index.html) / [wagaya/keisan/index.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/wagaya/keisan/index.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| 計算フラッシュ | [開く](https://cetus.fun/wagaya/keisan/keisan-flash.html) / [wagaya/keisan/keisan-flash.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/wagaya/keisan/keisan-flash.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| おはじき暗算 | [開く](https://cetus.fun/wagaya/keisan/ohajiki-anzan.html) / [wagaya/keisan/ohajiki-anzan.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/wagaya/keisan/ohajiki-anzan.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| わが家アプリ | [開く](https://cetus.fun/wagaya/kids.html) / [wagaya/kids.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/wagaya/kids.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| わが家アプリ｜ママ | [開く](https://cetus.fun/wagaya/mama.html) / [wagaya/mama.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/wagaya/mama.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| わが家アプリ | [開く](https://cetus.fun/wagaya/old-home.html) / [wagaya/old-home.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/wagaya/old-home.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |
| 時間割｜わが家アプリ | [開く](https://cetus.fun/wagaya/timetable.html) / [wagaya/timetable.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/wagaya/timetable.html) | kids-app / main | 静的HTMLあり。本番・利用状況：未確認 |

## その他のリポジトリ・サイト

| 対象 | リポジトリ・関連ファイル | URL・状態 |
| --- | --- | --- |
| 日記・サイト | kids-appのdiary/（README・diary.html・hane/・social.html・js/等） | CNAMEファイルあり。現用URL・配信方法・保存APIは未確認。バックアップJSONを公開管理資料へ転載しない |
| 銀行・家計簿等の別コピー | nobankapp / mama-bank.html、mama-bank-view.html、kakeibo-app.html、kakeibo_gdrive.html、school-check.html、kyosei-check.html、iikoto1.html、iikoto2.html | 非公開。HTMLファイルの存在のみ確認。現用URL・移行／保管位置付けは未確認 |
| 日記等の別コピー | nosizuku-slowdays.github.io / index.html、diary.html、hane/、social.html、s-box/ | 非公開。現用URL・位置付けは未確認 |
| からだパワーの別コピー | test / karada_power/ | 公開repo。試験・本番どちらかは未確認 |

旧HOMEの`wagaya/data/apps.json`は旧銀行・旧ポイントを含みます。新HOMEの現用アプリ登録情報はhome-dbのapps等で管理されるため、このJSONを新HOMEの正本として編集しません。

## 2026-10-11 追加・改修予定

| アプリ | 利用URL（反映後） | 保存先・状態 |
| --- | --- | --- |
| 家系図 | https://cetus.fun/wagaya/apps/family-tree/ | kids-appの作業ブランチ。home-worker、home-db、非公開home-private。実装・ローカルテスト済み、本番未反映 |
| カレンダー共有拡張 | https://cetus.fun/wagaya/apps/calendar/ | 既存calendar-dbを維持し追加権限テーブルを使用。実装・ローカルテスト済み、本番未反映 |

詳細：[設計と導入手順](https://github.com/sizuku-slowdays/kids-app/blob/feature/calendar-family-tree-20261011/docs/main-work/calendar-family-tree.md)。既存アプリの状態表を本番反映済みへ変更しない。

カレンダーの追加改修：閲覧できる予定は登録者または所有家庭の管理者が変更可能。本人限定予定は管理者にも非公開。家系図の公開範囲は許可された家庭メンバーのみ。作業PR #3で実装、本番未反映。


### 2026-10-12：カレンダー通知のHOME連携
カレンダーの予定編集画面でHOME表示名による通知先と、HOME本人として端末を通知登録する入口を追加。URLは従来の /wagaya/apps/calendar/ を維持。旧通知センター自体は既存URL・機能を維持。本番Worker手動更新・端末配信確認待ち。


### 2026-10-12：家系図の夫婦間隔の修正
子ども3人が別世帯を持つ場合でも、祖父母を近くに表示する配置へ改修。自動試験8件通過。HOME Gitビルド後に家系図を再読込して確認。利用URL・DB・写真保存先の変更なし。実画面は利用者確認待ち。


### 2026-10-12：外食料金（新規HOMEアプリ）
名前：外食料金。通常URL：https://cetus.fun/wagaya/apps/dining-prices/ 。home-worker直URL：https://home-worker.sslowdayss.workers.dev/apps/dining-prices/ 。リポジトリ：kids-app / feat/home-auth-foundation。ソース：cloudflare/home-worker/public/apps/dining-prices/、src/dining-prices.ts。HOMEの個人セッション認証と家庭アプリ権限を使用。5区分・人数0人開始・店舗切替時の人数維持・全コース税込合計/最安差/任意2コース差・店舗/コース/価格編集。Git自動ビルドへの反映待ち。本番ログイン後と実機iPhoneの確認は未確認。


### 2026-10-12：外食料金・単品注文型
外食料金へ「ビフテキうえすたん ウエストコート姪浜店」を2店舗目として追加。通常/ランチ/テイクアウトのモード、カテゴリ、検索、12商品単位のページ送り、サイズ/種類選択、数量、小計、合計、画面下の注文入口。106商品・189価格選択肢（PDF6ページ全部）。商品/カテゴリ/価格/表示・非表示/計算方式を大人が編集しD1へ保存する。URLは同じ /wagaya/apps/dining-prices/。コード試験済み、Git自動ビルド後の本番実機は確認待ち。


外食料金：うえすたんにキッズプレート700円を共通メニューから追加。店舗専用PDF106商品とは別の補足1商品。

### 2026-10-14：まいにち漢字3文字
- 利用URL：https://cetus.fun/wagaya/apps/daily-kanji/。
- 正本：sizuku-slowdays/kids-app / feat/home-auth-foundation / cloudflare/home-worker。
- HOME共通認証、1日3文字、日本時間、ユーザー別D1。図鑑・書き順再生・保護者の学年/学習確認。
- 1〜3年440文字＋進級用4〜6年を含む全1026文字。既存の漢字アプリを再利用した新規教材で、旧アプリは上書きしない。
- コード/ローカル試験済み。本番ビルド・ログイン済みiPhone/Android/PCでの表示確認は未確認。


## 2026-10-15 HOME下部リンク

HOME下部の「以前のHOME」を「🎮 キッズアプリ一覧」に変更。リンク先は https://cetus.fun/kids-app/ （HTTP取得・title「キッズアプリ」を確認）。旧HOME自体や既存アプリ・認証・DBは変更なし。home-mountテストの期待リンクも更新。漢字アプリ小学4年生の表示は利用者確認済み。



## 2026-10-15 つうちょう現金機能

つうちょうの既存URLに、お小遣い自動入金・利息・おさいふ・本人の大人cash口座・未払い照合を追加実装。作業ブランチ feature/passbook-cash-20261015。テスト済み、本番未反映。 詳細は[設計・検証・反映手順](passbook-cash-20261015.md)。

## 2026-10-15 キッズ一覧といいことポイント

旧ママ銀行/旧ポイントの一覧はmainで整理済み。いいことはHOME認証の新入口 /wagaya/apps/good-deeds/ を作業ブランチに実装し、未反映。旧2カード統合・旧HTML転送も別ブランチで準備。 [詳細と残作業](good-deeds-20261015.md)。


## 2026-10-16 00時台 JST 確認更新（上記の保留状態を更新）

つうちょうPR4は2a83a28で統合し、10月15日18:01の自動デプロイ成功を利用者が確認。変更前後の全既存passbook行照合はok=true/issues=[]。本人の大人現金口座作成・お手伝い報酬も利用者確認済み。お小遣い5回設定・利息ONの利用者報告あり。おさいふは利用者希望で後回し。10月14日3件の補填は根拠不足のため未処理を継続。初回月次自動処理は未確認。

旧いいことWorkerの提示コードはGET/POST/DELETEのiikoto_records操作のみ、owner固定コード照合でHOME認証なし。DashboardのDB bindingはmama-bank-dbと利用者確認。旧記録を残し、新しいgood_deed_*台帳を0開始する方式を維持。10月16日00:17、旧DBのiikotoテーブル確認・最新home-dbエクスポートと整合性・両バックアップハッシュ保存がすべてOKとの利用者報告。本番移行は未実施。

今回の統合は0018金融機能と0019いいことの両方を保持する。旧API保護・新画面の本番反映・実アカウント権限確認・旧リンク切替は残作業。旧DBやつうちょうへのリセットは実施しない。


## 2026-10-16 学校じゅんび（準備）

学校じゅんび `/wagaya/apps/school-prep/` を独立ブランチで実装。HOME認証・本人/保護者・手入力確定・宿題/夜/朝のチェック・30登校日集計。AI/ランク/報酬は今回保留。本番未反映。 詳細：[仕様・試験・導入ゲート](school-prep-20261016.md)。


## 2026-10-16 学校準備：登校日の既定値・宿題初期項目

- 通知Worker更新完了、HOME PR8のBuild成功（12:13）と実際の段階全完了通知到着を利用者が確認。通知DB前後照合ok、既存通知4表不変。HOME照合の家系図・user_apps差分は利用者が実操作を報告。つうちょう・いいことポイントは照合上不変。祖母登録人物の表示問題は別件として未解決。
- 今回の修正：次の登校日は月〜金を既定とし、登録済みの各日最新版の登校日／休み指定を優先。土曜授業は指定可能。未来の遠い登録が直近平日を飛ばさない。祝日・振替休日・長期休みの自動判定は未実装、保護者が各日を休みにして確定する。
- 夜の表示日・APIのチェック許可日を同じ判定に統一。未登録なら持ち物は未登録のまま、DBへ仮予定を作らない。新規日付の登校日チェックも平日のみ既定ON。
- 宿題新規入力欄に漢字：／計算：／音読：を初期表示。既存版は上書きしない。項目名だけの空行は確定対象から除外。
- DBマイグレーション・通知Worker・Cron・既存データの変更なし。HOMEのコード更新のみ。
- 検証：TypeScript、Wrangler dry-run、学校準備API統合、曜日・例外単体、DOM（初期項目・空項目除外・既存内容保持）合格。本修正の本番Build・実機確認は未確認。


## 2026-10-16 ごほうびプレゼント（本番未反映）

つうちょうの既存URLへごほうびプレゼント申請/承認を準備。独立ブランチのみ、本番未反映。 [設計・テスト・導入ゲート](passbook-gifts-20261016.md)。


## 2026-10-16 通帳表示・A4印刷（本番未反映）

既存つうちょうに「通帳表示・印刷」を準備。独立ブランチのみ、本番未反映。ママ銀行/おさいふ/ポイント別の帳面、全履歴/年月/期間、A4横片面二つ折りに対応。 [設計・検証・導入手順](passbook-book-20261016.md)。


## 2026-10-16 家系図の日付入力改善
人物・関係の日付入力で月日1桁/スラッシュ/全角数字を既存のYYYY-MM-DD形式へ正規化。年・年月のみと空欄も維持。西暦なし・存在しない日付は項目名と具体的な案内をダイアログ内に表示し、APIエラーも保存ボタン付近に表示。既存DB・権限・API・R2の変更なし。日付検証12ケース通過。対象：family-tree/app.js,index.html。HOME自動Build成功・実機確認は未確認。


## 2026-10-16 家系図の日付選択・スラッシュ表示
生年月日・命日・関係の開始日/終了日にブラウザ標準date pickerの「📅 選ぶ」を追加。入力表示はYYYY/MM/DD、手入力の年/年月のみ・空欄も維持。API送信時は従来のハイフン形式へ変換し、既存保存データを更新しない。年齢表示はスラッシュ入力からも計算。DB/API/認証/R2変更なし。Chromiumで4項目のpicker、選択反映、スラッシュ正規化、既存値、年のみ、空欄、不正入力案内、保存形式、390px幅のはみ出しなし・選択欄46pxを確認。iOSの標準選択UIと本番Build成功は未確認。対象：family-tree/app.js,index.html,style.css。



## 2026-10-16 外食料金：ヌルボン福重店・店舗間比較

- 利用者が福重店を指定。公式店舗ページ https://www.nurubon.co.jp/tenpo/fukushige.html からリンクされた https://www.nurubon.co.jp/img/tenpo/pdf/5ten_tabe.pdf の現行画像を確認（古い非www版の抽出結果は料金が異なるため不採用）。
- 食べ放題5料金：お手軽120分/90分、ヌルボン、極味、国産牛厳撰。大人/65歳以上/高学年/低学年/4歳〜未就学児/3歳以下は公式画像と照合。
- 中高生専用料金は公式表に掲載なし。入力案の国産牛厳撰3,454円は高学年価格。中高生の5価格をnull（確認待ち）で保持し、参加時は合計を出さない。大人料金への推測置換もしない。家庭の大人が確認後に料金編集可。
- 共通人数は7区分。ウエストへの計算時のみ高低学年を小学生、未就学児を幼児へ正確に合算。ウエストの保存済み5区分の料金・うえすたんの商品は不変。
- 食べ放題店舗の全コースを一覧比較。ヌルボンのみ飲み放題オプションあり。各カードに飲み放題の包含を表示（ウエストは未登録の飲み放題料金を推測しない）。
- 飲み放題：ソフト550円、4歳〜未就学児110円、3歳以下0円。ビールなし1,738円/あり2,178円。両アルコールプラン混用不可。20歳以上の飲酒人数を明示し、その他全員ソフトとして集計。90分でも同額。料金編集可。
- HOME既存認証/家庭別権限を維持。既存のdining_price_states JSONへ店舗のみ一度追加。dining_price_backupsへ変更前の全店舗JSON・revisionをD1 batch内保存し、revision比較とdining_price_importsの一意キーで再追加/競合上書きを防止。削除後の自動復活なし。新規テーブル/マイグレーション/Cron/Bindings変更なし。金融・通知テーブルを変更しない。
- URL：/wagaya/apps/dining-prices/?view=compare
- 変更：src/dining-prices.ts、src/dining-nurubon.ts、public/apps/dining-prices/{app.js,calculator.js,index.html,style.css}、test/dining-{prices,nurubon}.test.mjs。
- 検証：TypeScript、Wrangler dry-run、HOME関連29件合格。Chromium390/1366pxで人数変更/店舗切替/比較/飲み放題/確認待ち/価格保存/はみ出しなしを確認。既存ウエスト計算・うえすたん計算、認証/家庭分離/子どもの編集拒否、旧価格保持、追加前バックアップ、再追加防止、保存競合をローカルD1で確認。本番残高でテスト入金なし。
- 本番：GitHub統合前の実装・ローカル検証時点。Cloudflare Build成功、実iPhone確認、中高生料金の店舗確認は未確認。


## 2026-10-18 複数ファミリー改修：第1段階（本番未変更）
[調査・権限表・移行計画・バックアップ手順](multi-family-20261018.md)。現在の5人は同じ1家庭のまま維持。HOME正本a5c8d17を調査。単一家庭のcalendar_config、漢字の大人=保護者判定、旧家計簿の共通パスワード、HOME固定リンク/自動アプリ付与を変更対象に整理。既存の通帳とプレゼントは別家庭/共有ownerからの直接APIを拒否することを合成5人＋別家庭＋sharingのローカルD1で確認。家系図APIに登録者フィルターはなく、祖母の実データが見えない原因は未特定。バックアップ監査Python3件とAPI再現1件が合格。独立ブランチ、監査・資料・テストのみ。第1段階時点では実監査待ちだった。後続の実監査と実装状況は末尾の更新を参照。本番デプロイなし。


## 2026-10-18 更新：複数家庭・HOME直接編集（実装準備済み、本番未反映）

- HOME：本人の表示・よく使う・順番を編集完了時に一括保存。長押しドラッグ、PCマウス、タップ移動、非表示、キャンセル。現在のuser_apps/home_preferencesを初期値にする。子どもの代理編集は所属家庭のowner/adminだけ。固定の祖父母preset UIは廃止するが、現在の祖父母の設定は保持する。
- ファミリー管理：予定URL `/wagaya/groups`、招待参加 `/wagaya/join#<token>`。新規家庭作成・家庭参加・共有参加を区別。現在の5人は同じG1のまま。新家庭はcalendar/notificationだけで開始し、通帳等は作らない。
- カレンダー：新利用者はHOME IDで自動識別、既存5人は旧IDを保持。共有グループを名前で選択し、別グループへの共有は承認制。脱退後の閲覧・変更・削除・通知を拒否。
- 新家庭の通知カード：旧通知センターに接続せず、HOME認証付き `/wagaya/apps/notification/` で本人の端末登録だけを行う。既存5人の通知センター導線は変更しない。
- 漢字：大人の一般メンバーというだけでは子どもの学習管理を許可しない。家庭owner/adminを保護者とする。学習記録は変更しない。
- 家系図：現在の20人は同一家庭内で全5人の基準人物と連結。未表示の実原因は未確定。家系図の共有グループ対応は未実装、人物移動・統合なし。

本番反映・招待有効化・iPhone実機確認は未実施。[詳細・反映順序](multi-family-20261018.md)。


## 2026-10-20 学校じゅんび拡張（実装・ローカル検証、本番未反映）
子ども別の宿題テンプレート、確認付き月〜金まとめ登録、既存時間割での認証付き宿題確認と相互リンクを追加。URLは維持。詳細：[設計・テスト・反映ゲート](school-templates-20261020.md)。既存の時間割画像の保存方式・学年は変更しない。


## 2026-10-20 追記：本番照合と日付付き曜日見出し

初回拡張：PR14 merge 506651352efe94861c03f4b34b61e1c2d470ad66、HOME Build 93666357-e7f0-4259-a895-2c31b4ba61ed成功、Version 61f5720c-5a8b-4a9d-9d27-b1412c809900。利用者の前後照合はALL OK、旧行・スキーマ一致、新2表追加。初期テンプレート設定も利用者報告済み。

続報：「月曜日（19日）」等の見出しが未分類となる不具合を修正。weekly-core.jsで「火曜(10/20)」「水曜日（2026/10/21）」も扱い、省略年月は対象週から補完した上で日付・曜日を照合。対象週外・矛盾・別年は後続本文も未分類に保つ。年/月またぎも検証。実際の宿題本文は公開資料やテストへ保存しない。

パーサー3件＋学校週登録API1件、TypeScript、Worker dry-run、Chromium390/768/1280幅の合成画面テスト合格。DB/保存API/認証/通知/Cron/R2/他Workerの変更なし。本修正のBuild成功・利用者の再貼付結果はこの記録時点で未確認。兄妹招待・カレンダー共有は保留を維持。


## 2026-10-20 カレンダーの複数選択（本番未反映）

カレンダーの通知タイミングと「誰の予定？」を複数チェック式へ。URL維持、既存単一設定を保持。実装・ローカル検証済み、本番未反映。 [設計・試験・導入手順](calendar-multi-20261020.md)。


## 2026-10-21 学校じゅんび：子どもの日付選択

学校じゅんび `/wagaya/apps/school-prep/`：子どもにも日付選択・前の日/今日/次の日を表示。過去の日の宿題・持ち物を確認/完了/取消できる。手動で選んだ日はタブ切替・画面復帰でも維持する。


## 2026-10-28 つうちょう：複数人・複数回・過去日のお手伝い（本番未反映）

つうちょうのお手伝いを複数人・1人複数回・過去日登録に対応する実装を準備。登録済みの作業も再選択でき、作業日別の完了一覧と未払い再処理を追加。各人へ現在の設定額×回数を付与。URL維持。本番未反映。[設計・試験・バックアップ手順](passbook-repeat-20261028.md)。


## 2026-10-29 つうちょう：付与履歴の取り消し

既存つうちょうの履歴に管理者用「この付与を取り消す」を追加。新旧お手伝い/手動付与を1件ずつ逆仕訳し、取消済み表示。実装・ローカル検証済み、本番未反映。 [操作・設計・確認手順](passbook-reversals-20261029.md)。


## 2026-10-29 からだカレンダーの入口

既存ファミリーのHOME下部「いつもの／からだ・お薬」に、🌸からだカレンダーへの入口を追加。リンク先は https://cetus.fun/kanriapp/karada_calendar.html 。現行の別ログインを使用する。


### 2026-10-31：外食料金・回転寿司のお皿計算
既存URL `/wagaya/apps/dining-prices/` の店舗一覧の前に、税込単価×枚数の計算を追加。単価追加・行削除・枚数の直接入力/±・単価を残した枚数リセット。家庭ID別のlocalStorageに端末保存（端末間同期なし）。店舗料金D1/API/認証/他アプリは変更しない。単価は店頭表示を利用者が入力し、公式料金の仮登録はしない。単体4件とChromiumで計算・復元・入力不正・行追加削除・家庭切替・320/390/768/1280px・既存食べ放題・保存不可時を確認済み。本番反映はGit自動Buildの確認待ち、iPhone実機は未確認。からだカレンダーHOME連携は利用者指示により保留を継続。


## 2026-10-30 からだカレンダーのHOME本人連携（本番未反映）

からだカレンダーのHOME版を独立ブランチで実装。本番未反映。予定URL https://cetus.fun/wagaya/apps/body-calendar/ 。既存本人の明示連携と新しいHOME利用者の専用記録先を作成できる。 [設計・試験・反映手順](body-calendar-home-integration-20261030.md)。


### 2026-11-02：からだカレンダーHOME連携の反映開始
利用者が最新のhome-db/calendar-dbバックアップ取得・実バックアップでの移行予行確認の成功、calendar-db追加6表の適用、固定版9a4be6391ad24253fa6b07fa63c9a11b8525aad4のcalendar-workerへのDeploy完了を報告。HOMEへ同版の機能を統合し、既存の回転寿司お皿計算を保持。本番のHOME自動Build成功と、追加SQL適用後の既存データ照合・本人を明示した旧アカウント連携・実機確認は未確認。照合前は新規記録・プロフィール作成・本人連携を行わない。

統合版の再検証：TypeScript・Worker dry-run、からだカレンダーAPI/画面・家族招待・HOME並び順・食べ放題/お皿計算の23件、バックアップ照合Python2件が合格。HOME Buildと利用開始前照合は次の段階。


### 2026-11-02：からだカレンダーの予測・周期分析・予定確認を拡充
利用者が編集修正の成功と過去4か月分の入力を報告。HOME画面で次回開始日・残り日数・予測期間・観測された開始日の幅を明示し、月カレンダーで記録/予測/開始幅/今日/メモを区別。前月/翌月/今月/予測月への移動、日付から新規記録、プール・旅行・学校行事の日との重なり確認、平均周期/日数/幅・直近6周期グラフと計算説明を追加。
計算は権限確認済みの本人レコードをブラウザ内で使用。2回以上の異なる開始日から直近6間隔の平均を計算。終了日未入力でも周期に使用し、期間は終了済み直近6回の平均（終了済みがなければ日数を捏造しない）。同日開始は重複除外、未来/不正日付は計算対象外、終了期間の重なりは予測停止・確認案内。予測日超過時は未記録の周期を捏造して未来へ繰り返さない。終了日不明のカレンダー表示は開始日だけとし、古い未完了記録が全月を着色することを防ぐ。
大人の自分自身に限り折りたたみの排卵時期/PMS関連の参考を追加。NHS PeriodsとRCOG Managing premenstrual syndromeを参照した日付の単純な引き算であり、診断・排卵確認・避妊の用途には使えない旨を画面内に明記。子どもや保護者が子どもを見る画面にはこの大人向け説明を表示しない。
DB・calendar-worker・権限・共有・通知設定の変更なし。健康データの端末保存/外部送信も追加しない。旧予測APIは維持し、追加表示は本人レコードから計算。既存の記録をそのまま使用する。公開用変換後JSで追加POST/編集PUT/削除DELETEを回帰検証。関連25件合格、Chromiumで320/390/768/1280px、実際のmountedHome変換、予測日から記録POST、子ども画面での大人用非表示・JSエラーなしを合成データで確認。本番Build/実機は確認待ち。


### 2026-11-07：HOME家計簿の予定・楽天CSV（本番未反映）

HOME家計簿に月別の固定費/カード予定、選択式の旧固定費引き継ぎ、PINK/VISA CSV確認取り込みをローカル実装。本番未反映。 [修正内容・検証・残作業](budget-schedules-csv-review-20261107.md)。


### 2026-11-09：楽天CSVの支払月確認（本番未反映）

提供CSVの構成を読み取り専用で確認。手数料列の別名と未確定支払月の判定、請求月の一致確認を追加。実明細・ファイル名はリポジトリへ保存しない。合成データの関連53件合格。本番バックアップ・隔離復元・画面確認と反映許可は引き続き必要。[詳細](budget-schedules-csv-review-20261107.md)。


### 2026-11-09：翌月以降の利用を取り込む（最新・本番未反映）

「翌月以降」も請求月未確定として保存し、開始日以降の利用を支出・カード未払金へ一度だけ反映。請求月の設定/確定CSV再取り込みでは金額を再計上しない。半角・全角店名の照合、分類再利用、年越し、確定済み保護を検証。関連60件合格。目視/実機・実バックアップ復元・本番確認/許可は残る。[詳細](budget-schedules-csv-review-20261107.md)。


## 2026-11-13 HOME家計管理の資金繰り・固定費終了管理

HOME家計管理のカード利用額、資金繰り、固定費終了条件を開発ブランチに追加。本番の表示と操作は未確認。詳細は作業履歴を参照。


## 2026-11-14 HOME家計管理の月末資金繰り

家計管理のホームで今月末までの必要額を口座・期限別に表示し、翌月以降は折りたたみ。開発ブランチで実装。


## 2026-11-16 HOME家計管理の月末残高の内訳

家計管理のホームで月末残高見込の直下に当月だけの内訳を追加。翌月以降の不足見込も月ごとに表示。


## 我が家からプリントメーカーを開く

我が家ホームの「キッズアプリ一覧」の隣に、紙の学習プリントを作成できる [プリントメーカー](https://cetus.fun/maker/) へのリンクを追加。


## 2026-11-17 時間割の宿題欄

時間割の「この週の宿題」は初期状態で閉じ、見出しを押すと開く。


## 2026-11-17 HOME家計管理の資金見込の照合

HOME家計管理で、残高見込の集計対象と除外された予定を表示し、未確認項目があると使用可能額を算出不可として表示する。


## 2026-11-17 HOME家計管理の引落月別収支

家計簿ホームに当月・翌月の引落月別収支を追加。前月給与、当月手当、銀行・現金・カードの支払い、繰り越しを表示。

## 2026-11-17 HOME家計管理の目的別積立

家計管理の「積立」タブに目標一覧・予定・実績を追加。「カード」タブから今後のカード利用日・請求月・引落月を管理する。URLは従来どおり。本番未反映。

## 2026-11-17 HOME家計管理の口座別資金繰り

口座一覧と詳細で当月を中心に前後12か月を選択し、月初・月末残高、入金・引落・振替予定、追加準備額と期限を確認する。

## 2026-11-18 HOME家計管理の口座別通帳表示

口座タブでは口座名、残高、追加準備額、その根拠と時系列の明細を同じカードに表示する。入出金や残高編集への入口は「口座を管理」に分ける。


### 2026-11-24 外食料金・カリフォルニアステーキ 野方店

外食料金の注文式店舗にカリフォルニアステーキ 野方店を追加。既存の外食料金URLから選択。


### 2026-11-26 おしゃべりへの入口

我が家に対象アカウント限定で「おしゃべり」への入口を追加する準備。リンク先は既存のおしゃべり。


## 2026-11-27 家計簿：収入見込みと翌月カード予算

HOME家計簿に翌月の収入見込み・カード追加利用予算を開発実装。既存HOME内に統合。新規アプリ・公開URL・権限の追加なし。 [設計・検証](budget-income-outlook-20261127.md)。

## 2026-11-27 HOME家計簿：楽天CSV重複除外・立替

feat/home-auth-foundation（起点 2a73480）の家計簿のみ改修。既存のCSV識別番号を優先し、同一カード・日付・正負金額・正規化店名の既存明細を件数単位で照合。登録済みの分類・残高・履歴は保持。新規CSV支出から立替先を指定し既存の立替精算に連携。DBスキーマ・Worker設定変更なし。家計簿単体94件合格、本番ビルド・反映・実データ確認は未確認。
口座タブでは口座名・残高・追加準備額・時系列の明細を同じカードに表示する。入出金や残高編集への入口は「口座を管理」に分ける。開発ブランチに実装済み。本番未反映。

## 2026-11-18 HOME おせっかい通知

HOMEの子ども別通知・保護者設定を追加。学校じゅんび、1分お薬タイマー、からだパワー、九九等の既存アプリへ誘導。 [設定・検証・反映手順](osekkai-20261118.md)。


### 2026-11-28 おせっかい通知の統合

旧ママ通知センター（mainのkanriapp/notification-center.html）とHOME通知画面におせっかい設定を同一画面内で表示。子ども側はHOMEのお誘いを維持。

### 2026-12-08：まいにち漢字3文字の保護者表示
HOMEに保護者向けの入口を追加。子ども別に当日の3文字・確認状況・覚えた漢字一覧を表示。


### 2026-12-13：楽天カードCSVの自動取り込み
楽天PINK・VISAは、ファイル選択と新規明細の一括取り込みで登録。通常は請求月・選択欄・分類の入力が不要。


### 2026-12-13：楽天カードの表示名
HOME家計簿の楽天カード表示名をPINK6464・VISA6325へ統一。楽天CSVは共通の取り込み口から受け付け、ファイル名の末尾でカードを選択。


## 2026-12-13 HOME家計簿 STEP 01 楽天CSV

楽天カードCSVはカード画面の「利用明細CSVを取り込む」1か所。PINK6464とVISA6325をファイル名で振り分ける。


## 2026-12-14 HOME家計簿 STEP 02 共通UI

HOME家計簿の共通UIを更新。収支・口座・カード利用・固定費・入出金予定・CSV確認に共通の明細表を使用。入口URLと本人限定の利用条件は従来どおり。


## 2026-12-14 HOME家計簿 STEP 03 統合収支一覧

HOME家計簿の「収支」でカード利用、現金・口座、入金、振替、カード引落、立替精算、返金・取消を横断。初期状態は当月・全対象。本来の各操作は明細から開ける。


## 2026-12-14 HOME家計簿 STEP 04 立替管理

HOME家計簿に「立替」タブを追加。未精算・一部精算・精算済みと相手別残額を表示し、統合収支の立替明細からも開ける。

## 2026-12-14 HOME家計簿 STEP 05 口座・現金

「口座」から銀行口座、現金保管場所、月別の予定と残高、入出金履歴を確認できる。保管場所の追加・名称変更・非表示、数えた残高の更新、資金移動、立替回収先への指定に対応。

## 2026-12-17 HOME家計簿 STEP 06

「予定」に定期収入、臨時入金、固定費、カード引落、銀行・現金の支払、資金移動を集約。月別の確定・取消・スキップを表示する。

## 2026-12-17 HOME家計簿 購入予定リスト（レビュー待ち）

本人限定の家計簿に「購入予定」タブを追加。未購入・購入済み・優先度・予定額・支払元・日付・既存の明細との照合を管理。ホームには従来の残額と購入予定考慮後の試算を別表示。本番反映・実機は未確認。

## 2026-12-17 HOME家計簿 STEP 07

ホームの先頭に直近の資金準備期限を置き、「資金繰り」で月切替、口座別の推移、当月末・翌月への残高見込みを確認する。

## 2026-12-18 HOME家計簿 STEP 08

ホームとカード画面にPINK6464・VISA6325共通の使用可能額を表示。カード別の利用額、請求月・引落日・口座、仮登録とCSV照合を追加。購入予定リストは本番ブランチに含まれる既存実装を使用。

## 2026-12-18 HOME家計簿 STEP 09

本人限定の家計簿に「年間一覧」を追加。12か月比較、年切替、分類・口座の展開、元明細への移動に対応。

## 2026-12-18 HOME家計簿 STEP 10

最初の画面をカード共通使用可能額、資金準備、月別収支、口座・現金、カード別利用・請求、要確認の順に整理。楽天CSVと登録・確認メニューを上部に配置し、年間一覧を含む主要画面へのナビゲーションを維持。

## 2026-12-22 HOME家計簿 支出入力

「＋ 支出」と立替の新規入力に簡易フォームを使用。保存後は次の支出を続けて入力できる。

## 2026-12-22 HOME家計簿 月別家計表

家計簿ヘッダーから本人限定の月別家計表へ移動し、登録予算・実績と口座残高を月単位で確認できる。

## 2026-12-22 HOME家計簿 月別家計表の直接操作

予定・実績の追加、明細の変更、当月の残高確認を表内モーダルで開く。

# Worker対応表

調査日：2026-10-09、追加照合：2026-10-11。GitHubと利用者提供のDashboard／スキーマを確認。提示されたBindingsは下記に反映。Cloudflareアカウントの全Worker一覧・公開ルート・Secret値・最新デプロイは未確認です。コードに参照があるWorkerだけを列挙し、アカウント全件とは扱いません。

| Worker名 | 担当アプリ／API | D1 | R2 | ソース・確認範囲 |
| --- | --- | --- | --- | --- |
| home-worker | HOME、つうちょう、HOME版筋肉貯金、食事チェック、カレンダープロキシ、遊ぶやくそく入口。/api/*、/media/*、/apps/* | DB→home-db、LEGACY_DB→mama-bank-db | PRIVATE_FILES→home-private | [cloudflare/home-worker/wrangler.jsonc](https://github.com/sizuku-slowdays/kids-app/blob/9cf5cb27197e851d91a5e9f9146da76cf9fc1dbb/cloudflare/home-worker/wrangler.jsonc)。設定と2026-10-11の提供Bindingsを確認。最新Version／公開ルート未確認 |
| calendar-worker | 家族カレンダー、からだカレンダー。https://calendar-worker.sslowdayss.workers.dev。HOMEからCALENDAR_SERVICEで呼出 | DB→calendar-db（2026-10-11提供設定）。DB ID：未確認 | このソースではR2 binding使用を確認できない。実設定：未確認 | [cloudflare/calendar-worker/calendar-worker.js](https://github.com/sizuku-slowdays/kids-app/blob/9cf5cb27197e851d91a5e9f9146da76cf9fc1dbb/cloudflare/calendar-worker/calendar-worker.js)。設定ファイルなし。HOME_AUTH接続が必要 |
| mama-bank-api | 旧銀行、家計簿、学校記録、日記、ビンゴ等。https://api.cetus.fun/api/* | env.DB使用。HOME側の旧DB参照はmama-bank-db。旧Workerの実binding先：未確認 | ソース上R2使用未確認。実設定：未確認 | [cloudflare/home-worker/legacy-retirement/mama-bank-api.js](https://github.com/sizuku-slowdays/kids-app/blob/9cf5cb27197e851d91a5e9f9146da76cf9fc1dbb/cloudflare/home-worker/legacy-retirement/mama-bank-api.js)と同READMEでWorker名・APIを対応付け |
| otetsudai-api | 旧お手伝い・ポイント・交換商品。https://otetsudai-api.sslowdayss.workers.dev/api/* | env.DB使用。実DB名・旧銀行と同一DBか：未確認 | 商品画像はrewards.image_url（data URL等）。商品画像用R2は旧実装にない | [cloudflare/home-worker/legacy-retirement/otetsudai-api.js](https://github.com/sizuku-slowdays/kids-app/blob/9cf5cb27197e851d91a5e9f9146da76cf9fc1dbb/cloudflare/home-worker/legacy-retirement/otetsudai-api.js)、REWARD_IMAGES.md |
| wagaya-album-api | アルバム。https://wagaya-album-api.sslowdayss.workers.dev | DB→wagaya-album-db（2026-10-11提供設定） | ALBUM_MEDIA→wagaya-album-media（同日提供設定）。公開設定未確認 | [wagaya/album/config.js](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/wagaya/album/config.js)、app.js。API側ソースはkids-appツリーに見つからない。2026-10-11の提供コードを調査。画像配信が認証前に分岐するため家系図ではそのURLを流用しない |
| notification-center-api | 通知センター・薬・学校／矯正からの通知。https://notification-center-api.sslowdayss.workers.dev | 未確認 | 未確認 | [kanriapp/notification-center.html](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/kanriapp/notification-center.html)。API側ソース・設定未確認 |
| iikoto-api | いいこと記録／管理。https://iikoto-api.sslowdayss.workers.dev | 未確認 | 未確認 | kanriapp/iikoto1.html、iikoto2.html、iikoto-admin.htmlで参照。API側未確認 |
| bar-api | 幻水酒場。https://bar-api.sslowdayss.workers.dev | 未確認 | 未確認 | mainのbar/index.htmlで参照。API側未確認 |
| rain-proxy | 草原のレイン。https://rain-proxy.sslowdayss.workers.dev | 未確認 | 未確認 | mainのbar2/index.htmlで参照。API側未確認 |
| rain-v2-proxy | 草原のレインv2。https://rain-v2-proxy.sslowdayss.workers.dev | 未確認 | 未確認 | mainのbar3/rain-v2.htmlで参照。API側未確認 |
| haro | はろーぼくじょう。https://haro.sslowdayss.workers.dev/api/chat | 未確認 | 未確認 | mainのharo/hello-bokujou.htmlで参照。API側未確認 |
| muscle-bank-worker | 独立版用の認証アダプター案。/api/muscle-bank | DB→muscle-bank-db。ただしIDがREPLACE_WITH_NEW_D1_ID | PHOTOS→muscle-bank-private（設定上の予定） | [cloudflare/muscle-bank-worker/wrangler.jsonc](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/cloudflare/muscle-bank-worker/wrangler.jsonc)。設定未完成。本番利用・リソース作成は未確認。HOME版と混同しない |
| 未確認（からだパワーAPI） | cetus.fun/api/karada-power（端末トークン使用） | UIにD1接続実装あり。DB名未確認 | 未確認 | [karada_power/app.js](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/karada_power/app.js)。URLからWorker名を推測しない |

## home-workerの接続と公開経路

| 設定項目 | GitHubで確認できた値 |
| --- | --- |
| エントリー | src/index.ts、compatibility_date=2026-10-01、nodejs_compat |
| 静的Assets | public、binding=ASSETS、run_worker_first=true |
| ルート | cetus.fun/wagaya/*、asobu.cetus.fun（custom_domain） |
| workers.dev | workers_dev=true |
| サービス | CALENDAR_SERVICE→calendar-worker、LEGACY_BANK_SERVICE→mama-bank-api、LEGACY_CHORE_SERVICE→otetsudai-api |
| 定期実行 | 15 18 * * *／0 15 * * *（UTC）。handlerはお手伝い進行と認証試行／期限切れセッションの掃除 |
| HOMEビルドの文書上の手順 | feat/home-auth-foundation、Root directory=cloudflare/home-worker、Deploy command=npx wrangler d1 migrations apply home-db --remote && npx wrangler deploy |

Build接続ブランチ・Root directory・Preview builds・実際のcron登録はDashboard未確認。READMEの手順と本番設定を区別してください。

calendar-workerはHOME_AUTH→home-workerを使用。通知連携はNOTIFICATION_API、NOTIFICATION_API_URL、NOTIFICATION_APP_PASSWORDをソースで参照していますが、接続先NOTIFICATION_API→notification-center-apiは2026-10-11提供設定で確認。URL・Secret値は未確認です。

`asobu.cetus.fun`はhome-worker内で外部Sitesへ代理転送する別経路です。HOMEアカウントのデータが外部サービスへ一体化しているとは扱いません。

## 反映方法と注意

HOMEはGitビルド用設定あり。calendar-workerと旧銀行／旧お手伝い2本はREADMEにDashboardへの全文配置手順あり。コミット成功だけでは手動Workerの反映完了としません。

旧2本のHOME_PASSBOOK_MIGRATED=1は対象銀行／ポイント経路を停止するゲートです。家計簿など他のapp-data利用経路まで停止する設定ではありません。現在の実設定値は未確認。稼働後にゲートを戻して二重管理しないでください。

## 2026-10-11 Dashboard提供情報で確認できた接続

home-workerのASSETS、CALENDAR_SERVICE→calendar-worker、LEGACY_BANK_SERVICE→mama-bank-api、LEGACY_CHORE_SERVICE→otetsudai-api、DB→home-db、LEGACY_DB→mama-bank-db、PRIVATE_FILES→home-privateを確認。home-privateはPublic Access Disabled。calendar-workerはDB→calendar-db、HOME_AUTH→home-worker、NOTIFICATION_API→notification-center-api。wagaya-album-apiはDB→wagaya-album-db、ALBUM_MEDIA→wagaya-album-media。DB UUID・未提示Secret・全Worker一覧等は[確認構成](https://github.com/sizuku-slowdays/kids-app/blob/feature/calendar-family-tree-20261011/docs/main-work/calendar-family-tree.md)に明記。

家系図はhome-worker内へ追加し、新規Worker/R2/別D1は作成しない。本番反映は未実施。

2026-10-11追加調整：新公開範囲が旧通知方式で扱えない対象だけ停止。既存通知と従来共有＋表示名のみの変更は継続。通知設定は保持し、停止理由を分離。新しいBinding・DB・R2の追加要求はない。本番未反映。


### 2026-10-12：notification-center-api（利用者提供コード・Bindings確認）
DB → notification-center-db。HOME_AUTH → home-workerを利用者が追加済み。HOME側のNOTIFICATION_SERVICE → notification-center-apiは今回Wrangler設定へ追加。既存Cron/VAPID/APP_PASSWORDを維持する手動Deploy方式。新コードは cloudflare/notification-center-api/notification-center-api.js。DB追加はHOME端末本人リンクのみ。Worker本番反映・実機通知は未確認。


### 2026-10-12：外食料金のWorker・保存先
既存home-worker内の /api/dining-prices と /apps/dining-prices/ を追加。DB=home-db、binding=DB。D1追加テーブル dining_price_states：household_id・stores_json・revision・updated_by・updated_at。新Worker/新D1/R2/Bindings/Secretsの追加なし。既存Gitビルドの migrations apply → deploy により0015_dining_prices.sqlを適用する。


### 2026-10-12：単品注文メニューの保存・初回追加
新Worker/Binding/R2なし。home-worker + home-db継続。0016_dining_order_imports.sqlで dining_price_imports（家庭別・取込版の一意印）、dining_price_backups（追加前の料金JSON・revision）を追加。既存JSONへ店舗を追記する前にD1内へスナップショット退避し、revision条件で競合時の上書きを防止する。元の焼肉ウエスト・ユーザー追加店舗はそのまま保持。取込済みの店を編集/削除しても再シードしない。バックアップの中身は公開リポジトリへ保存しない。


通知Worker追加テーブル：home_notification_only_endpoints（HOME専用端末の配信区分）。初回CREATE IF NOT EXISTS、既存push_subscriptionsをALTER/削除しない。recipientの実DB制約に対応。

### 2026-10-14：まいにち漢字3文字
home-workerに /api/daily-kanji と /apps/daily-kanji/ を追加。既存DB binding（home-db）のみ利用し、Worker・R2・Service binding・Cron・Secretsの追加なし。0017_daily_kanji.sqlで新規4テーブルを追加。既存の自動BuildのD1 migrations applyで反映する。既存のカレンダー/通知Workerの貼り替えは不要。



## 2026-10-15 つうちょう現金機能

home-worker/home-db/PRIVATE_FILESを継続利用。0018で10表と報酬トリガー拡張。既存Cron2本を保ち毎時05分の金融ジョブを追加。新Worker・Secretなし。作業ブランチのみ、本番反映なし。 詳細は[設計・検証・反映手順](passbook-cash-20261015.md)。

## 2026-10-15 キッズ一覧といいことポイント

新いいことは既存home-worker/home-dbへgood_deed_*3表で独立。新Worker/bindingは不要。旧HTMLの接続先iikoto-apiは確認できるが、Workerコード・実DB名・認証は未確認。旧API保護とバックアップまで切替保留。 [詳細と残作業](good-deeds-20261015.md)。


## 2026-10-16 00時台 JST 確認更新（上記の保留状態を更新）

つうちょうPR4は2a83a28で統合し、10月15日18:01の自動デプロイ成功を利用者が確認。変更前後の全既存passbook行照合はok=true/issues=[]。本人の大人現金口座作成・お手伝い報酬も利用者確認済み。お小遣い5回設定・利息ONの利用者報告あり。おさいふは利用者希望で後回し。10月14日3件の補填は根拠不足のため未処理を継続。初回月次自動処理は未確認。

旧いいことWorkerの提示コードはGET/POST/DELETEのiikoto_records操作のみ、owner固定コード照合でHOME認証なし。DashboardのDB bindingはmama-bank-dbと利用者確認。旧記録を残し、新しいgood_deed_*台帳を0開始する方式を維持。10月16日00:17、旧DBのiikotoテーブル確認・最新home-dbエクスポートと整合性・両バックアップハッシュ保存がすべてOKとの利用者報告。本番移行は未実施。

今回の統合は0018金融機能と0019いいことの両方を保持する。旧API保護・新画面の本番反映・実アカウント権限確認・旧リンク切替は残作業。旧DBやつうちょうへのリセットは実施しない。


## 2026-10-16 学校じゅんび（準備）

既存home-workerとnotification-center-apiを拡張。home-dbへ0020で5表、notification-center-dbへschool_push_deliveries 1表。新Binding/Secret/Cronなし。既存通知ルール/購読を更新しない。導入前に現行通知コード一致確認と両DBバックアップが必要。 詳細：[仕様・試験・導入ゲート](school-prep-20261016.md)。


## 2026-10-16 学校準備：登校日の既定値・宿題初期項目

- 通知Worker更新完了、HOME PR8のBuild成功（12:13）と実際の段階全完了通知到着を利用者が確認。通知DB前後照合ok、既存通知4表不変。HOME照合の家系図・user_apps差分は利用者が実操作を報告。つうちょう・いいことポイントは照合上不変。祖母登録人物の表示問題は別件として未解決。
- 今回の修正：次の登校日は月〜金を既定とし、登録済みの各日最新版の登校日／休み指定を優先。土曜授業は指定可能。未来の遠い登録が直近平日を飛ばさない。祝日・振替休日・長期休みの自動判定は未実装、保護者が各日を休みにして確定する。
- 夜の表示日・APIのチェック許可日を同じ判定に統一。未登録なら持ち物は未登録のまま、DBへ仮予定を作らない。新規日付の登校日チェックも平日のみ既定ON。
- 宿題新規入力欄に漢字：／計算：／音読：を初期表示。既存版は上書きしない。項目名だけの空行は確定対象から除外。
- DBマイグレーション・通知Worker・Cron・既存データの変更なし。HOMEのコード更新のみ。
- 検証：TypeScript、Wrangler dry-run、学校準備API統合、曜日・例外単体、DOM（初期項目・空項目除外・既存内容保持）合格。本修正の本番Build・実機確認は未確認。


## 2026-10-16 ごほうびプレゼント（本番未反映）

HOMEの0021追加3表/2view、通知DBにgift_push_deliveries追加SQL、通知Workerの専用内部送信を準備。新Binding/Secret/Cron式なし。既存HOME Cronでは金融処理後に未送信を再試行。 [設計・テスト・導入ゲート](passbook-gifts-20261016.md)。


## 2026-10-16 通帳表示・A4印刷（本番未反映）

HOMEへ読み取り専用book APIと認証済み静的ページを準備。DBマイグレーション・通知Worker・Cron・Binding・Secret・R2変更なし。HOME Git Buildのみ反映待ち。 [設計・検証・導入手順](passbook-book-20261016.md)。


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


## 2026-10-18 更新：複数家庭リリースの準備（本番未反映）

| 対象 | 準備した変更 |
| --- | --- |
| home-worker / home-db | `0022_family_foundation.sql` の招待/共有グループ4表と `0023_home_layout.sql` の個人HOME版管理/操作監査2表。既存行の移動・role変更なし。家族/招待API、HOME編集API、漢字の保護者判定、新家庭の本人用通知画面 |
| calendar-worker / calendar-db | HOME IDでの新利用者識別、household/sharingの現在所属を検証。既存configと5人のlinksを保持。元グループを離れた予定作成者も削除不可。通知送信直前にも所属/予定公開範囲を検証 |
| notification-center-api | コード・DB・Cron・既存購読設定を変更しない。既存HOME通知プロトコルを使う |
| R2 | バケット・オブジェクト・公開設定を変更しない |

招待は `home-worker` の `FAMILY_INVITES_ENABLED` が `1` で、双方のWorkerが `multi-family-v1` を返す場合だけ有効。初期は未設定のまま。反映後照合と既存動作確認が済んでから、DashboardのSecretで有効化する。Gitの自動デプロイでSecretは変更しない。

既存のHOME_AUTH/CALENDAR_SERVICE等のService bindingを使用し、新規のbindingやDBは不要。calendar-workerは手貼り運用のため、現在の全文をPCに保存して固定Git版と照合する。[手順](multi-family-20261018.md)。


## 2026-10-20 学校テンプレート・週まとめ登録（本番未反映）
home-worker内で処理。home-dbに0024の2表を追記。Worker/D1/R2/service binding/Cronの増設変更なし。calendar-workerとnotification-center-apiは更新不要。最新バックアップ確認後に既存Git連携で反映する。 [詳細](school-templates-20261020.md)。


## 2026-10-20 追記：本番照合と日付付き曜日見出し

初回拡張：PR14 merge 506651352efe94861c03f4b34b61e1c2d470ad66、HOME Build 93666357-e7f0-4259-a895-2c31b4ba61ed成功、Version 61f5720c-5a8b-4a9d-9d27-b1412c809900。利用者の前後照合はALL OK、旧行・スキーマ一致、新2表追加。初期テンプレート設定も利用者報告済み。

続報：「月曜日（19日）」等の見出しが未分類となる不具合を修正。weekly-core.jsで「火曜(10/20)」「水曜日（2026/10/21）」も扱い、省略年月は対象週から補完した上で日付・曜日を照合。対象週外・矛盾・別年は後続本文も未分類に保つ。年/月またぎも検証。実際の宿題本文は公開資料やテストへ保存しない。

パーサー3件＋学校週登録API1件、TypeScript、Worker dry-run、Chromium390/768/1280幅の合成画面テスト合格。DB/保存API/認証/通知/Cron/R2/他Workerの変更なし。本修正のBuild成功・利用者の再貼付結果はこの記録時点で未確認。兄妹招待・カレンダー共有は保留を維持。


## 2026-10-20 カレンダーの複数選択（本番未反映）

calendar-workerにoptions sidecar、notification-center-apiに予約上限3500と能力確認を追加。home-workerはUIと旧Workerへの新配列保存の拒否。手動2Worker→HOME自動反映の順。新home-db migration/R2/Cron/bindings変更なし。本番未反映。 [設計・試験・導入手順](calendar-multi-20261020.md)。


## 2026-10-21 学校じゅんび：子どもの日付選択

home-workerの学校準備GETへcheckable_phasesを追加し、画面とPOST /checkで同じ日付判定を使用。過去日は本人のみチェック可。通知Worker/カレンダーWorker/Bindings/Cron/R2/DB schema/migrationの変更なし。既存の通知処理を使用する。


## 2026-10-28 つうちょう：複数人・複数回・過去日のお手伝い（本番未反映）

home-worker内のつうちょうUI/APIとhome-db用0025 migrationを準備。追加はpassbook_chore_records/record_paymentsの2表とガード/加算トリガー。既存行・既存トリガー定義を保持。旧新API間の登録番号再利用を追加ガードで拒否。既存Cron/通知Worker/カレンダー/Service binding/R2/URLは変更しない。本番DB・Deploy未実施。[設計・試験・バックアップ手順](passbook-repeat-20261028.md)。


## 2026-10-29 つうちょう：付与履歴の取り消し

home-workerの履歴GETに取消状態と操作可否を追加し、POST /api/passbook/entries/reverseを追加。既存D1台帳・一意制約を使用。schema/migration/Cron/Bindings/R2変更なし。 [操作・設計・確認手順](passbook-reversals-20261029.md)。


## 2026-10-29 からだカレンダーの入口

home-workerのpublic/app.jsの既存固定リンク欄のみ変更。calendar-worker、HOME/API認証、D1/R2/Cron/Bindings/URLに変更なし。既存の簡易HOMEと新規ファミリーへの表示条件は維持。


## 2026-10-30 からだカレンダーのHOME本人連携（本番未反映）

HOMEにbody-calendarの認証/プロキシ/保護された画面、calendar-workerに/home-karadaを追加。既存CALENDAR_SERVICE/HOME_AUTHを使用。calendar-dbに追加6表、home-dbは0026のアプリ登録/初期表示のみ。新Binding/R2/Cron/Secretなし。 [設計・試験・反映手順](body-calendar-home-integration-20261030.md)。


### 2026-11-02：からだカレンダーHOME連携の反映開始
利用者が最新のhome-db/calendar-dbバックアップ取得・実バックアップでの移行予行確認の成功、calendar-db追加6表の適用、固定版9a4be6391ad24253fa6b07fa63c9a11b8525aad4のcalendar-workerへのDeploy完了を報告。HOMEへ同版の機能を統合し、既存の回転寿司お皿計算を保持。本番のHOME自動Build成功と、追加SQL適用後の既存データ照合・本人を明示した旧アカウント連携・実機確認は未確認。照合前は新規記録・プロフィール作成・本人連携を行わない。

統合版の再検証：TypeScript・Worker dry-run、からだカレンダーAPI/画面・家族招待・HOME並び順・食べ放題/お皿計算の23件、バックアップ照合Python2件が合格。HOME Buildと利用開始前照合は次の段階。


### 2026-11-07：HOME家計簿の予定・楽天CSV（本番未反映）

home-workerの家計コマンド/毎月生成を修正。旧固定費プレビューはLEGACY_DBを本人のみ読み取り。追加SQLなし。実環境の機能フラグ・binding・Cronは未確認。 [修正内容・検証・残作業](budget-schedules-csv-review-20261107.md)。


### 2026-11-09：楽天CSVの支払月確認（本番未反映）

提供CSVの構成を読み取り専用で確認。手数料列の別名と未確定支払月の判定、請求月の一致確認を追加。実明細・ファイル名はリポジトリへ保存しない。合成データの関連53件合格。本番バックアップ・隔離復元・画面確認と反映許可は引き続き必要。[詳細](budget-schedules-csv-review-20261107.md)。


### 2026-11-09：翌月以降の利用を取り込む（最新・本番未反映）

「翌月以降」も請求月未確定として保存し、開始日以降の利用を支出・カード未払金へ一度だけ反映。請求月の設定/確定CSV再取り込みでは金額を再計上しない。半角・全角店名の照合、分類再利用、年越し、確定済み保護を検証。関連60件合格。目視/実機・実バックアップ復元・本番確認/許可は残る。[詳細](budget-schedules-csv-review-20261107.md)。


## 2026-11-13 HOME家計管理の資金繰り・固定費終了管理

HOME家計管理の新規操作は既存の本人専用コマンドAPIと変更履歴を使用。保存先は home-db の既存テーブル。カレンダーは同じカード引落予定の見込額を参照する。設定・バインディング・SQLマイグレーションに変更なし。


## 2026-11-17 HOME家計管理の引落月別収支

家計簿の手当自動見込の本人用初期値は Worker の非公開設定 BUDGET_MONTHLY_BENEFIT_DEFAULTS に偶数月:奇数月で設定する。本人設定があれば優先する。本番設定未実施。

## 2026-11-17 HOME家計管理の目的別積立

`home-worker` の既存家計API・所有者単位のD1状態と操作履歴に積立コマンドを追加。D1マイグレーションなし。積立と期限のカレンダー予定は既存の本人限定ルート・D1 outbox・通知Worker連携を使用する。通知同期の予約は家計状態と同じバッチで保存する。

## 2026-11-17 HOME家計管理の口座別資金繰り

本人限定の家計GET APIへ `accountMonth` を追加。予測は既存台帳と予定を読み取り、その場で計算する。保存形式・DBスキーマ・通知連携の変更なし。


### 2026-11-24 外食料金・カリフォルニアステーキ 野方店

既存の家庭別店舗取込を再利用し、取込前の状態を既存バックアップ表に保存。追加のWorker、Binding、マイグレーションは不要。


### 2026-11-26 おしゃべりへの入口

HOME Workerからリンクを出すには 対象の HOME ユーザー ID をカンマ区切りで指定する OSHABERI_HOME_USER_IDS が必要。既定のリンク先は https://oshaberi.sslowdayss.workers.dev/。


## 2026-11-27 家計簿：収入見込みと翌月カード予算

home-workerの既存家計API/JSON状態へincomeOutlookとfundReserves.carryを追加し、cardBudgetをsummaryへ返す。DB schema/Binding/Secrets/Cron/カレンダー/他Workerに変更なし。本人限定・revision・操作ID再送・監査を継続。 [設計・検証](budget-income-outlook-20261127.md)。

## 2026-11-27 HOME家計簿：楽天CSV重複除外・立替

feat/home-auth-foundation（起点 2a73480）の家計簿のみ改修。既存のCSV識別番号を優先し、同一カード・日付・正負金額・正規化店名の既存明細を件数単位で照合。登録済みの分類・残高・履歴は保持。新規CSV支出から立替先を指定し既存の立替精算に連携。DBスキーマ・Worker設定変更なし。家計簿単体94件合格、本番ビルド・反映・実データ確認は未確認。
## 2026-11-18 HOME おせっかい通知

home-workerに0029のテーブルを追加し、既存notification-center-apiのCron・VAPID・購読・配信記録を再利用。新Worker・バインディングは不要。 [設定・検証・反映手順](osekkai-20261118.md)。


### 2026-11-28 おせっかい通知の統合

旧ローカル f66b733 のHOME用0029 migrationと通知Worker既存Cron連携を最新HOMEへ復元。DB/既存Binding/Cronの変更は追加migrationのみ。通知Workerは手動デプロイ要。

### 2026-12-08：漢字の保護者表示
home-worker の既存 daily-kanji API・D1 を使用。スキーマ変更なし。


### 2026-12-13：楽天カードCSVの自動取り込み
既存 home-worker の csv.import と明細・仕訳を再利用。D1スキーマ、Worker設定と権限の変更なし。


### 2026-12-13：楽天カードの表示名
既存の内部カードIDを維持し、家計簿と家計カレンダーの表示に新名称を適用。DBスキーマ変更なし。


## 2026-12-13 HOME家計簿 STEP 01 楽天CSV

対象は既存の `home-worker`（`feat/home-auth-foundation`）。CSVの画面と照合を更新。DB、マイグレーション、Workerのバインディング変更なし。


## 2026-12-14 HOME家計簿 STEP 02 共通UI

反映先は `feat/home-auth-foundation` から自動ビルドされる既存の `home-worker`。変更は家計簿フロントエンドのみ。Workerのルート、DB、バインディング、マイグレーションには変更なし。


## 2026-12-14 HOME家計簿 STEP 03 統合収支一覧

対象は既存のHOME本人限定の家計簿API。取引・仕訳・精算の既存データを読み取り、収支一覧を組み立てる。D1のマイグレーションなし。


## 2026-12-14 HOME家計簿 STEP 04 立替管理

HOME本人限定の家計APIに立替ごとの監査履歴の読み取りを追加。精算取消は既存の仕訳・監査の更新処理を使用。D1のマイグレーションなし。改修前revision 149の取得データを非公開に保存。

## 2026-12-14 HOME家計簿 STEP 05 口座・現金

既存の本人限定家計APIと home-db の家計簿JSON・監査処理を利用。D1スキーマ、ルート、認可、通知設定の変更なし。事前取得したrevision 149の状態・監査はSTEP 00-Bと一致し、隔離SQLiteで復元・整合性検証済み。

## 2026-12-17 HOME家計簿 STEP 06

家計APIの既存JSON状態、revision、監査、確定処理、月次生成を利用。D1のスキーマ変更はなし。操作後の通知同期は本人かつ今回のrevisionに限定する。既存の本人限定カレンダーと通常の通知経路を利用する。

## 2026-12-17 HOME家計簿 購入予定リスト

既存 home-worker の本人限定 API・budget_states JSON・監査処理を利用。購入予定用JSを本人限定アセット許可一覧に追加。D1 migration、binding、通知・カレンダー設定変更なし。本番反映未実施。

## 2026-12-17 HOME家計簿 STEP 07

家計APIに口座別の資金繰りを返す読み取り専用オプションを追加。振替予定の保存は既存の `cashPlan.save` を使う。DBスキーマ、取引データ、通知処理への変更なし。

## 2026-12-18 HOME家計簿 STEP 08

home-worker の本人限定家計APIは `cardFunding=1` の読み取りで使用可能額・根拠を返す。仮登録は既存コマンド経路で取引・カード仕訳・監査操作を保存する。D1のテーブル・マイグレーション、通知キュー、デプロイ設定に変更なし。

## 2026-12-18 HOME家計簿 STEP 09

既存の本人向け家計GET APIで `annualYear` が指定された場合に `summary.annual` を計算する。年間一覧の閲覧時は月次予定を保存せず、口座の予測用にメモリ上で生成した予定を使う。

## 2026-12-18 HOME家計簿 STEP 10

ホームは既存の本人限定GET APIの `accountMonth`、`funding`、`cardFunding` を利用。表示・月切替時には予定を保存しない。既存の登録・確定操作は従来のリクエストとrevision照合を利用。

## 2026-12-22 HOME家計簿 支出入力

既存 `home-worker` の家計簿アセットのみ更新。新規支出・立替は同じ本人限定APIの `entry.add` を使用する。DB・Worker設定・スケジュールの変更なし。

## 2026-12-22 HOME家計簿 月別家計表

既存の本人限定家計簿ルートに月別家計表と読み取りエンドポイントを追加。閲覧で予定生成・D1更新・監査変更は行わない。マイグレーションや通知変更は不要。

## 2026-12-22 HOME家計簿 月別表の保存経路

既存本人限定APIと操作ID・revision・監査を使用する。既存ルールからの仮表示固定費を編集する場合だけ、その月の1行を既存の `plan.edit` で保存する。DB移行や追加エンドポイントは不要。

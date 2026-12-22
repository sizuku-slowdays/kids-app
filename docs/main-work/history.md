# 作業履歴

調査日：2026-10-09。GitHubのコミット日時・メッセージ・変更ファイルから確認した主要履歴。日付はJST。コードへの保存履歴であり、各Workerの本番反映済みを示しません。全履歴の代替ではなく、引き継ぎ上の主要変更を抽出しています。

| 日付（JST） | 変更 | ブランチ／コミット | 関連ファイル（抜粋） |
| --- | --- | --- | --- |
| 2026-10-02 | 招待制HOME共通認証の独立基盤を追加 | feat/home-auth-foundation / [05c501e](https://github.com/sizuku-slowdays/kids-app/commit/05c501e294b7f89d3eb8e81143e12e9e54569162) | [cloudflare/home-worker/migrations/0001_foundation.sql](https://github.com/sizuku-slowdays/kids-app/blob/05c501e294b7f89d3eb8e81143e12e9e54569162/cloudflare/home-worker/migrations/0001_foundation.sql)<br>[cloudflare/home-worker/migrations/0002_integrity.sql](https://github.com/sizuku-slowdays/kids-app/blob/05c501e294b7f89d3eb8e81143e12e9e54569162/cloudflare/home-worker/migrations/0002_integrity.sql)<br>[cloudflare/home-worker/src/index.ts](https://github.com/sizuku-slowdays/kids-app/blob/05c501e294b7f89d3eb8e81143e12e9e54569162/cloudflare/home-worker/src/index.ts) |
| 2026-10-02 | 本番で拒否されたPBKDF2反復数からscrypt形式へ変更 | feat/home-auth-foundation / [a6ed02f](https://github.com/sizuku-slowdays/kids-app/commit/a6ed02f81beaf069171ea2e844b3a8303a9e18bd) | [cloudflare/home-worker/src/security.ts](https://github.com/sizuku-slowdays/kids-app/blob/a6ed02f81beaf069171ea2e844b3a8303a9e18bd/cloudflare/home-worker/src/security.ts) |
| 2026-10-02 | 筋肉貯金をHOME本人認証・非公開保存へ接続 | feat/home-auth-foundation / [a0f7b6c](https://github.com/sizuku-slowdays/kids-app/commit/a0f7b6c066841beb640493f75f685cfe1a33ac0f) | [cloudflare/home-worker/migrations/0003_muscle_bank.sql](https://github.com/sizuku-slowdays/kids-app/blob/a0f7b6c066841beb640493f75f685cfe1a33ac0f/cloudflare/home-worker/migrations/0003_muscle_bank.sql)<br>[cloudflare/home-worker/src/index.ts](https://github.com/sizuku-slowdays/kids-app/blob/a0f7b6c066841beb640493f75f685cfe1a33ac0f/cloudflare/home-worker/src/index.ts)<br>[cloudflare/home-worker/src/muscle-bank.d.ts](https://github.com/sizuku-slowdays/kids-app/blob/a0f7b6c066841beb640493f75f685cfe1a33ac0f/cloudflare/home-worker/src/muscle-bank.d.ts) |
| 2026-10-03 | 旧データ非公開バックアップ・照合取込・大人用ポイント口座 | feat/home-auth-foundation / [283140e](https://github.com/sizuku-slowdays/kids-app/commit/283140e9f318c05f831ea54850f4a8525c9cff2a) | [cloudflare/home-worker/migrations/0005_passbook_migration.sql](https://github.com/sizuku-slowdays/kids-app/blob/283140e9f318c05f831ea54850f4a8525c9cff2a/cloudflare/home-worker/migrations/0005_passbook_migration.sql)<br>[cloudflare/home-worker/src/passbook-import.ts](https://github.com/sizuku-slowdays/kids-app/blob/283140e9f318c05f831ea54850f4a8525c9cff2a/cloudflare/home-worker/src/passbook-import.ts)<br>[cloudflare/home-worker/src/passbook.ts](https://github.com/sizuku-slowdays/kids-app/blob/283140e9f318c05f831ea54850f4a8525c9cff2a/cloudflare/home-worker/src/passbook.ts) |
| 2026-10-03 | 旧API停止確認をService bindingに変更 | feat/home-auth-foundation / [cca787d](https://github.com/sizuku-slowdays/kids-app/commit/cca787dc23584d8b8dd1052874dfbfcca0189403) | [cloudflare/home-worker/src/passbook-cutover.ts](https://github.com/sizuku-slowdays/kids-app/blob/cca787dc23584d8b8dd1052874dfbfcca0189403/cloudflare/home-worker/src/passbook-cutover.ts)<br>[cloudflare/home-worker/src/passbook.ts](https://github.com/sizuku-slowdays/kids-app/blob/cca787dc23584d8b8dd1052874dfbfcca0189403/cloudflare/home-worker/src/passbook.ts) |
| 2026-10-04 | 日々の当番ローテーションと重複しないポイント加算 | feat/home-auth-foundation / [406b045](https://github.com/sizuku-slowdays/kids-app/commit/406b0455208027937b7082bf5583da9f805d5025) | [cloudflare/home-worker/migrations/0007_passbook_chores.sql](https://github.com/sizuku-slowdays/kids-app/blob/406b0455208027937b7082bf5583da9f805d5025/cloudflare/home-worker/migrations/0007_passbook_chores.sql)<br>[cloudflare/home-worker/src/index.ts](https://github.com/sizuku-slowdays/kids-app/blob/406b0455208027937b7082bf5583da9f805d5025/cloudflare/home-worker/src/index.ts)<br>[cloudflare/home-worker/src/passbook-chores.ts](https://github.com/sizuku-slowdays/kids-app/blob/406b0455208027937b7082bf5583da9f805d5025/cloudflare/home-worker/src/passbook-chores.ts) |
| 2026-10-04 | 既存画像方式を再利用した交換商品カード・画像編集 | feat/home-auth-foundation / [7d42a99](https://github.com/sizuku-slowdays/kids-app/commit/7d42a99e5fa48f249d56d5988cd8ac7cffbcf390) | [cloudflare/home-worker/migrations/0010_passbook_reward_images.sql](https://github.com/sizuku-slowdays/kids-app/blob/7d42a99e5fa48f249d56d5988cd8ac7cffbcf390/cloudflare/home-worker/migrations/0010_passbook_reward_images.sql)<br>[cloudflare/home-worker/src/index.ts](https://github.com/sizuku-slowdays/kids-app/blob/7d42a99e5fa48f249d56d5988cd8ac7cffbcf390/cloudflare/home-worker/src/index.ts)<br>[cloudflare/home-worker/src/passbook-reward-images.ts](https://github.com/sizuku-slowdays/kids-app/blob/7d42a99e5fa48f249d56d5988cd8ac7cffbcf390/cloudflare/home-worker/src/passbook-reward-images.ts) |
| 2026-10-04 | 家計簿の資金繰りページ追加 | main / [ed5a574](https://github.com/sizuku-slowdays/kids-app/commit/ed5a5743f85213e2b71faf453722899a3f9f3236) | [kanriapp/kakeibo-cashflow.html](https://github.com/sizuku-slowdays/kids-app/blob/ed5a5743f85213e2b71faf453722899a3f9f3236/kanriapp/kakeibo-cashflow.html) |
| 2026-10-04 | cetus.fun/wagaya/でHOMEを同じURLのまま配信 | feat/home-auth-foundation / [019dc47](https://github.com/sizuku-slowdays/kids-app/commit/019dc4724d9edf94cea915bd412270dd499f7156) | [cloudflare/home-worker/src/home-mount.ts](https://github.com/sizuku-slowdays/kids-app/blob/019dc4724d9edf94cea915bd412270dd499f7156/cloudflare/home-worker/src/home-mount.ts)<br>[cloudflare/home-worker/src/index.ts](https://github.com/sizuku-slowdays/kids-app/blob/019dc4724d9edf94cea915bd412270dd499f7156/cloudflare/home-worker/src/index.ts) |
| 2026-10-05 | カレンダーのHOME本人連携と所有者限定閲覧 | feat/home-auth-foundation / [15d6a7a](https://github.com/sizuku-slowdays/kids-app/commit/15d6a7ad2db861bdde8871f30e47269d393e87e2) | [cloudflare/calendar-worker/calendar-worker.js](https://github.com/sizuku-slowdays/kids-app/blob/15d6a7ad2db861bdde8871f30e47269d393e87e2/cloudflare/calendar-worker/calendar-worker.js)<br>[cloudflare/home-worker/src/calendar.ts](https://github.com/sizuku-slowdays/kids-app/blob/15d6a7ad2db861bdde8871f30e47269d393e87e2/cloudflare/home-worker/src/calendar.ts)<br>[cloudflare/home-worker/src/index.ts](https://github.com/sizuku-slowdays/kids-app/blob/15d6a7ad2db861bdde8871f30e47269d393e87e2/cloudflare/home-worker/src/index.ts) |
| 2026-10-05 | 特定済み旧共通カレンダーのバックアップ付き廃止処理を修正 | feat/home-auth-foundation / [b21bdf7](https://github.com/sizuku-slowdays/kids-app/commit/b21bdf7fd579891b1f8841365992224e511afb9b) | [cloudflare/calendar-worker/calendar-worker.js](https://github.com/sizuku-slowdays/kids-app/blob/b21bdf7fd579891b1f8841365992224e511afb9b/cloudflare/calendar-worker/calendar-worker.js) |
| 2026-10-05 | アルバム再接続・アップロード修正の関連HTML更新 | main / [2538201](https://github.com/sizuku-slowdays/kids-app/commit/25382013ce57b64b4f0dddad2d047994e7eff50c) | [wagaya/album/index.html](https://github.com/sizuku-slowdays/kids-app/blob/25382013ce57b64b4f0dddad2d047994e7eff50c/wagaya/album/index.html) |
| 2026-10-05 | 携帯幅へカレンダーを収め、本人設定をプロフィールへ移動 | feat/home-auth-foundation / [5812b70](https://github.com/sizuku-slowdays/kids-app/commit/5812b7015e51386461dc5c37ce731867e6093099) | [cloudflare/home-worker/public/calendar.html](https://github.com/sizuku-slowdays/kids-app/blob/5812b7015e51386461dc5c37ce731867e6093099/cloudflare/home-worker/public/calendar.html) |
| 2026-10-05 | 本人ごとのHOMEアプリ順変更 | feat/home-auth-foundation / [adf7583](https://github.com/sizuku-slowdays/kids-app/commit/adf7583c16dfabbd5f6ad9e86760a0f5728bf0dd) | [cloudflare/home-worker/src/index.ts](https://github.com/sizuku-slowdays/kids-app/blob/adf7583c16dfabbd5f6ad9e86760a0f5728bf0dd/cloudflare/home-worker/src/index.ts) |
| 2026-10-05 | 家計簿の支払方法をまたぐ直近10件表示 | main / [56b7f76](https://github.com/sizuku-slowdays/kids-app/commit/56b7f7626ea1bd54b066b8d0b4cbc0f21c4aea43) | [kanriapp/kakeibo-app.html](https://github.com/sizuku-slowdays/kids-app/blob/56b7f7626ea1bd54b066b8d0b4cbc0f21c4aea43/kanriapp/kakeibo-app.html) |
| 2026-10-05 | 新HOMEでの時間割画像フォールバック修正 | main / [84d42af](https://github.com/sizuku-slowdays/kids-app/commit/84d42afe7ab4e5539332f14bbdc837fe7ad00455) | [wagaya/timetable.html](https://github.com/sizuku-slowdays/kids-app/blob/84d42afe7ab4e5539332f14bbdc837fe7ad00455/wagaya/timetable.html) |
| 2026-10-05 | よく使うアプリを選択・重複排除、通帳の家庭残高を先に表示 | feat/home-auth-foundation / [a6627ff](https://github.com/sizuku-slowdays/kids-app/commit/a6627ffefe74c158df3c0fb3774c566a946afabd) | [cloudflare/home-worker/migrations/0011_home_favorites.sql](https://github.com/sizuku-slowdays/kids-app/blob/a6627ffefe74c158df3c0fb3774c566a946afabd/cloudflare/home-worker/migrations/0011_home_favorites.sql)<br>[cloudflare/home-worker/src/index.ts](https://github.com/sizuku-slowdays/kids-app/blob/a6627ffefe74c158df3c0fb3774c566a946afabd/cloudflare/home-worker/src/index.ts) |
| 2026-10-05 | からだパワーの食品データ更新 | main / [7afd932](https://github.com/sizuku-slowdays/kids-app/commit/7afd93235cc6f4cfec2568e07819a028a95789a9) | [karada_power/data.js](https://github.com/sizuku-slowdays/kids-app/blob/7afd93235cc6f4cfec2568e07819a028a95789a9/karada_power/data.js) |
| 2026-10-05 | 食事チェックをじいちゃん／ばあちゃん別に分離 | feat/home-auth-foundation / [6088794](https://github.com/sizuku-slowdays/kids-app/commit/6088794d62adaa3ab5e33c190d8ad0993296fae8) | [cloudflare/home-worker/migrations/0012_kidney_people.sql](https://github.com/sizuku-slowdays/kids-app/blob/6088794d62adaa3ab5e33c190d8ad0993296fae8/cloudflare/home-worker/migrations/0012_kidney_people.sql)<br>[cloudflare/home-worker/src/index.ts](https://github.com/sizuku-slowdays/kids-app/blob/6088794d62adaa3ab5e33c190d8ad0993296fae8/cloudflare/home-worker/src/index.ts)<br>[cloudflare/home-worker/src/kidney.ts](https://github.com/sizuku-slowdays/kids-app/blob/6088794d62adaa3ab5e33c190d8ad0993296fae8/cloudflare/home-worker/src/kidney.ts) |
| 2026-10-06 | 日付タップで作成画面を開かず、＋で選択日の作成 | feat/home-auth-foundation / [4fae49d](https://github.com/sizuku-slowdays/kids-app/commit/4fae49d20af228c4f1030e0419b800785c524ac4) | [cloudflare/home-worker/public/calendar.html](https://github.com/sizuku-slowdays/kids-app/blob/4fae49d20af228c4f1030e0419b800785c524ac4/cloudflare/home-worker/public/calendar.html) |
| 2026-10-06 | 終日繰り返しの初回重複を防止・除外日を反映 | feat/home-auth-foundation / [d98faeb](https://github.com/sizuku-slowdays/kids-app/commit/d98faebf08e725c826ccd72f0b964cdbbc7cb3f8) | [cloudflare/calendar-worker/calendar-worker.js](https://github.com/sizuku-slowdays/kids-app/blob/d98faebf08e725c826ccd72f0b964cdbbc7cb3f8/cloudflare/calendar-worker/calendar-worker.js) |
| 2026-10-06 | 共通カレンダーへ全員投稿可、変更／削除は登録者本人のみ | feat/home-auth-foundation / [9cf5cb2](https://github.com/sizuku-slowdays/kids-app/commit/9cf5cb27197e851d91a5e9f9146da76cf9fc1dbb) | [cloudflare/calendar-worker/calendar-worker.js](https://github.com/sizuku-slowdays/kids-app/blob/9cf5cb27197e851d91a5e9f9146da76cf9fc1dbb/cloudflare/calendar-worker/calendar-worker.js) |

アルバム修正はmainのf1e871b／09d7914／2538201とHOMEブランチのfb90f00／a0ae7f5／446bf39に分かれます。単一HTMLコミットだけを全修正の正本にしないでください。

## 元の履歴と検証記録

主要変更の関連ファイル全件は各コミットリンクを参照。さらに前の履歴は[mainの履歴](https://github.com/sizuku-slowdays/kids-app/commits/main/)と[HOMEブランチの履歴](https://github.com/sizuku-slowdays/kids-app/commits/feat/home-auth-foundation/)を確認します。今回各ブランチの直近100コミットと上表の変更ファイルを調査しました。

HOMEにはfoundation、home-mount、passbook、passbook-import、calendar-home、calendar-recurrence等のテストファイルがあります。今回の管理資料作成ではアプリテストを再実行していません。過去READMEの「通過」記載は当時の記録であり、最新本番の全動作確認とは扱いません。

## 2026-10-09：メインWork管理資料を追加

- kids-appのmain／HOME作業ブランチ、他3リポジトリの一覧・READMEを調査。
- アプリ一覧、Worker表、仕様・保存先、履歴、未完了事項、更新手順をdocs/main-work/へ作成。rootのAGENTS.mdに今後の資料更新ルールを追加。
- コード・Worker設定・SQL・実データは変更なし。管理資料のリンク・表・変更ファイル範囲を検証。
- 本番の新規デプロイ・DB照会・ログイン権限試験は今回実施せず、未確認として整理。

## 2026-10-11（作業ブランチ・本番未反映）

利用者提供のHOME／カレンダーD1スキーマとDashboard Bindingsを照合。既存36／13業務テーブル。旧アルバムの画像配信が認証前に分岐するため、その公開URL方式は家系図に再利用しない。

変更：cloudflare/home-worker/src/index.ts、calendar.ts、household-people.ts、family-tree.ts、migrations/0013_family_tree.sql、public/calendar.html、public/apps/family-tree/*、test/calendar-home.test.mjs、calendar-visibility.test.mjs、family-tree.test.mjs、kinship.test.mjs。cloudflare/calendar-worker/calendar-worker.js、migrations/0001_calendar_visibility.sql。管理資料docs/main-work/*更新。

既存のカレンダー・つうちょう・残高・アルバム保存データを初期化するSQLは実行していない。既存テーブルの移し替えは不要。追加スキーマの本番適用・デプロイは未実施。検証：TypeScript、構文、Wrangler dry-run、既存含む17テスト成功。実機は未確認。詳細：[導入手順と残り](https://github.com/sizuku-slowdays/kids-app/blob/feature/calendar-family-tree-20261011/docs/main-work/calendar-family-tree.md)。

## 2026-10-11：本番前の追加調整（本番未反映）

作業ブランチfeature/calendar-family-tree-20261011、[PR #3](https://github.com/sizuku-slowdays/kids-app/pull/3)。通知を一律停止せず、新公開範囲の未対応対象だけ停止。従来共有＋表示名追加だけの通知は継続。閲覧できる予定に所有家庭の管理者の編集／削除を許可し、本人限定予定はAPIから管理者にも返さない。編集後も元の登録者を維持。家系図は2人を順に削除・復元した場合の関係復元を修正し、独立して削除した関係は自動復元しない。

関連ファイル：calendar-worker.js、public/calendar.html、family-tree.ts、calendar-home/calendar-visibility/family-tree各テスト、scripts/check-deployment-backups.py、scripts/test-deployment-backups.py、管理資料。追加migrationはない。TypeScript・Wrangler dry-run・既存含む17テスト、バックアップ照合用Python3テストを実施。本番DB/R2のバックアップ・件数照合・実機試験は未実施。[手順](preproduction-backup.md)。

## 2026-10-11 22時台 JST：変更前バックアップ確認

利用者がhome-db/calendar-dbをSQLエクスポートし、ローカルメモリ内SQLiteで読み込み・整合性OK、外部キー不整合0を報告。両Workerの稼働コード保存・構文チェック・SHA-256、Bindingsと設定のスクリーンショット保存を報告。GitHubには実データ・Secret値・Bookmark実値を保存しない。R2コピー、本番反映後照合、実機権限試験は未実施。詳細：[バックアップ記録](preproduction-backup.md)。

## 2026-10-11 23時台 JST：本番反映と照合・カレンダー表示負荷の修正

利用者報告：f56cf5dのHOMEビルド成功（Version 5f3f63d5-28c2-44b3-bccc-bf20a12677fd）、calendar-workerの全文貼り替え・Deploy完了。反映後SQLを取得し、照合ツールのhome/calendar両プロファイルok=true、issues=[]。HOMEは予定した8テーブルと家系図アプリのみ追加。Calendar初回アクセス前の照合では新テーブルなし。既存レコードの件数・内容維持を利用者端末で確認。写真/R2コピーと家庭別権限の実機検証は未完了。

カレンダー再表示も遅いと利用者報告。表示処理で本人プロフィールを繰り返し問い合わせ、予定ごとに通知公開範囲を再照会していたため、リクエスト内で本人取得Promiseを共有し、通知の表示情報には既に取得したACLとカレンダーを使用するよう変更。別リクエスト・別利用者へキャッシュしない。通知配信時は従来どおりDBの最新状態を確認。既存データ・スキーマ・HOME実装は変更なし。calendar-read-performance/calendar-home/calendar-visibility/calendar-recurrenceの計6テスト成功。実環境の速度改善は未確認。関連：cloudflare/calendar-worker/calendar-worker.js、cloudflare/home-worker/test/calendar-read-performance.test.mjs。

## 2026-10-11 23:13 JST：家系図の配信JavaScript構文を修正

利用者が送ったブラウザ配信app.jsとGitHub f56cf5dのapp.jsを照合し、recenter内のconstがonstになっていることを確認。ローカル検証用ファイルにはこの欠落がなかったため従来チェックでは検出できなかった。GitHub取得内容を直接修正し、修正後の内容をNode module構文チェックで確認。人物・関係・写真・権限・DBスキーマは変更なし。ブラウザ初期表示の再確認は未完了。カレンダー速度修正版は利用者が手動Deployし、若干改善したと報告、現状を了承。

## 2026-10-11：家系図に人物一覧を追加

関係がまだない人物はツリーの表示範囲から外れて登録確認しづらいとの利用者報告に対応。家系図上部に全人物の一覧と人数を追加し、関係未登録を明示。名前から人物情報、中心に表示からツリー移動。APIで許可された現在の家庭のpeopleだけを表示し、子どもの閲覧専用動作を維持。セッション失効時の一覧消去も追加。人物・関係・写真の実データ、DB・Worker権限処理は変更なし。関連：public/apps/family-tree/index.html、app.js、style.css。GitHub取得内容を修正後にmodule構文確認。本番表示は反映後確認待ち。

## 2026-10-11：続柄の表示基準切り替えと人物一覧の省スペース化

人物選択／一覧の「この人から見る」で、ツリーの中心と続柄の基準人物を切り替え。「自分から見る」でHOMEに紐づく本人へ戻す。ログインユーザーやAPI権限は変えず、表示だけを切り替える。初期表示はHOME本人が基準。家庭変更・認証失効時に表示基準を消去。人物一覧は初期折りたたみ、展開時も高さ240pxの内部スクロールに制限。関連：public/apps/family-tree/app.js、index.html、style.css。DB・API・保存済み人物情報の変更なし。修正した配信対象JSのmodule構文確認。本番操作確認は待ち。

## 2026-10-11：人物追加と最初の関係を一括保存

人物追加フォームで登録済みの相手と「その人の親／子ども／配偶者／きょうだい／養親／養子／育てる人／パートナー」を選択可能。新規人物POSTのinitial_relationshipをAPI側で検証し、同家庭の活動中の相手のみ許可。人物と関係を同じrevisionガード付きD1 batchで保存し、失敗時に片方だけ残さない。既存人物の編集は元の関係を変更しない。関係欄は折りたたみ、選択人物の関係だけを表示し、全員表示を任意で切り替え。別の関係追加も選択人物を初期選択。既存データ・スキーマの変更／移行なし。関連：src/family-tree.ts、public/apps/family-tree/app.js・index.html、family-tree.test.mjs。

検証：TypeScriptチェック、Wrangler dry-run、配信対象JS構文、family-tree/kinship計2テスト成功。追加試験で相手不明・revision競合時に人物が残らないこと、子どもの403、成功時に親子関係と人物が同一revisionで作成されることを確認。本番のフォーム操作は反映後確認待ち。

## 2026-10-12 JST：きょうだいの出生順・自動年齢表示

家系図の同世代で、親を共有する人物／明示きょうだい関係の並びを年上から左へ変更。生年月日不明時の手動birth_order（1〜1000）を人物に追加し、両者に設定があるときは順番優先。既存人物の未指定値はNULL。0014_family_tree_birth_order.sqlは列追加のみ、既存データを更新・削除しない。年齢は保存せず、日本時間の今日と生年月日から表示時に計算し、開いたままでも日付変更を60秒間隔で確認。年月日不明は年齢空欄、命日ありは命日時点の年齢。人物カード・一覧・詳細に表示。バックアップ／復元はbirth_orderを含め、旧バックアップの未指定はNULLとして読み込む。本番確認は反映後。

TypeScript・配信対象JS構文・Wrangler dry-run・family-tree/kinship計3テスト成功。新しく登録された家系図データを含む反映直前HOME SQLの取得確認まで本番ブランチを変更しない。作業ブランチへの保存のみ。

2026-10-12 00:04 JST利用者報告：登録済み家系図を含むhome-db-before-birth-order.sqlの追加エクスポート成功。ローカルメモリ内SQLiteへ読み込み、integrity_check=ok、foreign_key_check問題0。バックアップ実データと署名URLはGitHubへ保存していない。これを確認して出生順追加の本番ビルド対象ブランチへ反映する。本番ビルド成功・実機表示は確認待ち。

## 2026-10-12：家系図の家庭ごとの枝分け・いとこの表示

同じ世代を一列に均等配置していた表示を変更し、親ごとに子どもの枝をまとめ、異なる家庭の間隔を広げる。表示範囲の初期値を4段階（いとこまで）にし、本人切替でいとこが消える問題を修正。明示きょうだい関係から親をたどる表示用の推定辺を作り、兄視点で妹の親が親せきになる問題と、祖父母未登録時のいとこ判定を修正。推定関係はDBへ保存せず点線で表示。元の人物・関係・権限は変更なし。関連：public/apps/family-tree/kinship.js、app.js、index.html、kinship.test.mjs。本番再確認待ち。

検証：配信対象JS構文、kinship計3テスト成功。ママ・長女・次女・兄の各表示基準で、いとこが残ること、兄がママの左、その子が姉妹の枝と分離、きょうだいの年齢順、兄から見た親の呼び名、元のrelations配列を変更しないことを確認。

## 2026-10-12：夫婦・パートナーを隣に配置

きょうだいをまとめたあと配偶者だけが右端になる問題を修正。同世代の現在の婚姻／パートナー関係も配置単位に含め、出生順のきょうだい各人の横に現在の相手を配置する。私・妹・夫・妹夫の入力順でも、私・夫・妹・妹夫となることを本人／妹／夫視点で検証。離婚・終了関係は隣合わせの対象にしない。データ・API・権限・DB変更なし。関連：public/apps/family-tree/kinship.js、test/kinship.test.mjs。構文・kinship計4テスト成功、本番画面の再確認待ち。

## 2026-10-12：伯父・伯母／叔父・叔母と読みを表示

続柄の表示に親のきょうだいの出生順判定を追加。親より年上は伯父（おじ）／伯母（おば）、年下は叔父（おじ）／叔母（おば）。手動birth_orderを優先、次いで判定できる生年月日を使用。順番不明は「おじ／おば（年上・年下は未設定）」とし、推測で伯／叔を確定しない。現在の配偶者にも血縁側の年齢関係を適用。DB・登録データ変更なし。関連：kinship.js、kinship.test.mjs。構文・kinship計5テスト成功。本番確認は反映後。

## 2026-10-12：婚姻とパートナーの続柄表示を区別

現在の婚姻関係は相手の人物区分に応じ夫／妻／配偶者と表示。partnershipはパートナーのまま。離婚した婚姻は元夫／元妻／元配偶者。きょうだいの婚姻相手は血縁側のきょうだい順から義兄（ぎけい）／義弟（ぎてい）／義姉（ぎし）／義妹（ぎまい）、順番不明はきょうだいの夫／妻として推測を避ける。DB・関係の登録値・API権限変更なし。関連：kinship.js、kinship.test.mjs。構文・kinship計6テスト成功。本番再確認待ち。

## 2026-10-12：人物の登録・編集で両親を選択

人物フォームに親①・親②の登録済み人物選択を追加。既存人物は登録済みの血縁親を選択済みとして表示し、もう一方の親を選んで保存できる。新規登録でも両親を同時選択。婚姻相手を自動的に親と見なさず、利用者が選んだ親だけをparent_idsでAPIへ送り、人物と親子関係を同じrevision付きD1 batchで保存。同家庭・活動中・自己参照・重複・循環を検証。既存の同一親子関係は重複追加せず、既存関係の削除・置換は行わない。DB列追加や移行なし。関連：src/family-tree.ts、public/apps/family-tree/app.js・index.html、test/family-tree.test.mjs。本番操作確認待ち。

検証：TypeScript・JS構文・Wrangler dry-run・family-tree/kinship計7テスト成功。既存子どもに2人目の親を追加でき、1人目を重複させず、再保存で増殖しないこと、親子循環の入力時は人物と関係を変更せず失敗することを追加確認。

## 2026-10-12：親を設定し直しても出生順を維持

親を追加したあと兄が右端へ移る利用者報告に対応。取得順で先に来る配偶者を起点に夫婦をまとめると、後から更新された血縁側の出生順が崩れるケースを確認。明示きょうだい・親を共有するきょうだいを夫婦配置の起点として優先し、配偶者の先行取得に左右されないよう修正。父母を全員へ設定したモデルで、4種類の取得順でも兄夫婦・本人夫婦・妹夫婦の順序を維持するテストを追加。DB/API/人物・関係データは変更なし。kinship.js、kinship.test.mjs。構文とkinship計7テスト成功。本番操作確認待ち。


## 2026-10-12：カレンダー通知先をHOME個人と閲覧範囲へ接続

旧の固定家族recipient一覧を、HOMEの表示名とカレンダー/予定の閲覧可能者から選ぶ方式へ変更。端末はHOME本人として明示登録し、配信時に最新の家庭・予定権限と登録セッション有効性を確認。新旧通知の全員扱いを分離し、旧Workerへの新ID同期を防止。提供された通知Workerコードを `cloudflare/notification-center-api/` に保存。既存の通知ルール、銀行・ポイント・画像は初期化しない。通知DBバックアップを利用者が取得・整合性ok/外部キー問題0/4テーブル・SHA保存を確認。既存HOME bootstrapの `nv.DB` 誤記も `env.DB` に修正。

関連：HOME src/index.ts・notifications.ts・calendar.ts・home-mount.ts・public/calendar.html・notify-sw.js・wrangler.jsonc、calendar-worker.js、notification-center-api.js、通知/共有テスト。DB追加は通知DBの端末本人リンク1テーブル（初回登録時CREATE IF NOT EXISTS）のみ。既存予定の通知先は保存前には変更しない。

実装と自動試験済み。HOMEはGit更新後のビルド確認が必要。calendar-worker / notification-center-apiは利用者による手動Deployと実機配信確認待ち。導入・復旧判断は `cloudflare/notification-center-api/README.md` を参照。

追加検証：通知DBへHOME予定名・詳細を予約文として保存せず汎用文にし、許可された配信時だけ最新の予定名を取得。旧管理APIからHOME通知ルールを除外。


## 2026-10-12：子ども世帯が増えても夫婦の間隔を保つ家系図配置

現婚姻/パートナーの双方に子孫用の幅を別々に割り当てていたため、祖父母に3つの子ども世帯があると夫婦カードが大きく離れる不具合を再現。現夫婦を配置ブロックとして扱い、共通の子孫の幅は1回だけ予約し、夫婦カードは近くに配置。子ども世帯ごとの余白と、きょうだいの出生順は維持。人物・関係・写真・DB・権限の変更なし。

変更：public/apps/family-tree/kinship.js と test/kinship.test.mjs（HOME配下）。子ども人数1/2/3の3世帯を持つ祖父母、6人の視点、入力順反転、カード重なり、既存続柄/出生順を含む8試験通過。修正前は祖父母間隔1296、修正後は180（論理座標）。HOMEのGit自動ビルド反映待ち、利用者の実画面確認は未確認。


## 2026-10-12：翌日利用向けの外食料金アプリ新規実装

HOME内に外食料金→店舗一覧→店舗別シミュレーターを新設。提示されたウエスト橋本店の税込価格20セルを初期登録し、人数5区分の増減と全コース/コース間差を即時計算。店舗・コース・料金の編集は家庭別D1永続保存、revisionで同時更新を保護。既存アプリ・予定・通帳・画像への更新処理は追加していない。

変更：HOME src/dining-prices.ts、src/index.ts、public/app.js、public/apps/dining-prices/{index.html,app.js,calculator.js,style.css}、migrations/0015_dining_prices.sql、test/dining-prices.test.mjs、関連管理資料。移行は新テーブル1個と新アプリ/家庭利用権限の追加のみ。既存テーブルを削除・ALTER・置換しない。既存HOMEのWrangler・Bindings・R2設定は変更していない。

検証：TypeScript・JS構文・HOME dry-run、提示表の全区分・1大人2小学生/8人構成の合計/差額・永続追加/削除・空状態保持・競合保存・未認証/子ども/別家庭の権限・HOME導線/API・既存認証/URLの回帰試験通過。本番反映はGitビルド確認待ち。クラウドブラウザのHOMEはログイン画面であり、ログイン後と実機iPhoneの操作確認は未完了。

外食料金のスマホ編集グリッドにminmax(0,1fr)/min-width:0を指定し、数値入力で画面が横に広がらないよう調整。本番入口は確認用ブラウザでHOMEログインへ移動することを確認。ログイン後・実機iPhoneは未確認。GitHubのcommit status/check-runにはCloudflareのビルド結果が掲載されておらず、本番ビルドSuccessは利用者確認待ち。


## 2026-10-12：婚姻未登録の両親の家系図配置を補完

利用者の匿名化スクリーンショットでは上段の父母カードが両端にあり、下段3家族への親子線が長いことを確認。ただし写真だけで婚姻の登録有無は確定できない。前の配置修正が婚姻/パートナー登録だけを対象としていた対象漏れを修正し、同じ登録済み子どもの集合を持つ一意な両親2人も同じ配置ブロックにする。婚姻/続柄を推定登録せず、API/DBデータは変更しない。明示の離婚/関係終了・別の現配偶者・3人以上の候補・保護者のみの関係は自動近接の対象外。kinship.jsの読み込みURLへ版を付け、古いモジュールの再利用を防ぐ。9件の配置/続柄試験通過。画像・本名・人物情報はGitHubへ保存しない。本番Gitビルドと利用者画面での確認待ち。

利用者報告：外食料金はiPhoneで使用し問題なし（2026-10-12）。本番で利用可能との報告として記録。


## 2026-10-12：ビフテキうえすたん姪浜店・全単品メニューを追加

公式の店舗専用menu-arita.pdfを直接取得し、6ページの文字抽出とPNG目視を照合。店舗ページwestern-aritaはウエストコート姪浜店であることを確認。他店舗・共通Web料金から補完しない。106商品/189税込価格選択肢を登録用データ化し、紙面ページ別集計と同数照合。画像のみの5ページ（お得なセット5品）も登録。読み取り不能0。取得PDFの内部ModDateは2025-05-27、紙面改訂日は記載なし。2026-10-12時点で指定された公式公開ファイルの内容として記録し、2026年版に改訂されたとは断定しない。

既存料金のD1内スナップショット・取込一意印を追加し、家庭ごとに既存店舗へ追記。旧食べ放題の価格・人数・合計機能を維持。APIは従来の家庭認証・大人編集権限・CAS更新を継続。商品管理/カテゴリ/サイズ/価格/非表示、通常/ランチ/持帰切替、検索/ページ送り、数量/注文欄/小計/合計を実装。

変更：src/dining-prices.ts・dining-western.ts・index.ts、public/apps/dining-prices/{index.html,app.js,order.js,calculator.js,style.css}、migrations/0016_dining_order_imports.sql、外食料金試験・DOM操作確認スクリプト、western-menu-audit.json、管理資料。新Worker/既存Bindings/旧アプリ/R2の変更なし。

検証：TypeScript・JS構文・HOME dry-run、料金/全商品数/画像ページの商品数/時間帯別価格/合計/小計、API永続保存・旧料金退避/保持・削除後非再取込・家庭/子ども権限・同時更新、既存HOME/家系図を含む15試験通過。Node DOM操作で2店舗、食べ放題9416円、サイズ選択、単品5260円、カテゴリ/店舗変更の保持、注文全削除、価格編集・保存の操作を確認。PC/iPhoneの実ブラウザ描画・本番ログイン後は未確認。Gitビルド反映確認待ち。


2026-10-13：利用者が姪浜店で食べたことを確認し、公式共通メニュー掲載キッズプレート（税込700円）を追加。既存家庭には1回だけ追記し、料金編集や後の非表示・削除を上書きしない。


2026-10-13：カレンダー通知端末登録のnotify-sw.jsがWorker直接URLで404となる配信ルート漏れを修正。公開するのは個人情報を含まない通知スクリプトのみ。通知API500を操作・HTTP・匿名化理由で診断可能に変更。iPhoneのサーバーエラー原因と実通知到着は未確認。


2026-10-13：本番push_subscriptionsのrecipient CHECK（mama/child1/child2/all）によりhome-only保存が失敗することを利用者提供DDLで確定。旧テーブルの構造と既存端末は維持し、home_notification_only_endpoints区分テーブルで旧全員配信を除外する方式へ修正。通知Worker再Deploy・実通知確認待ち。


2026-10-13：スマホの月カレンダーで日付と予定を誤タップする問題を改善。日付ボタン44px高・18px文字、一日一覧の予定を64px高・17px文字に拡大。スマホ月枠内は予定文字を含め日付選択に統一し、詳細は下の大きな一覧で開く。PCの月予定直接選択は維持。DB・通知配信処理の変更なし。


2026-10-13追加修正：利用者確認で月枠内の拡大が予定一覧性を下げたため、月の日付・予定文字・セル高を拡大前に復元。月枠内の予定クリックは全端末で日付選択のみ。下の一日予定一覧は大きな行/文字を維持し詳細選択可能。


2026-10-13：実DB notification_rulesのrecipient CHECKもHOME通知先を拒否することを利用者提供DDLで確定。保存値はall、実HOME通知先は既存texts JSON内の専用キーに保存し、配信時に復元・最新権限確認。旧管理一覧/編集からは引き続き除外。PCの登録待ちをnavigator.serviceWorker.readyから登録先SWのactivate待ちへ変更し、進捗表示と15秒タイムアウトを追加。

2026-10-14：まいにち漢字3文字を新規実装。既存漢字書き順アプリ・復習アプリとHOME children/memberships/権限を確認。教育漢字全1026字の教材・主な音訓・意味/例・KanjiVG r20260714書き順を同梱。学年は保護者初回設定、JST4月進級。D1新規4テーブルの追加のみ、既存データ/認証/通知/URLは維持。教材件数/書き順整合・日付/学年・同日固定/同時保存・ユーザー/家庭権限・図鑑/保護者のNode DOM操作を検証。実機・Cloudflare自動ビルド結果は未確認。公開資料に子ども実名/学年の実DB設定値は記載しない。

利用者報告（2026-10-14）：カレンダーの実プッシュ通知が届いた。端末登録を毎回押す必要はない。今回の漢字アプリ追加で通知実装は変更しない。

最終ローカル確認：TypeScript check、Wrangler dry-run、関連13テスト（漢字3・HOME/認証/通帳/カレンダー/通知/外食/家系図の回帰）成功。Node DOMで3字保存/達成/図鑑/復習/保護者UIを確認。KANJIDIC2の配当学年とも全1026字一致。実機のスクリーンショット/アニメーション品質・全語彙の教育者校閲は未確認。



## 2026-10-15 漢字アプリのHOME導線

HOMEの漢字アプリ導線を改善。非表示でなく、よく使うにも指定されていない daily-kanji をHOME上部の「まなぶ」に表示。よく使う指定時はそちらだけに表示し、二重表示しない。HOMEを表示したまま別アプリから戻ると一覧を再取得。DB・学習データ・認可は変更なし。JS構文・HOME描画テストで表示、非表示、よく使う、未許可、リンク先を確認。本番反映はこのコミットのBuild結果を別途確認。


## 2026-10-15 漢字アプリのデータ取得URL修正

cetus.fun/wagaya のレスポンス書き換えとクライアントのprefix付加が重なり、/wagaya/wagaya/api/daily-kanji を取得してHTMLのJSON解析エラーになっていた。アプリディレクトリからの相対URL解決に変更。学習・保護者・保存APIとログイン先を双方の配信元でテスト（2件成功）。非JSON応答は日本語エラーで表示。DB・学年・学習データ・認可の変更なし。対象：public/apps/daily-kanji/app.js、test/daily-kanji-url.test.cjs。本番Buildと配信ファイルは別途確認。


## 2026-10-15 HOME下部リンク

HOME下部の「以前のHOME」を「🎮 キッズアプリ一覧」に変更。リンク先は https://cetus.fun/kids-app/ （HTTP取得・title「キッズアプリ」を確認）。旧HOME自体や既存アプリ・認証・DBは変更なし。home-mountテストの期待リンクも更新。漢字アプリ小学4年生の表示は利用者確認済み。



## 2026-10-15 つうちょう現金機能

2026-10-15 JST。2件の依頼を併合して実装。関連16テスト、TypeScript、Wrangler dry-run、DOM設定操作、SQLite整合性を確認。作業ブランチに保存。本番残高・既存履歴は変更せず、反映前バックアップと10/14実データ照合待ち。 詳細は[設計・検証・反映手順](passbook-cash-20261015.md)。


## 2026-10-15 反映前の確認更新

利用者のWindows PCで新しいhome-db SQLエクスポートとローカル監査を実施。integrity=ok、foreign_key_issues=0、ok=trueを報告。10月14日は完了・保留試行の根拠を確認できなかったため、推測の補填入金は行わない。バックアップの内容はGitHubへ保存しない。TypeScriptと金融機能の合成データ試験を再実行して合格。

反映後の `scripts/check-passbook-cash-upgrade.py --before <before.sql> --after <after.sql>` は既存passbook全表のスキーマ・全行を比較し、追加10表が設定前の空であることを確認する。件数一致だけでは合格にしない。認証セッションや別アプリの通常更新は比較対象外。新設定・口座作成・入出金は反映後照合まで待つ。本番デプロイ成功・反映後照合・実機確認は未確認。

## 2026-10-15 キッズ一覧といいことポイント

2026-10-15。mainのa0c12416で旧銀行/旧ポイント一覧整理、HTTP確認済み。HOMEいいことは本人/家庭/ID改変・0開始/再送・削除復元・通帳保持をテストし作業ブランチ保存。旧iikoto-apiの保存先・公開保護・バックアップは未確認なので本番未反映。 [詳細と残作業](good-deeds-20261015.md)。


## 2026-10-16 00時台 JST 確認更新（上記の保留状態を更新）

つうちょうPR4は2a83a28で統合し、10月15日18:01の自動デプロイ成功を利用者が確認。変更前後の全既存passbook行照合はok=true/issues=[]。本人の大人現金口座作成・お手伝い報酬も利用者確認済み。お小遣い5回設定・利息ONの利用者報告あり。おさいふは利用者希望で後回し。10月14日3件の補填は根拠不足のため未処理を継続。初回月次自動処理は未確認。

旧いいことWorkerの提示コードはGET/POST/DELETEのiikoto_records操作のみ、owner固定コード照合でHOME認証なし。DashboardのDB bindingはmama-bank-dbと利用者確認。旧記録を残し、新しいgood_deed_*台帳を0開始する方式を維持。10月16日00:17、旧DBのiikotoテーブル確認・最新home-dbエクスポートと整合性・両バックアップハッシュ保存がすべてOKとの利用者報告。本番移行は未実施。

今回の統合は0018金融機能と0019いいことの両方を保持する。旧API保護・新画面の本番反映・実アカウント権限確認・旧リンク切替は残作業。旧DBやつうちょうへのリセットは実施しない。


## 2026-10-16 学校じゅんび（準備）

2026-10-16、利用者が手入力先行・段階ごとの全完了通知・30登校日の達成集計先行を選択。実装とHOME関連22テスト、通知単体、DOM、SQL全旧データ保持/改変検知を確認。コードは準備段階で、本番バックアップ・反映・実機確認は未実施。 詳細：[仕様・試験・導入ゲート](school-prep-20261016.md)。


## 2026-10-16 学校準備：登校日の既定値・宿題初期項目

- 通知Worker更新完了、HOME PR8のBuild成功（12:13）と実際の段階全完了通知到着を利用者が確認。通知DB前後照合ok、既存通知4表不変。HOME照合の家系図・user_apps差分は利用者が実操作を報告。つうちょう・いいことポイントは照合上不変。祖母登録人物の表示問題は別件として未解決。
- 今回の修正：次の登校日は月〜金を既定とし、登録済みの各日最新版の登校日／休み指定を優先。土曜授業は指定可能。未来の遠い登録が直近平日を飛ばさない。祝日・振替休日・長期休みの自動判定は未実装、保護者が各日を休みにして確定する。
- 夜の表示日・APIのチェック許可日を同じ判定に統一。未登録なら持ち物は未登録のまま、DBへ仮予定を作らない。新規日付の登校日チェックも平日のみ既定ON。
- 宿題新規入力欄に漢字：／計算：／音読：を初期表示。既存版は上書きしない。項目名だけの空行は確定対象から除外。
- DBマイグレーション・通知Worker・Cron・既存データの変更なし。HOMEのコード更新のみ。
- 検証：TypeScript、Wrangler dry-run、学校準備API統合、曜日・例外単体、DOM（初期項目・空項目除外・既存内容保持）合格。本修正の本番Build・実機確認は未確認。


## 2026-10-16 ごほうびプレゼント（本番未反映）

学校準備修正版の13:07 Build成功を利用者確認。続いてプレゼント機能を独立準備。26 HOMEテスト、通知gift/学校単体、gift/既存金融DOM、旧行保持と同件数改変検出を確認。本番変更なし。 [設計・テスト・導入ゲート](passbook-gifts-20261016.md)。


## 2026-10-16 通帳表示・A4印刷（本番未反映）

通帳表示/印刷を独立実装。28 HOMEテスト、127件/長文/長い氏名のChromium画面試験、A4横9ページPDFのレイアウト・画像目視確認済み。本番DB変更・Deployなし。 [設計・検証・導入手順](passbook-book-20261016.md)。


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
[調査・権限表・移行計画・バックアップ手順](multi-family-20261018.md)。現在の5人は同じ1家庭のまま維持。HOME正本a5c8d17を調査。単一家庭のcalendar_config、漢字の大人=保護者判定、旧家計簿の共通パスワード、HOME固定リンク/自動アプリ付与を変更対象に整理。既存の通帳とプレゼントは別家庭/共有ownerからの直接APIを拒否することを合成5人＋別家庭＋sharingのローカルD1で確認。家系図APIに登録者フィルターはなく、祖母の実データが見えない原因は未特定。バックアップ監査Python3件とAPI再現1件が合格。独立ブランチ、監査・資料・テストのみ。実DBのID/role、バックアップ取得は未確認のため第2段階以降は未実装。移動・権限一括変更・デプロイなし。


## 2026-10-18 複数ファミリー：実監査結果と招待基盤の準備（未反映）

ユーザーPCのバックアップ・安全な要約を受領。5人はG1の同一家庭、U3だけowner/金融管理/プレゼント承認、家系図20人は全基準人物と連結、カレンダー5人の所属一致。人物移動・役割変更は不要。4つの追加テーブルと招待/共有グループ基盤、管理/参加画面を独立Draft PR12に準備。新家庭には通帳を自動作成せず、旧専用リンクも付けない。calendar-workerの複数家庭protocol未対応では新規招待等を停止。既存30テスト、型チェックとdry-run合格。合成データによる幅390/768/1280の表示を確認。カレンダー共有、HOME直接編集、旧学習権限の分離、旧UI整理は未完了。本番Worker/DB/ユーザー/残高/通知は変更していない。詳細は[multi-family-20261018.md](multi-family-20261018.md)。


## 2026-10-18 複数家庭カレンダー・HOME直接編集を実装準備（本番未反映）

実監査を受け、既存5人のmembership/カレンダーリンクを保持して、別家庭をHOME IDで識別する方式とhousehold/sharingカレンダーを追加。脱退後のAPI/通知/元作成者の削除も拒否。招待は明示的な有効化Secretと双方の互換性確認まで停止。新家庭の通知入口は旧通知センターへ接続せず本人の端末登録に限定。

HOME編集を長押し/マウス/タップ操作へ変更し、本人/許可された子どもの表示・お気に入り・順番を原子保存。0023は版管理と操作監査の追加2表、既存設定は移行せず初期値として利用。固定祖父母preset UIを削除。一般大人を漢字の保護者にしない判定へ変更するが、既存role/学習記録/家系図の大人編集は保持。

既存を含む35 JS/APIテスト、型チェック/dry-run、バックアップ比較Python3件が合格。Chromium合成データでタッチ長押しとPCマウス、保存/キャンセル/子ども代理編集、390/768/1280幅、カレンダー共有グループ選択を確認。PowerShellは静的確認のみでWindows実行はユーザーPC待ち。現Workerソース照合・反映後SQL照合のスクリプトと手順を追加。本番Worker/DB/残高/ポイント/既存購読を変更していない。家系図の20人は連結、未表示原因は未確定。[詳細](multi-family-20261018.md)。


## 2026-10-18 本番反映確認と招待画面のアカウント切り替え修正

複数家庭PR12はHOME本番6ab8a0aへmerge。Workers Builds成功（Version 66ae3bbd-a236-427a-8591-bc6efae2345e）を確認。ユーザーがcalendar-worker更新、反映後の全既存HOME/calendar記録の一致（after-20261018-112327）、既存機能/HOME編集の正常動作、招待スイッチ設定完了を報告。現在は実際の招待利用を開始している。反映前専用の厳密な空テーブル比較は、招待/編集の実利用が始まった後にそのまま再実行しない。

招待ページが既存ログインを検出すると、新規登録へ切り替えられないUI問題を修正。招待のfragmentを保持して現在ブラウザから明示的にログアウトするボタンを追加し、新規登録フォームを先に表示。ログイン/登録フォームの同名項目でIDが重複していた点も解消。API・DB・既存アカウント/家庭/残高は変更せず、招待の承諾は明示操作のまま。既に承諾した招待は再利用せず、新しい招待を発行する。

検証：Chromium合成データでログイン済みからの切り替え、ログアウト401/500、招待の維持、切り替えで参加が実行されないこと、新規登録の正しい値、390/768/1280幅を確認。既存HOMEマウントと招待APIの回帰テストも実行。実際に作成済みの家庭の再割当や削除は行っていない。


## 2026-10-20 JST 学校じゅんび：テンプレートと週まとめ登録
- HOME正本6148f8a・静的main d201c626を確認。独立ブランチで学校テンプレート/週登録/時間割リンクを実装。
- 関連：school-prep.js、school-weekly.js、weekly-core.js、学校画面3ファイル、timetable-link.js、home-mount.ts、index.ts、0024 migration、権限/原子性/画面/バックアップ照合テスト・反映手順。
- 既存36テスト＋時間割保持1件、バックアップ照合2件、Chromium390/768/1280幅合格。実名・実データを使わず、既存金融/通知に変更なし。本番DB/Workerは未変更。
- 本番最新バックアップ、統合/自動Build、前後照合、実機・初期テンプレート設定は未完了。詳細：[管理記録](school-templates-20261020.md)。
- 先行デモ家庭の所属解除は10/19に利用者が一覧から消失/元5人とアカウント維持を確認。物理削除ではなくデータ・監査は保管。カレンダー招待・共有の実設定は10/20の指示で保留。


## 2026-10-20 追記：本番照合と日付付き曜日見出し

初回拡張：PR14 merge 506651352efe94861c03f4b34b61e1c2d470ad66、HOME Build 93666357-e7f0-4259-a895-2c31b4ba61ed成功、Version 61f5720c-5a8b-4a9d-9d27-b1412c809900。利用者の前後照合はALL OK、旧行・スキーマ一致、新2表追加。初期テンプレート設定も利用者報告済み。

続報：「月曜日（19日）」等の見出しが未分類となる不具合を修正。weekly-core.jsで「火曜(10/20)」「水曜日（2026/10/21）」も扱い、省略年月は対象週から補完した上で日付・曜日を照合。対象週外・矛盾・別年は後続本文も未分類に保つ。年/月またぎも検証。実際の宿題本文は公開資料やテストへ保存しない。

パーサー3件＋学校週登録API1件、TypeScript、Worker dry-run、Chromium390/768/1280幅の合成画面テスト合格。DB/保存API/認証/通知/Cron/R2/他Workerの変更なし。本修正のBuild成功・利用者の再貼付結果はこの記録時点で未確認。兄妹招待・カレンダー共有は保留を維持。


## 2026-10-20 カレンダーの複数選択（本番未反映）

利用者に通知の複数選択の意味を確認し「通知のタイミング」と回答。HOME正本576fdc2から独立作業で実装。全体39件＋ペイロード1件、バックアップ比較2件、TypeScript/dry-run/2Worker構文、Chromium390/768/1280幅の合成テスト合格。本番DB・Worker・予約・サブスクリプションは未変更。 [設計・試験・導入手順](calendar-multi-20261020.md)。


## 2026-10-21 学校じゅんび：子どもの日付選択

HOME正本02a53ddを再取得して対象ソースとローカルの一致を確認。子どもの日付欄の非表示とPOST当日制限を修正。対象：学校app.js/school-core.js/school-prep.js、日付単体/既存API統合試験と合成ブラウザ試験。DB移行・既存行一括更新なし。本番反映前の記録であり、Deploy/実iPhone確認は未確認。

検証結果：HOMEのNode統合・単体41件、TypeScript、Wrangler dry-run合格。合成Chromiumで390/768/1280幅、過去日の完了/取消、タブ・画面復帰時の日付維持、未来チェック停止、保護者の既存編集UIを確認。本番の実データを使用した試験入出金やチェック操作は行っていない。


## 2026-10-28 つうちょう：複数人・複数回・過去日のお手伝い（本番未反映）

HOME正本338aee5を再取得し、独立した作業場所・ブランチ用に実装。新API/DB9件＋実JS画面4件、既存の現金/利息/お小遣い/おさいふ/プレゼント/取込/通帳印刷を合わせ19件合格。型チェック/Worker dry-run、バックアップ照合Python2件合格。現金試験では0018→0025のfixture適用順を修正し、従来の検証を保持。全体確認の既存2失敗（foundation古いfixture不足、calendar-home旧期待）は未変更版でも同じ失敗を再現。実機新UI・最新バックアップ・本番反映はまだ未確認。[設計・試験・バックアップ手順](passbook-repeat-20261028.md)。


## 2026-10-29 つうちょう：付与履歴の取り消し

前件PR19（e50f769）のhome-worker Build成功と利用者の前後照合OKを確認済み。過去分付与の取消操作欠落を追加修正。passbook-reversals.ts、passbook.ts、app.js、API/画面試験、読取専用バックアップ照合を準備。本番の取消・入出金は未実施。 [操作・設計・確認手順](passbook-reversals-20261029.md)。


## 2026-10-29 からだカレンダーの入口

付与履歴取消のhome-worker Build成功と利用者の前後照合EXISTING DATA ALL OKを確認済み。続いて依頼されたからだカレンダーの入口を既存HOMEに追加。既存のからだパワー・お薬タイマーのリンクを保持し見出しを「からだ・お薬」に変更。JS構文確認合格。コード作成時点で実機クリックは未確認。


### 2026-10-31：外食料金・回転寿司のお皿計算
既存URL `/wagaya/apps/dining-prices/` の店舗一覧の前に、税込単価×枚数の計算を追加。単価追加・行削除・枚数の直接入力/±・単価を残した枚数リセット。家庭ID別のlocalStorageに端末保存（端末間同期なし）。店舗料金D1/API/認証/他アプリは変更しない。単価は店頭表示を利用者が入力し、公式料金の仮登録はしない。単体4件とChromiumで計算・復元・入力不正・行追加削除・家庭切替・320/390/768/1280px・既存食べ放題・保存不可時を確認済み。本番反映はGit自動Buildの確認待ち、iPhone実機は未確認。からだカレンダーHOME連携は利用者指示により保留を継続。


## 2026-10-30 からだカレンダーのHOME本人連携（本番未反映）

利用者の2DB監査OK（旧本人3、記録2）を受けて実装。関連39件、バックアップ照合Python2件、TypeScript/dry-run/構文確認を実施。本番の新表適用/Worker反映/本人連携は未実施。rootの家族基盤fixtureは0022保持検証を残して依存する0026を後から適用する順へ調整。 [設計・試験・反映手順](body-calendar-home-integration-20261030.md)。


### 2026-11-02：からだカレンダーHOME連携の反映開始
利用者が最新のhome-db/calendar-dbバックアップ取得・実バックアップでの移行予行確認の成功、calendar-db追加6表の適用、固定版9a4be6391ad24253fa6b07fa63c9a11b8525aad4のcalendar-workerへのDeploy完了を報告。HOMEへ同版の機能を統合し、既存の回転寿司お皿計算を保持。本番のHOME自動Build成功と、追加SQL適用後の既存データ照合・本人を明示した旧アカウント連携・実機確認は未確認。照合前は新規記録・プロフィール作成・本人連携を行わない。

統合版の再検証：TypeScript・Worker dry-run、からだカレンダーAPI/画面・家族招待・HOME並び順・食べ放題/お皿計算の23件、バックアップ照合Python2件が合格。HOME Buildと利用開始前照合は次の段階。


### 2026-11-02：からだカレンダー編集時404を修正
本人連携は利用者が成功を確認。公開URL `/wagaya/` 向けのJS変換が編集URL中の単独の `/` 文字列も書き換え、PUT先を `/records/wagaya/<id>` にしていた。画面のURL組立てを完全な `/records/<id>` の形に変更し、公開変換処理自体・DB/API/権限/記録には変更なし。実際のmountedHomeを通した配信JSで新規POST・編集PUT・削除DELETEのURLを検証する回帰試験を追加（修正前の失敗・修正後の成功を確認）。関連API・画面・HOME公開URLの17件合格。本番Buildと利用者の再編集結果は確認待ち。個人の記録内容は資料へ転記しない。


### 2026-11-02：からだカレンダーの予測・周期分析・予定確認を拡充
利用者が編集修正の成功と過去4か月分の入力を報告。HOME画面で次回開始日・残り日数・予測期間・観測された開始日の幅を明示し、月カレンダーで記録/予測/開始幅/今日/メモを区別。前月/翌月/今月/予測月への移動、日付から新規記録、プール・旅行・学校行事の日との重なり確認、平均周期/日数/幅・直近6周期グラフと計算説明を追加。
計算は権限確認済みの本人レコードをブラウザ内で使用。2回以上の異なる開始日から直近6間隔の平均を計算。終了日未入力でも周期に使用し、期間は終了済み直近6回の平均（終了済みがなければ日数を捏造しない）。同日開始は重複除外、未来/不正日付は計算対象外、終了期間の重なりは予測停止・確認案内。予測日超過時は未記録の周期を捏造して未来へ繰り返さない。終了日不明のカレンダー表示は開始日だけとし、古い未完了記録が全月を着色することを防ぐ。
大人の自分自身に限り折りたたみの排卵時期/PMS関連の参考を追加。NHS PeriodsとRCOG Managing premenstrual syndromeを参照した日付の単純な引き算であり、診断・排卵確認・避妊の用途には使えない旨を画面内に明記。子どもや保護者が子どもを見る画面にはこの大人向け説明を表示しない。
DB・calendar-worker・権限・共有・通知設定の変更なし。健康データの端末保存/外部送信も追加しない。旧予測APIは維持し、追加表示は本人レコードから計算。既存の記録をそのまま使用する。公開用変換後JSで追加POST/編集PUT/削除DELETEを回帰検証。関連25件合格、Chromiumで320/390/768/1280px、実際のmountedHome変換、予測日から記録POST、子ども画面での大人用非表示・JSエラーなしを合成データで確認。本番Build/実機は確認待ち。


### 2026-11-02：焼肉ウエストの支払方法別割引目安
利用者指定の現金10%OFF／その他支払い5%OFFを、既存の焼肉ウエスト橋本店（west-hashimoto）のコースカードと店舗間比較カードに併記。表示合計を一律割引して1円単位で四捨五入した概算。既存の税込料金・通常差額・最安判定は割引前のままとし、カードに明示。他店（うえすたん・ヌルボン等）には適用しない。クーポン条件/対象/端数処理による差は目安表示とする。利用期限の日付は未提供のため推測した自動終了日は設けない。人数変更と連動し、スマホの割引カードは1列。既存店舗データ・DB・WorkerAPI・認証・お皿計算は変更なし。関連10件合格。Chromiumで公開URL変換後の表示・人数変更・他店非適用・320/390/768/1280px・JSエラーなしを合成データで確認。本番Build/利用者実機は確認待ち。


### 2026-11-07：HOME家計簿の予定・楽天CSV（本番未反映）

2026-11-07着手（UTC）。ローカル `fix/budget-schedules-csv-20261107` にコードと合成データの関連51件検証を用意。GitHub送信・本番変更・マージ・デプロイなし。 [修正内容・検証・残作業](budget-schedules-csv-review-20261107.md)。


### 2026-11-09：楽天CSVの支払月確認（本番未反映）

提供CSVの構成を読み取り専用で確認。手数料列の別名と未確定支払月の判定、請求月の一致確認を追加。実明細・ファイル名はリポジトリへ保存しない。合成データの関連53件合格。本番バックアップ・隔離復元・画面確認と反映許可は引き続き必要。[詳細](budget-schedules-csv-review-20261107.md)。


### 2026-11-09：翌月以降の利用を取り込む（最新・本番未反映）

「翌月以降」も請求月未確定として保存し、開始日以降の利用を支出・カード未払金へ一度だけ反映。請求月の設定/確定CSV再取り込みでは金額を再計上しない。半角・全角店名の照合、分類再利用、年越し、確定済み保護を検証。関連60件合格。目視/実機・実バックアップ復元・本番確認/許可は残る。[詳細](budget-schedules-csv-review-20261107.md)。


## 2026-11-13 HOME家計管理の資金繰り・固定費終了管理

開発ブランチ review/home-budget-csv-20261113 で、カード合計・照合・更新履歴、資金繰り、固定費の終了管理を実装。検証は家計簿の自動テスト・フォーム送信のローカル検証・Workerのドライラン。本番のデータ変更および反映は未実施。


## 2026-11-14 HOME家計管理の月末資金繰り

家計管理の月末資金繰り改善を fix/home-budget-monthly-shortfalls に実装。現時点で本番未反映。


## 2026-11-16 HOME家計管理の月末残高の内訳

月末残高見込に当月だけの計算内訳を追加し、翌月以降の不足見込を月別表示に変更。開発ブランチで検証。本番未反映。


## 我が家からプリントメーカーを開く

我が家ホームに、公開済みのプリントメーカー一覧へのリンクを追加。対象は HOME Worker のホーム画面。


## 2026-11-17 時間割の宿題欄

時間割の宿題欄を折りたたみに変更。時間割画像と学校じゅんびへのリンクは既存の場所から利用できる。


## 2026-11-17 HOME家計管理の資金見込の照合

同月の手当、給与・振替の重複候補、使用可能額の安全判定、HOME配下で日付区切りがURLに変わる問題を開発ブランチで修正。本番反映用の差分に含める。


## 2026-11-17 HOME家計管理の引落月別収支

月別の予算管理を前月給与と支払月で表示するよう開発版へ追加。現金支出・カード引落・翌月繰り越しと手当の変更・停止を実装。

## 2026-11-17 HOME家計管理の目的別積立

開発ブランチ `feat/home-budget-savings-goals` で積立目標・予定・履歴、旧データの引継ぎ、カード利用予定、使用可能額、非公開カレンダーを実装。資金の取り分け・振替・支払い・借入返済・カード引落・カレンダーの合成データ試験を追加。型チェック・Workerビルド・関連98件が合格。全体テストの4件は改修前の版でも同じ失敗を再現。本番未反映。

## 2026-11-17 HOME家計管理の口座別資金繰り

口座の月選択、引落期限ごとの追加準備額、未来の残高推移を実装。月またぎ、カード支払日の変更、口座間振替、同日・後日の入金、積立確保と実残高を合成データで検証。

## 2026-11-17 HOME家計管理の口座別追加準備額の表示

口座名と合計を見出しにし、期限・内訳を小さく字下げして表示。口座詳細の準備期限も同じ表示にそろえた。

## 2026-11-17 HOME家計管理の月末見込の内訳

当月の口座内訳に、月初からの実績増減、家計簿の現在残高、反映済み取引を表示。今後の入金予定を既に反映した入金と見分けられるようにした。

## 2026-11-18 HOME家計管理の口座別通帳表示

通帳形式の口座カードと追加準備額の内訳を実装。関連105テスト、TypeScript、Wrangler dry-run、合成データでのPC・375px表示、振替予定の編集・確定を確認。2026-11-18にhome-dbバックアップからの復元確認成功を利用者から報告。今回の差分にDBマイグレーションを含めない。

## 2026-11-18 HOME家計管理の口座一覧

口座タブ上部に全口座・現金の現在残高を表示し、対応する口座カードに移動できるようにした。関連105テスト、合成データによるPCでの移動操作、375px幅の一覧を確認。

## 2026-11-18 HOME家計管理の月別口座一覧

口座タブ上部の一覧を年月選択に連動させ、月末見込または過去月の実績を表示。関連105テスト、翌月ボタンと年月の直接入力をブラウザーで確認。


### 2026-11-24 外食料金・カリフォルニアステーキ 野方店

カリフォルニアステーキ 野方店のメニューと家庭別の初回取込を実装。対象はHOMEの外食料金。実装ブランチは feat/dining-california-nogata。


### 2026-11-26 おしゃべりへの入口

HOME のリンク表示を準備。データベース変更なし。開発ブランチ feat/home-oshaberi-link。


## 2026-11-27 家計簿：収入見込みと翌月カード予算

HOME正本a3f8d12から専用開発ブランチへ改修。収入見込みとカード予算を既存計算へ統合し、PCとスマートフォン幅の合成ブラウザで設定保存・月別変更・再計算を確認。本番は未変更。 [設計・検証](budget-income-outlook-20261127.md)。

最終検証：家計簿関連119件合格・失敗0、TypeScriptとJS構文検査、ローカルesbuild成功。個人データを含まない合成ケースで偶奇手当/年越し、実績置換/取消、予定確定前後、カード請求/固定費の二重計上防止、繰越/確保額変更、不足/同日入金、未分類入金、APIの本人分離/再送/監査再生を確認。

### 2026-11-27：家計簿カード請求操作を統一
- HOME・予定・口座明細・カレンダー・カード一覧から同じ請求詳細を開く。請求保存後も同じ詳細に留まり、引落確定が可能。明細との差額理由を選択式にし、仮登録額と実請求額が一致する場合は理由を自動記録する。残高・監査・認証・DB構造は変更なし。実データ確認は未実施。

## 2026-11-27 HOME家計簿：楽天CSV重複除外・立替

feat/home-auth-foundation（起点 2a73480）の家計簿のみ改修。既存のCSV識別番号を優先し、同一カード・日付・正負金額・正規化店名の既存明細を件数単位で照合。登録済みの分類・残高・履歴は保持。新規CSV支出から立替先を指定し既存の立替精算に連携。DBスキーマ・Worker設定変更なし。家計簿単体94件合格、本番ビルド・反映・実データ確認は未確認。
## 2026-11-18 HOME おせっかい通知

別開発ブランチでおせっかい通知を実装。データ移行・本番配信は未実施。 [設定・検証・反映手順](osekkai-20261118.md)。

2026-11-18 おせっかい通知のローカル確認。TypeScript、esbuild、関連7テストが成功。設定の作り直し後の服薬催促停止と、同日の辞退対象の再誘導停止を追加確認。合成データのブラウザーで姉妹選択・保存・プレビュー・宿題の表情と完了履歴を確認。Wranglerのdry-runは自動承認レビューで拒否され、ローカル検証へ変更。本番未反映。


### 2026-11-28 おせっかい通知の統合

2026-11-28 旧 f66b733 を最新HOME 8afd1ae に統合、通知センターUI接続。型チェック、ローカルバンドル、関連5件合格。

### 2026-11-28 おせっかい通知：スマートフォン表示修正

旧通知センターの横並び .rule クラスと設定フォームの衝突を解消。専用クラスと画面幅に応じたグリッド、曜日チップ、入力幅の制限を追加。通知API・配信設定・保存済みデータは変更しない。

### 2026-11-28 通知センター：姉妹ふたり・通常通知のデザイン

おせっかい設定に対象児童のボタン選択と同一家庭の2児童一括登録を追加。各児童の設定は独立し、登録は一括トランザクション。通常通知の一覧と入力欄を同系統のカード式UIに変更。既存通知のAPI・時刻・データ・登録先は維持。関連5件合格、実機未確認。

### 2026-11-28 HOME上部通知枠・iOSのおしゃべり入口

HOME上部のおせっかい通知枠を全員から削除し、通知センター内の本人のお誘い・保護者設定を維持。iPhone/iPadではURL往復なしで既存のおしゃべりログインを開く。他端末は既存の認証連携を維持。サーバー側認証・利用時間・家族権限は変更なし。関連5件合格。iOS実機の元のエラーと反映後の動作は未確認。

### 2026-12-08：漢字の保護者表示
HOME入口と保護者向けの当日課題・習得一覧を追加。


### 2026-12-13：楽天カードCSVの自動取り込み
楽天カードCSVの請求月判定、重複除外、簡易一覧、未分類登録と立替の詳細入力を実装。CSV回帰33件とPC・スマートフォン幅の合成CSV操作を検証。


### 2026-12-13：楽天カードの表示名
カード、収支、引落予定、家計カレンダーのカード表示名を統一。CSVの入り口を1つにまとめ、カード選択をファイル名に連動。


## 2026-12-13 HOME家計簿 STEP 01 楽天CSV

起点 `3320f2a`。楽天CSVの未確定明細の複数照合と全件登録済み表示を修正。CSV関連36件成功。Worker全体試験は237件成功、起点でも再現する6件が失敗。コードの詳細は `card-csv.js`、`app.js`、`budget-imports.test.mjs` を参照。


## 2026-12-14 HOME家計簿 STEP 02 共通UI

起点 `2b35130`。共通のナビゲーション・一覧表・フォームを導入。TypeScript、合成データのChrome操作試験（幅1280px・390px）、Workerテストを実施。Workerテストは237件成功、起点でも同じ6件が失敗。


## 2026-12-14 HOME家計簿 STEP 03 統合収支一覧

起点 `3ffdc2f`。統合収支・全期間検索・明細の内訳を追加。分類移行前後の立替集計を統一。保存済みのrevision 149で、11月・12月・翌1月の口座・請求・カード予算・資金繰りを読み取り専用で比較。


## 2026-12-14 HOME家計簿 STEP 04 立替管理

起点 `dc58ef8`。立替一覧、相手別未精算、精算完了履歴、入金・免除・取消を追加。ChromeのPCとiPhone相当幅で合成データを検証。全体テスト248件成功、起点でも再現する6件が失敗。

## 2026-12-14 HOME家計簿 STEP 05 口座・現金

起点 `f175d1a`、本番ブランチ `feat/home-auth-foundation`。口座・現金一覧、根拠と入出金履歴、現金保管場所、残高更新、振替重複確認を追加。revision 149の読み取り専用コピーで3か月分の既存計算が一致。Chromeの1280px・390pxで合成データの画面操作を検証。全体テスト260件中254件成功。失敗6件は起点でも再現。

## 2026-12-17 HOME家計簿 STEP 06

起点 `52d7e7b`。月別予定と定期設定を統合し、既存実績との照合・本人通知の更新範囲限定を追加。revision 149のコピーで3か月分の既存集計が一致。隔離D1で生成、再送、取消、監査を検証。ChromeのPC幅とiPhone相当幅で定期収入、照合、取消、スキップ、現金支払を確認。

## 2026-12-17 HOME家計簿 購入予定リスト

起点 feat/home-auth-foundation 52d7e7b1e2eca1ffbe402f82d27483186abc8a30。レビュー用ブランチで購入予定一覧・一括入力・照合・別枠見込額を実装。関連ファイル: household-budget の app.js / purchase-list.js / style.css / index.html、budget-core.js、index.ts、関連テスト。既存状態の変更なし、購入予定登録時に残高・明細・予定引落は変更なし。Node合成単体テスト124件合格。API/アセットの追加試験コードは作成したが Miniflare/Wrangler が実行環境にないため未実行。画面実機、本番デプロイ、実データ照合は未確認。

統合追記：STEP 06のコミット 4df192012b794502646c4146687213031d1aba09 を取り込み、既存予定生成・カード予測の計算を保持。両機能の単体テスト132件合格。購入予定の実データは未登録。

## 2026-12-17 HOME家計簿 STEP 07

起点 `e64d8de`。購入予定リストを含む最新版から、資金準備一覧、日別残高見込み、全体不足と振替候補の表示、振替予定の事前試算を追加。revision 149のコピーを確認。監査再現では revision 45 のCSV取込で、当時の実装 `9379758` による同一入力の結果が保存ハッシュと一致した。現行コードとの差は `entries.csvBilling` のみで、仕訳は一致する。現行コードだけでの監査再現はこの箇所で止まる。履歴やハッシュは変更しない。

## 2026-12-18 HOME家計簿 STEP 08

起点は feat/home-auth-foundation の STEP 07（ac8973f）。2枚共通の使用可能額、確保できていない原因と明細への導線、未反映カード利用の仮登録とCSV照合を追加。休日で引落月が変わる請求は読取時に請求月で利用を集約。実データの状態JSONと監査は改修前に読み取り、隔離SQLiteで復元を確認。実取引の試験登録なし。

## 2026-12-18 HOME家計簿 STEP 09

起点は STEP 08（85ea419）。年間一覧を既存収支、請求、口座予測の読み取りだけで構成。改修前に本番 revision 149 と STEP 08 の検証済みバックアップの一致を確認。

## 2026-12-18 HOME家計簿 STEP 10

起点は STEP 09（9fb730e）。ホームの情報配置、操作メニュー、月切替、内訳への移動を刷新。改修前に本番 revision と STEP 08の復元検証済みバックアップを照合。

## 2026-12-18 HOME家計簿 STEP 11

[総合検証結果](budget-step11-verification-20261218.md)。本番と隔離復元を照合し、PC・スマートフォン幅およびVISA実CSVのプレビューを確認。今回の差分は引き継ぎ資料のみ。

## 2026-12-22 HOME家計簿 支出入力を簡略化

利用者が仮合格としたプレビューを既存の新規支出・立替フォームに反映。既存の登録・再送・監査・集計経路を使用し、データ移行は行わない。

## 2026-12-22 HOME家計簿 月別家計表

仮合格を受けて本人限定の読み取り画面を作成。確定で収入・固定費・保存済みのカード見込が消えないことと、既存状態・操作履歴を閲覧で更新しないことを隔離環境で確認。

## 2026-12-22 HOME家計簿 月別表の追加・編集

翌月ゆうちょの予定と月別固定費、収入予定、過去・当月支出、残高調整、カード仮登録を隔離環境で確認した。

# 支出入力プレビュー

2026-12-22 JST。起点は `feat/home-auth-foundation` の `4196dde74d4c98bec2dc50f65d5c3259ba78b4ab`。

レビュー画面は所有者限定の試用サイトで配信する。試用サイトはChatGPTの所有者認証を使用する。HOME側へ組み込む場合のアセットパスは `/apps/household-budget/expense-preview/index.html`。既存のHOMEセッションと `household-budget` の本人権限でHTML・JS・CSSを保護する。既存の支出フォームと本番Workerへの反映は利用者のレビュー後に判断する。

## ビルド

`cloudflare/home-worker` で `npm ci` を実行してから、以下のいずれかを使用する。

- 静的試用サイト用の成果物は `node previews/expense/build.mjs /path/to/dist`。
- 隔離Worker用の成果物は `node previews/expense/build.mjs public/apps/household-budget/expense-preview`。生成物はレビュー用であり、既存の本番用アセットに含めない。

## 保存とデータ

フォームの保存は既存の `applyBudgetCommand` と `entry.add` で、ページ内の合成データへ適用する。通信・ブラウザの永続ストレージ・本番APIは使わない。試用記録は再読み込みで消える。日付は日本時間の当日を初期表示する。日付と前回の支払元を使い、金額・任意項目だけをリセットする。支払元のグループは `paymentOrder` で定義する。

カテゴリ未選択時は既存処理の「その他」を使用する。カテゴリ候補と履歴の立替相手はすべてサンプル。立替相手は取り消されていない立替の利用回数順に並べ、同じ表記だけを再利用する。資金の振替・立替回収は別操作のまま。

## 確認と次工程

- TypeScript・Worker dry-run・隔離API試験18件を実施。本人、家族、子ども、未ログインのアクセスと保存エンドポイントがないことを確認。
- 合成データでPC幅1280pxとiPhone相当幅390pxを確認。通常支出、連打での複製防止、立替相手の再選択、新規相手、PayPay、内訳、連続入力と再読み込みを検証。高さ505pxで保存ボタンが見えることも確認。iPhone Safariの実機キーボードは未確認。
- 本番への組み込み前に、既存カテゴリ名との対応、実口座と現金保管場所、前回支払元、既存の立替相手を照合する。既存のコマンド送信・再試行・監査と統合し、追加の回収UI改修は別工程とする。

# AWOP-10-08-C0 Queue待ちの同一HTTP経路での比較

- Worker: `coordinator`
- Attempt: 旧TSとRustの認証済みQueue受領を同じローカルHTTP経路で比較
- Outcome: `completed`
- Execution Repository: `control-plane`、`spec`
- Updated At: 2026-12-08T03:05:10Z

## 実行結果

同じMac、既存PostgreSQL 16.15の一時DB、同じ合成入力とHTTPクライアントで、TypeScript `7712161` とRust `ecd2b5c7` の認証付きタスク受領を交互に実行した。各版4件のウォームアップを除外し、各12件を集計した。全32件で受領が成功し、Queueからの取出しと有効なClaimの保存を確認した。

| Control Plane | 計測数 | Queue待ち中央値 | Queue待ち最小–最大 | HTTP応答中央値 |
| --- | ---: | ---: | ---: | ---: |
| TypeScript `7712161` | 12 | 53 ms | 49–89 ms | 179.42 ms |
| Rust `ecd2b5c7` | 12 | 4 ms | 4–5 ms | 38.63 ms |

## 変更Path

- `docs/migrations/rust/compatibility-matrix.md`
- 製品コードの変更なし。固定ソースの展開、測定用のRustとTypeScript、計測ログは共通基盤のruntimeに保存した。

## 検証

- 同じHTTP/1.1クライアントから、両版のloopbackサーバーへ同じ形式で `POST /api/runner/v1/tasks/claim` を送った。Rustは既存のAxumルーター、TypeScriptは既存のNext.js受領ハンドラーに同じ内容のRequestを渡す局所サーバーを使用した。
- 81件のMigrationを適用し、計測直前の `eligible_at` と保存した `claimed_at` の差を集計した。HTTP応答時間は要求送信から本文を読み終えるまで。実行順を対ごとに入れ替え、両版12件を記録した。
- Rust 1.99.1のデバッグビルド、Node.js 24.22.3とJitiを使用した。対象試験1件成功、失敗・skipなし。既存コンテナは1台のまま。今回作成した一時DBとロールだけを削除した。
- Workerの試行は一時出力先が書き込み範囲外で停止した。Coordinatorが既存権限で比較用の固定コピーを用意した。初回の計測はHTTPクライアントへの暗号プロバイダー未設定で開始前に停止し、既存の製品側初期化を測定用コードから呼び出して再試行した。[Workerの作業記録](./20261208T025613Z-slot-1-attempt-01.md)

## Findings

- 測定範囲はMac内の直列HTTP受領とDB保存まで。VPSのネットワーク、TLSプロキシ経由、製品ビルド、複数Runnerの同時受領、CIの所要時間は今回の計測範囲外。[先行測定](./20261207T045226Z-coordinator-queue-claim-comparison.md)

## Follow-up

- 同じ実行機・キャッシュ・検査範囲に揃えたCI比較を、Queueの値と分けて記録する。

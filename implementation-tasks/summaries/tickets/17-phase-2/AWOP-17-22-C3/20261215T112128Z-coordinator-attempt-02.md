# AWOP-17-22-C3 Staging入口とログイン復帰経路の確認

- Worker: coordinator
- Attempt: 手動確認 02
- Outcome: completed
- Execution Repository: awop-ops
- Updated At: 2026-12-15T11:21:28Z

## 実行結果

Stagingでのログイン復帰に加え、登録用コード発行、Runnerでの交換、登録後の通信を分けた。隔離環境で本人認証・IP制限と両コードの使い分けを確認した。 [担当者の検証記録](./20261215T110655Z-slot-3-attempt-02.md)

## 変更Path

`deployment/staging/` のCaddyfile、手順と検査、`tools/awop-ops/src/release.rs` の試験

## 検証

配布検査と52試験が成功。本番設定に差分なし。隔離Caddyと一時Chromeで初回Basic認証からの復帰、許可外の拒否、別タブ失効、両発行・交換・再使用の拒否を確認。上流は試験用で、実際の登録は行っていない。

## Findings

旧設定では発行が401で停止した。本人の操作と専用コード交換を別に扱うことで解消した。別の未ログイン状態で401の後に発行を続けると、ブラウザから追加のBasic認証を求められる場合があった。

## Follow-up

Webの登録コード発行元は確認済み。再認証コード発行は模擬した。運用ツールの既存の整形差分は対象外。外部の接続確認は別チケットで行う。

# AWOP-04-13-C1 Verified ImpactからFinalizerへの配信

- Worker: Coordinator
- Attempt: 手動記録／旧結果継続ゲートの第3ケース
- Outcome: `completed`
- Execution Repository: `control-plane`、`spec`
- Updated At: 2026-12-08T05:13:06Z

## 実行結果

認証済みの結果受付から既存の経路でVerified ImpactとSnapshotを保存し、同じSnapshotに結び付くFinalizerの保留証跡を確認した。Mapを旧状態にした期間は自動Finalizerの開始要求が拒否され、配信命令と配信済み証跡は増えなかった。Mapを現在に戻すと、本番と同じ回復処理が確定済みのSnapshotを読み、COMMIT命令を1件だけ保留状態にした。同じ開始要求の再送でも命令と証跡は増えなかった。

## 変更Path

- Control Planeの `crates/awop-control-plane/tests/browser_auth_http.rs`
- specの `docs/migrations/rust/feature-inventory.md`

## 検証

- `90c0bd4` に現在の試験とスコープ承認修正を重ね、81件の移行を適用した専用PostgreSQLで `session_http_matches_cookie_csrf_and_persisted_transition` が1件成功。失敗・無視0件。専用DBとロールは片付けた。
- Control Planeの登録作業ツリーに試験差分を適用した。試験ファイルは実行したコピーと同一で、対象の `rustfmt --check` と `git diff --check` は成功した。Finalizerの関連製品コードには、別の復旧証跡処理での内部型名の違いがあった。
- 続いて現行作業ツリーから同じ試験をビルドし、81件の移行を適用した専用PostgreSQLで1件成功した。失敗・無視0件。専用DBとロールを片付けた。

## Findings

- 今回の実DB試験は、Verified ImpactとSnapshotを保存する既存試験と、別fixtureでFinalizerを再送する既存試験の間をつないだ。今回の確認範囲はCOMMIT命令がDBに保留として保存されるところまで。[既存試験の照合](../../../2026-12/08/20261208T041824Z-review-g2-verified-impact-finalizer-order-slot-1-attempt-01.md)

## Follow-up

- 正規CLI受領から子Task作成までの回帰と、統合版の必須CIを確認する。旧ゲート撤去は両者の実行結果とG1受入を確認した後に判断する。

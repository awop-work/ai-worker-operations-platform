# decision-review-cp-claim-replay-guards-remaining 実行Summary

- Task: decision-review-cp-claim-replay-guards-remaining
- Worker: slot-1
- Attempt: 1f1ed7ea-33a0-41b8-bba7-7c742c9b728f
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-10-27T14:46:20.009Z

## 実行結果

旧版との差分に動作上の回帰は確認できなかった。一方、ユーザーが退けた表面的な整理が2か所に残っており、対象の混在判定の整理は未完了。

## 変更Path

- なし

## 検証

- shasum -a 256（対象の現行・旧版ファイル）: 現行: web-self-task-receipt.ts f6abd94770ea36d8717160058606356ccc72af0a2c3c7705b9cb8809cf4fc9b4、claim-reservation-replay.ts b0d9f58de92d894d677e13d975ca43865f979cfae06b1d8a2b6b5fe0be242284、web-self-task-receipt.test.ts c38ef10a0e53319232934344a4c7dcae08503d2b6499e2b4a85e2d0669d1fe05。旧版: 同順に 9909526fd7a5bc264d261a5b54b716f4796f0360906a47457bc52d423839cc6f、c274b4167a31d05f97597a5e83e3f2fb223ecb0702cd6f9f04dbd5801efb3fa3、251664a03b651533cbf3097142bc3db2d0ec1d6e9446732aaa9225c3cda67b3a。
- diff -u（対象の現行・旧版ファイル）: 3ファイルの全差分を確認。実行順と短絡評価を含む静的な比較を行った。
- テスト・ビルド・DB・ブラウザ: 依頼に従い独立実行していない。strict compile と skip なし27テストは Worker attempt c6d32dee の報告であり、本レビューによる実行結果ではない。専用実DBの競合検証とブラウザ検証も別途必要。

## Findings

- 報告（未検証）: [P2] VersionとLease expiryの検証を実際に分離する — src/control-server/task-assignment/claim-reservation/claim-reservation-replay.ts:277。8項目のversion検証と2項目のexpiry検証が同じOR条件に残り、コメントだけが判断軸を区別している。Versionの増分規則と日付妥当性は独立した不変条件で、片方の変更時にも全式を追う必要がある。現行の順序と同じpersistence errorを保った連続guardに分けるのが最小の改善。null確認の同じ混在（235–241行）も、順序を保った連続guardで整理できる。
- 報告（未検証）: [P2] Commandの照合を意味のある判断軸に分ける — src/control-server/task-assignment/claim-reservation/claim-reservation-replay.ts:296。commandMatchesは14項目で、subject identity、commandの種類・schemaとpayload、expected version、sequenceを一つの条件に残している。外側をentity別に分けても、payloadやversionの変更時に無関係なidentityまで読み解く必要があり、今回の混在判定の整理が完了していない。既存の項目順と遅延評価を維持し、連続するidentity、payload、version等のまとまりを明示する最小の分割を推奨する。
- 報告（未検証）: 動作回帰については指摘なし。旧版と比較すると、30の完全性null条件、10のversion／expiry条件、40のreplay照合条件、Web replayの8条件はいずれも順序と短絡が保たれている。2回のsameJsonValue、各プロパティの読取順、エラー優先順位、トランザクション、replay結果、親子Task方針に変更は見当たらない。判定は差分の静的確認に基づく。
- 報告（未検証）: 追加Webテストは正常なDUPLICATEと、generation変更、command／execution無効化、WAITING、Claim解除を確認し、拒否時にmembershipを読まないことを確認する。Task assignee変更、Claim status変更、Claim assignee変更は追加ケースでは直接検証していない。既存のClaimテストはpayload・Task versionの不一致とreplay結果を確認する。要件 requirements/06-task-assignment.md:33、37、61–63 は再送による復活防止と子Task単位の受領を定める。

## Follow-up

- 残る2つの混在判定を整理する場合は、null検査・値検査・sameJsonValueの順序、短絡、既存エラーを維持し、関連する検証を実行する。

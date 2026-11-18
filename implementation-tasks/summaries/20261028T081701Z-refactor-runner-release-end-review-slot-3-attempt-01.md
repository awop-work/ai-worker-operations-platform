# refactor-runner-release-end-review 実行Summary

- Task: refactor-runner-release-end-review
- Worker: slot-3
- Attempt: 49c676d6-8212-48f8-bc4e-a11ea8e425b6
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-10-28T08:17:01.270Z

## 実行結果

指定範囲を読み取り専用でレビューし、独立した責務が同じワークフローに混在する保守上の指摘を2件確認した。release.ts の SHA-256 は指定値と一致した。リリース実行やテストは行っていない。

## 変更Path

- なし

## 検証

- shasum -a 256 packaging/release.ts: 5f1a79f4f7f943f922e2ee592b480b84b6880910d2acacaebb97338b63826f95。指定値と一致。
- read-only source and test inspection: packaging/release.ts の 1001–1741 行、関連する呼出元、DMG・署名関連テスト、関連要件と指定された保守性・テストのスキルを確認。テスト、ビルド、署名、公証、ネットワーク接続は実行していない。

## Findings

- 報告（未検証）: 観察・提案: packaging/release.ts:1267、SHA-256 5f1a79f4f7f943f922e2ee592b480b84b6880910d2acacaebb97338b63826f95。verifyRunnerDmg は、マウント内の配布物の妥当性判定（Applications link、manifest、ファイル名、署名要件）と、マウントの detach・cleanup および複合エラーの管理という独立した変更理由を同じ try/catch 内に持つ。配布物の検証条件を変更する際にも、資源解放とエラー優先順位の制御フローを読み分ける必要がある。最小案は 1304–1330 行のマウント内容検証を、mountPoint、image、requireSigned を受ける非公開関数へ抽出し、attach、detach、cleanup とエラー集約は現位置に残すこと。検証順、署名必須判定、失敗時の phase・cause、detach 失敗時のディレクトリ保持を維持する。既存の tests/unit/awop-05-10-r7-dmg-distribution.test.ts:207 以降は detach 失敗、成功、EBUSY retry と cleanup を確認するが、macOS 限定であり今回未実行。
- 報告（未検証）: 観察・提案: packaging/release.ts:1459、同 SHA-256。signAndNotarizeRunnerDistribution は provisioning profile・identity の検証と埋め込み、複数実行物の署名・契約検証、公証提出・staple、manifest 更新と DMG 作成を一続きに記述する。特に署名対象や entitlement の変更時に、公証・配布の後続制御まで同じ長い関数で追う必要がある。最小案は profile の準備から署名契約の検証と一時 entitlement の cleanup までを、root・appBundle・署名 identity・profile path を受ける非公開の署名処理にまとめ、公開関数に既存の事前条件、公証、manifest 更新、最終検証と DMG 作成を残すこと。profile の両 bundle への適用、identity 検証、codesign の順序、cleanup、失敗時の中断、成功後だけの manifest 更新を厳密に維持する。既存 tests/unit/awop-05-10-c0-distribution-signing.test.ts:656 は profile 不在時の優先エラーを確認し、tests/integration/awop-05-10-c0-distribution-signing.test.ts:219 は未署名配布物の検証を扱う。これらだけでは署名から公証までの成功経路や各外部操作の順序を保証できないため、実装修正時は既存の macOS 専用検証・リリースゲートを確認し、不足する順序・失敗経路の検証を追加する必要がある。
- 報告（未検証）: 現状維持の判断: manifest の固定値、署名・公証状態、checksum、bundle identity の複数条件は、それぞれ同じ信頼境界の不変条件を fail-closed で確認するものであり、演算子の数だけを理由とする分割や削除は推奨しない。DMG の検証失敗と detach／cleanup 失敗の組合せも、資源の安全な回収と原因保持に必要である。
- 報告（未検証）: 確認範囲と不足証拠: 対象末尾と局所的な呼出元・テストを確認した。ファイル全体の変更差分、公開外の動的利用、正式署名・公証の実行結果は確認していないため、不要コードの断定やリリース成功の判断はできない。

## Follow-up

- なし

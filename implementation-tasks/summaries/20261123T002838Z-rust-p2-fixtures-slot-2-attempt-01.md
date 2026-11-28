# rust-p2-fixtures 実行Summary

- Task: rust-p2-fixtures
- Worker: slot-2
- Attempt: a218ec7f-a3a4-4db5-9313-de747022993d
- Outcome: completed
- Execution Repository: protocol
- Updated At: 2026-11-23T00:28:38.105Z

## 実行結果

共通境界のfixture 31件と固定版比較スクリプトを追加した。既存のoperation identity fixture 4件を含む35件は、Protocol 11c5bc6と296bd65の両方の公開関数で一致した。

## 変更Path

- conformance/v1/common.jsonl
- conformance/v1/compare-common.mts

## 検証

- git diff --check: 成功。未追跡の追加ファイルについても個別に空白エラーを確認し、指摘なし。
- node conformance/v1/compare-common.mts [local path omitted] 11c5bc6のGit archiveをビルドし、35 fixtureが一致。
- node conformance/v1/compare-common.mts [local path omitted] 296bd65のGit archiveをビルドし、35 fixtureが一致。
- node --test --experimental-strip-types tests/operation-identity.test.ts tests/internal-api-contract.test.ts tests/result-event-delivery.test.ts tests/task-worktree-identity.test.ts tests/shared-contracts.test.ts: 11c5bc6で45件成功、失敗・skipなし。
- node --test --experimental-strip-types tests/project-removal-contract.test.ts: 11c5bc6で12件成功、失敗・skipなし。

## Findings

- 報告（未検証）: Envelopeはnull payloadを受理し、欠落payloadとnullの任意IDを区別する。複数の不正値では公開codeとfieldの選択順を確認した。
- 報告（未検証）: 同一操作の再送はreplay、同じIDの異なるpayloadまたはdigestはOPERATION_PAYLOAD_MISMATCHとなる。
- 報告（未検証）: JSONの整数キー順と数値表現について、入力JSON、再シリアライズ結果、UTF-8 bytes、digestを記録した。
- 報告（未検証）: Worktree名のUTF-16長の境界、Result/Eventのsequence 0、期限到達時の拒否、重複と順序を確認した。
- 報告（未検証）: 永続化・同時実行・HTTP認可はControl Plane、Git・Process・journal等の副作用はRunnerの既存所有範囲に残る。

## Follow-up

- なし

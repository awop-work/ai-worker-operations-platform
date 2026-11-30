# test-audit-protocol-batch-010 実行Summary

- Task: test-audit-protocol-batch-010
- Worker: slot-1
- Attempt: 10f5a032-5189-4e37-a856-981ef75b91ac
- Outcome: completed
- Execution Repository: protocol
- Updated At: 2026-11-19T14:59:40.221Z

## 実行結果

静的監査: test宣言14件、登録される実行時テストケース14件。一次分類はA 13、U 1、B/C/D/E/F 0。ループは登録ではなくテスト本体内の反復であり、別ケースを生成しない。実行状態とテスト価値は重なり得るため別に扱う。テストは実行していない。

## 変更Path

- なし

## 検証

- 静的読取: 対象テスト、package.json、.github/workflows/ci.yml、関連テスト検索、requirements/05-local-runner.md: 宣言・ループ・CI入口を確認。テスト実行は禁止されているため未実施。

## Findings

- 報告（未検証）: CI: package.json:60-65 の npm test は build・型テスト後に tests/*.test.ts を node --test で実行し、対象2ファイルを含む。.github/workflows/ci.yml:3-7,16-19,38-39 はPRとmainへのpushでself-hosted runner上のnpm testを指定する。runnerの利用可能性や実際の成功は未確認。Dと判定する実行条件の証拠はない。
- 報告（未検証）: tests/shared-contracts.test.ts:24 A — payloadのtoJSON例外を固定のInvalid envelope serializationに置き換え、例外詳細の漏出を検出する。
- 報告（未検証）: tests/shared-contracts.test.ts:48 A — 正常結果、operationIdとtaskIdの最初の不正フィールド、schemaVersion欠落、取り消し済みProxyのINVALID_ENVELOPEを検出する。複数の戻り値と優先順を検証。
- 報告（未検証）: tests/shared-contracts.test.ts:63 A — createEnvelopeResultのデフォルトと既存createEnvelopeとの一致、不正operationIdの診断と例外、undefined payload拒否を検出する。
- 報告（未検証）: tests/shared-contracts.test.ts:74 A — getter例外を従来APIが伝播する互換性とresult APIが隠す境界、通常の不正値でisEnvelopeがfalseになることを検出する。
- 報告（未検証）: tests/shared-contracts.test.ts:87 A — 公開EnvelopeのschemaVersion既定値1、operationId、projectId、executionId、restoreGenerationを直接確認する。:97のround-tripは元値との等価性であり既定値1を固定しない。
- 報告（未検証）: tests/shared-contracts.test.ts:97 A — serialize後にparse、deserialize、JSON.parse+validateの3経路で同一Envelopeとなる互換性を検出する。境界名はテスト内のシミュレーションであり実Browser/Runnerの統合検証ではない。
- 報告（未検証）: tests/shared-contracts.test.ts:110 A — 必須フィールド欠落時のfield固有例外を検証。テスト本体内5反復: schemaVersion、operationId、payloadDigest、restoreGeneration、payload。各反復は別登録テストではない。
- 報告（未検証）: tests/shared-contracts.test.ts:134 A — 型不整合について例外とresult APIのfield診断を同時に検証。5反復: schemaVersion='1'、operationId=42、payloadDigest=null、restoreGeneration=1.5、payload=undefined。
- 報告（未検証）: tests/shared-contracts.test.ts:158 A — digest形式の拒否。4反復: 非hex 'sha256:payload-1'、大文字hex、63桁hex、sha512接頭辞。異なる入力条件を検証し別テスト登録ではない。
- 報告（未検証）: tests/shared-contracts.test.ts:176 A — 欠落フィールドを含むJSONで値を含まないエラー、および不正JSONの固定エラーを検証する。
- 報告（未検証）: tests/task-checkpoint-receipt.test.ts:33 A — Runner APIの公開entrypointから正常receiptを解析し、値の保持とreceipt・identity・stopの凍結を確認する。復旧時のCheckpointの重要性は requirements/05-local-runner.md:108-119 にあるが、この単体テストは復旧フロー自体を検証しない。
- 報告（未検証）: tests/task-checkpoint-receipt.test.ts:41 U — completedOperationの値と凍結を検証。nullの許容は:33のfixtureでも確認するが、非null参照の凍結が必須の公開契約か、安定した同等代替があるかの証拠は未確認。名前に反してこのケース自身はnullを入力しない。
- 報告（未検証）: tests/task-checkpoint-receipt.test.ts:53 A — 14個の不正入力を1つの登録テスト内で拒否: 未知のroot field、version 2、restoreGeneration '00'、安全整数超過、projectId 'UNKNOWN'、制御文字を含むprojectId、placeholder checkpointId、不正digest、不正commit SHA、ミリ秒なし日時、存在しない日付、不正branch、stop内追加payloadDigest、completedOperation内追加sequence。各assert.throwsは拒否だけを確認し、エラー種類・理由や後続ケースの個別実行は保証しない。
- 報告（未検証）: tests/task-checkpoint-receipt.test.ts:73 A — getterを読まず拒否すること、非plain prototype、ownKeysがthrowするProxy、513文字checkpointIdの拒否を確認。前3例と長さ境界は同じ登録テスト内の複数assertion。
- 報告（未検証）: 分類上の留保: Aは確認した公開境界の固有検出に基づく判断で、リポジトリ外consumerの全テストを調べた証明ではない。B/Eには入力境界・観測結果・故障が一致する具体的代替が必要であり、部分的な重複だけでは採用していない。C/Fを支持する私的実装依存・互換性を含む廃止証拠も確認していない。
- 報告（未検証）: baseline 81074ac10f0502472cc7f7ffb7597814b71e4a0d は依頼で提示された基準。読んだ資料にそれ以降の変更を示す証拠はなかったが、現在のHEADや作業ツリーの独立検証は行っていない。

## Follow-up

- tests/task-checkpoint-receipt.test.ts:41 の非null completedOperationの凍結が公開契約か、正式Ticketまたは契約文書で確認する。

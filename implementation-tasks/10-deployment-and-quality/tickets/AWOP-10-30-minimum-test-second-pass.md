# AWOP-10-30: 最小Test集合の追加縮減

- 状態：DONE
- 優先度：P1
- 見積もり：5人日
- 対応要件：既存要件・公開Contract・正式Ticketの機能保証を維持するTest整理（新規要件なし）
- 対応AC：既存Ticketの受入条件に対する最小Test保証
- 依存：AWOP-10-29

## 目的

利用者指示に基づき、AWOP-10-29で最小集合化した4 Runtime Repositoryを再監査する。現行機能を保証する最低限のTestだけを残し、同じ保証の重複、Fixture／harness自体だけを検証するCase、製品挙動に影響しない実装詳細のCaseを、代替根拠とともに追加削除する。Testは追加しない。

## 最小集合の判定規則

- Product要件、正式TicketのAC、受入シナリオ、公開Contractに直接対応する固有保証は最低1つ残す
- Security、認証・認可、Project／Repository越境、古いVersion／Generation、否定系、Concurrency／Idempotency、Recovery／Cleanup、Migration／Table定義、外部接続制御の唯一の保証は削除しない
- 入口・前提・入力境界・観測結果が同一で、保持Testが完全に代替するCaseは削除する
- Ticket番号やTest名が付いていることだけを理由に残さず、逆にTest件数・File数・行数だけを理由に削除しない
- 判断不能なCaseは残し、削除候補と区別してEvidenceへ記録する
- Assertion弱体化、Skip追加、Mock置換、Test追加、Product Source変更は禁止する

## 対象

- [x] Control Plane、Runner、Protocolの現行Testを要件／AC／公開Contract／Security境界へ再分類する
- [x] 削除候補ごとに、保持Testまたは製品要件外・実装詳細であるRepository相対Pathの根拠を記録する
- [x] 削除後のscript／tsconfigの直接参照だけを更新する
- [x] WebはAWOP-10-29-C3で2件の固有公開境界Testのみと確認済みのため、追加削除しない根拠を記録する

## 対象外

- `requirements/`、ADR／Decision、正式Ticket規約、Coordinator／Worker規約の変更
- Product Source、公開API、Schema、Migration、Runtimeの挙動変更
- Webの固有公開境界Testの削除
- Assertion弱体化、Skip条件の緩和、Fixtureの偽装、実Credential／外部接続の使用
- 生成物の手動削除、MainへのMerge、Force Push

## 受け入れ条件

- [x] C0〜C2の全現行Testに対する保持・削除・判断不能の分類Evidenceがある
- [x] 削除は最小集合の判定規則を満たし、Ticket／AC／公開Contract／Security／否定系／競合／復旧／DB・Migrationの固有保証を欠落させていない
- [x] 新規Test、Product Source変更、Assertion弱体化、Skip追加がない
- [x] 削除後のTest discovery、TypeScript設定、script、Fixture cleanupが壊れていない
- [x] 各子Ticketの局所Validationと未確認事項をCoordinatorが確認している
- [x] Webの2件の固有公開境界Testが保持され、削除候補なしの根拠がある

## 検証

- [x] 各RepositoryのTest登録数・Path・要件／AC対応を削除前後で比較する
- [x] 削除Test・Path・scriptの稼働中参照を検索する
- [x] 各Repositoryの既存typecheck／build／Test入口を実行する
- [x] 変更Pathに直接関係する否定系、Security、Concurrency、Recovery、Migration／DB条件を確認する
- [x] 変更PathのLintと`git diff --check`を確認する

## 子チケット

| 子 | Repository | 内容 | 人日 | 状態 |
| --- | --- | --- | ---: | --- |
| [AWOP-10-30-C0](./AWOP-10-30-C0-control-plane-minimum-tests-followup.md) | control-plane | Control Planeの残存Test再監査・追加縮減 | 2 | DONE |
| [AWOP-10-30-C1](./AWOP-10-30-C1-runner-minimum-tests-followup.md) | runner | Runnerの残存Test再監査・追加縮減 | 2 | DONE |
| [AWOP-10-30-C2](./AWOP-10-30-C2-protocol-minimum-tests-followup.md) | protocol | Protocolの残存Test再監査・追加縮減 | 1 | DONE |

## Coordinator実行記録

- Group：AWOP-10-30
- Integration target：`main`
- Group Branch：`coordination/awop-implementation-maintainability-20260914`
- 所有者：Coordinator
- 子Task：C0〜C2をRepository境界で非重複Dispatchする。WebはC3の既存Evidenceを再利用する

## Coordinator受入Evidence

- C0は`tests/integration/awop-08-01-map-integrity.test.ts`のTest専用database error normalization Caseを1件削除し、Product Source、Schema、Migration、公開Contract、実DB処理を変更していない。対象Map Test、typecheck、build、lint、参照監査、`git diff --check`のEvidenceを確認した。集約TestのAWOP-04-05 Worker Result fixture失敗8件は今回の差分外であり、専用DB確認はTest専用Case削除の直接検証ではないため受入条件に含めていない。
- C1はRunnerの重複・実装詳細・harness専用Caseを3件削除し、Unit 281件／Integration 30件、typecheck、build、参照監査、`git diff --check`を確認した。C2はProtocolのharness専用Caseを1件削除し、27件、typecheck、build、pack、参照監査、`git diff --check`を確認した。各差分は`tests/`に限定され、新規Test、Assertion弱体化、Skip追加、Product Source／公開Contract変更はない。
- WebはAWOP-10-29-C3で確認済みの固有公開境界Test 2件を保持し、今回の削除対象外とした。C0〜C2の子Ticketはすべて受入済みで、Waveの構造はTest差分に局所化され、不要なLayer／Feature／依存追加はない。

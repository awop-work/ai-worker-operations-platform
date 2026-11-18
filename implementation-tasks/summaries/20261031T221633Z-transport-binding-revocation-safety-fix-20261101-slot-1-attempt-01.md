# transport-binding-revocation-safety-fix-20261101 実行Summary

- Task: transport-binding-revocation-safety-fix-20261101
- Worker: slot-1
- Attempt: 444500d0-017e-4560-9af6-315457e2b195
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-10-31T22:16:33.873Z

## 実行結果

Event、標準暗号化Artifact、直接・キュー経由のGit reportについて、永続化トランザクション内にRepository Runner BindingのFOR SHAREロックと状態確認を追加した。Artifactの一致・競合判定もロック下に移した。必須の並行処理テストは追加できていないため、修正の受け入れ条件は未達。

## 変更Path

- src/control-server/runner-transport/task-transport.ts

## 検証

- git diff --check -- src/control-server/runner-transport/task-transport.ts: 成功。
- PostgreSQL integration tests、typecheck、lint: 未実行。タスク契約によりDB実行は禁止され、グループ検証・全体型検査・lintはコーディネーター担当。

## Findings

- 報告（未検証）: 必要な、認可後の失効と書き込み先行ロックの順序を検証する決定的なPostgreSQL integration testは未追加。replay、Artifact補償・復旧の回帰検証も未完了。
- 報告（未検証）: 既存のカスタムartifactIngress callback契約では、その内部書き込みをBindingロックと同じトランザクションに含めることは保証できない。
- 報告（未検証）: 対象ファイルには作業前から差分が存在した。既存差分を保持し、新しいファイルや依存関係は追加していない。

## Follow-up

- Event、Artifact、直接Git、キューGitの失効競合と、書き込みが先にロックした場合の順序を、barrierまたはDBロック観測によるintegration testで追加する。
- Artifactのreplay、競合、暗号化bodyの補償・復旧を検証し、コーディネーターが指定されたグループテスト、typecheck、lint、レビューを実施する。

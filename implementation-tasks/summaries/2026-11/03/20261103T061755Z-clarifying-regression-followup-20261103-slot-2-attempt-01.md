# clarifying-regression-followup-20261103 実行Summary

- Task: clarifying-regression-followup-20261103
- Worker: slot-2
- Attempt: 35bce56a-ea46-4991-a590-961b7daae7f9
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-03T06:17:55.554Z

## 実行結果

候補の読み取りレビューでは、指定された4種類の回帰に対応する分岐を確認した。一方、追加テストだけでは実際のトランザクションのロールバックやcommit結果不明時の挙動を実証できず、完了済みレビュー本文も提供されていないため、照合は部分的である。

## 変更Path

- なし

## 検証

- 対象ファイルの候補・現worktree・baselineの差分と、関連する要件・Ticketを読み取り比較: 実施。テスト実行と外部接続は契約に従い行っていない。

## Findings

- 報告（未検証）: 観察: 候補の src/control-server/persistence/clarifying-question-repository.ts:779 はRequest不存在、所有者不一致、状態・version不一致を書き込み前に拒否する。typed batchは同:805で既存項目を比較し、不一致・部分存在を拒否し、全件一致時は最初の既存recordを返す。legacyは既存検索を行わず、重複insertの例外をトランザクション外へ伝える。
- 報告（未検証）: 観察: 同ファイル:949ではclockを含む準備処理の失敗を書き込み前のINVALIDとして返し、:955以降のトランザクション例外は曖昧な失敗として送出する。src/control-server/request/supervisor/requester-runner-supervisor-result-ingress.ts:177では受入前に再認可し、:294では書き込み前の拒否を記録せず、:301では例外をoperation単位で記録して再送時の再保存を防ぐ。
- 報告（未検証）: 検証上の不足: tests/unit/awop-03-03-D0-clarifying-schema-state-guard.test.ts:753は保存後のRequest versionを手動で戻してtyped replayとlegacy duplicateを作り出す。これは限定した既存行の分岐検査として有用だが、通常の保存後のversionを維持した実際の再送経路や、返却された既存record全体の同一性を実証しない。
- 報告（未検証）: 検証上の不足: 同テスト:797はメモリ上でロールバックを自作し、commit failureもcallback終了後の例外として模擬している。実DBのatomic rollback、commit済みだが応答が失われた場合、および複数項目の途中insert失敗を実証しない。追加のSupervisorテストは例外のキャッシュと修正Resultの受入を別々のmockで確認しており、実repositoryと組み合わせた再試行を確認していない。
- 報告（未検証）: 提案: 専用PostgreSQLで途中insert失敗時のRequest versionと全Questionのロールバックを確認し、実repositoryを使ったSupervisor経由のpre-write再試行と曖昧な失敗後の再送抑止を検証する。commit結果不明のケースは、commit済み・未commitの両方を明示したfault injectionで検証する。
- 報告（未検証）: 未解決: 完了済みレビュー 9a74605c-230d-45a6-aa3c-5006bf523da2 の本文は契約内に含まれていないため、その4指摘の原文との一対一の対応は確認できない。

## Follow-up

- 4指摘との厳密な照合が必要な場合は、完了済みレビューの本文を提供する。
- 実DBおよびSupervisor統合検証を、実行を許可された別の作業で行う。

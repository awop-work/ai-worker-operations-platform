# clarifying-native-outcomes-review-20261103 実行Summary

- Task: clarifying-native-outcomes-review-20261103
- Worker: slot-1
- Attempt: 9a74605c-230d-45a6-aa3c-5006bf523da2
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-03T06:09:35.941Z

## 実行結果

指定された4ファイルをハッシュが一致する事前スナップショットと照合した。Supervisorの分類、legacy結果の既存Question処理、準備失敗後の再試行に回帰がある。変更やテスト実行は行っていない。

## 変更Path

- なし

## 検証

- shasum -a 256 on the four pre-task snapshot files: 4件すべて指定されたSHA-256と一致した。
- Read-only comparison of the four files, scoped ingress and integration tests, and cited requirements: 実施済み。契約上、テスト、PostgreSQL、IPC、外部接続は実行していない。

## Findings

- 報告（未検証）: [P1] 準備中の時計エラーが曖昧な書き込みとしてキャッシュされる。src/control-server/persistence/clarifying-question-repository.ts:946 の configuredNow() はトランザクション開始前かつ準備の catch の外にある。ここが throw すると Supervisor ingress の src/control-server/request/supervisor/requester-runner-supervisor-result-ingress.ts:301 で persistenceFailures に記録され、同一 operation の訂正・再試行が拒否される。DB書き込み前と証明できるため、準備失敗として返す必要がある。現在の再試行テストはモックportの明示的な rejection を使い、この実経路を検証していない。
- 報告（未検証）: [P2] Requestが存在しない場合のSupervisor分類が STALE から INVALID に変わった。src/control-server/persistence/clarifying-question-repository.ts:778 は INVALID を返すが、事前スナップショットでは REQUEST_NOT_FOUND を発生させ、Supervisor が STALE に変換していた。読み取り直後の拒否なので曖昧な書き込みではない。missing Request の回帰テストが必要。
- 報告（未検証）: [P2] typed batch の既存Questionが候補と不一致、または一部だけ存在する場合、src/control-server/persistence/clarifying-question-repository.ts:816 と :832 は INVALID を返す。事前スナップショットではいずれも STATE_CONFLICT として Supervisor の STALE に変換されていた。実際の既存行を用いた不一致・部分batchの分類テストが必要。
- 報告（未検証）: [P2] legacy結果が既存Questionと一致すると成功扱いになる。src/control-server/persistence/clarifying-question-repository.ts:831 で全件既存を返す処理が、従来 api.create を通っていた legacy にも適用された。事前実装では同じIDの挿入が失敗し、トランザクションをロールバックして Supervisor は INVALID を返していた。現在はRequest versionを進めず既存行を返し、Supervisorが新しい結果を ACCEPTED と記録する。legacyとtypedそれぞれの既存ID、内容不一致、返却IDを検証する必要がある。
- 報告（未検証）: 観測事項: CASの count 0 は書き込みなしの STALE として返り、CAS例外、insert、変換、commit例外は曖昧な失敗として伝播する。Request Intakeは外側の予約トランザクションに束縛したrepositoryを使用し、失敗は呼び出し元へ伝播する。Supervisorは再承認とrestore generation検証をreplay判定より前に行う。
- 報告（未検証）: 検証上の制約: 新しいunit testはメモリ上のロールバックを模擬し、実PostgreSQLのcommit不確定性やIPCを検証していない。指定integrationにはQuestionとDraftの競合テストがあるが、この調査では実行していない。事前スナップショット以外のファイルは比較対象に含まれていないため、他の変更の正当性は判定していない。

## Follow-up

- 時計エラーなど確実に書き込み前と分かる準備失敗を明示的に返し、同一operationで訂正して再試行できる実repository経由のテストを追加する。
- missing Request、typed既存行の不一致・部分batch、legacy既存IDについて事前挙動とSupervisor分類を復元し、局所回帰テストで確認する。
- 変更後の専用PostgreSQL競合・ロールバック検証と、適用されるIPC経路の検証を実施する。

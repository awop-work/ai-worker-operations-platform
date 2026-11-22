# test-case-audit-db-guard 実行Summary

- Task: test-case-audit-db-guard
- Worker: slot-1
- Attempt: 6dfe1039-7bed-426c-8f5e-4477ca574f03
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-18T15:32:37.777Z

## 実行結果

現行mainと対象範囲に差分のない作業ツリーを静的に調査し、設定値のassertのみを行う候補39ケースを列挙した。うち10件は既存の独立した事前ガードによって削除可能、27件は失敗を維持するGateへの統合後に削除可能、2件は判定関数の具体的な入力を検証するため残すと判断した。ただし、指定のcase-inventory.jsonを許可された読取範囲内で確認できず、候補の網羅性を確定できないためpartialとする。DB接続、テスト実行、ファイル変更は行っていない。

## 変更Path

- なし

## 検証

- git diff --stat main -- tests/integration .github/actions/setup-database-integration .github/actions/run-database-gate scripts/quality: 差分なし。ローカルmainはe093d39b45979b5e05303a6bb7f6600b8e4b0c6f。
- tests/integration内のテスト名、設定assert、before hook、共有fixtureを静的検索: 以下の39候補を確認。case-inventory.jsonは指定された読取範囲内で見つからなかった。実行検証はしていない。

## Findings

- 報告（未検証）: 共通の判定条件: 環境設定だけをassertするケースは、RUN_DATABASE_INTEGRATION=1かつTEST_DATABASE_URLが未設定、不正形式、対象外のホストまたはDB名などで各ファイルの判定を満たさないと失敗する。無効な設定時に接続準備をreturnまたはskipするガードが残る限り、ケース削除自体は不正DBへの接続を開始させない。一方、独立した失敗がなければ、DBテストがskipされても他のテストが成功し、実DB検証が行われなかったことを見落とし得る。
- 報告（未検証）: 削除可・独立ガードあり: tests/integration/awop-02-05-invite-lifecycle/runtime-and-token-read.test.ts:19「dedicated integration requires the loopback awop_test database」。同ファイル自身には設定不正のthrowはないが、読み込むfixtures.ts:927のbeforeが同じ条件でthrowする。代替Gateはその共有before。
- 報告（未検証）: 削除可・独立ガードあり: tests/integration/awop-02-06-confirmation-code.test.ts:385「dedicated integration requires the loopback awop_test database」→同ファイルbefore:312、tests/integration/awop-02-09-repository-ownership/repository-ownership.test.ts:570「integration configuration is explicit and local」→before:509、tests/integration/awop-03-05-d0-contract-version-store.test.ts:310「D0 integration requires the dedicated loopback awop_test database」→before:211、tests/integration/awop-03-05-d1-requester-approval.test.ts:490「D1 integration requires the dedicated loopback awop_test database」→before:391、tests/integration/awop-03-07-approved-public-projection.test.ts:190「AWOP-03-07 integration requires an explicitly opted-in dedicated database」→before:175。各beforeは有効化かつ設定不正で接続前にthrowし、削除後も失敗を維持する。
- 報告（未検証）: 削除可・独立ガードあり: tests/integration/awop-03-01-request-api/database-integration.test.ts:25「dedicated Request API integration requires the loopback awop_test database」、tests/integration/awop-09-04-c0-i1-request-contract-read.test.ts:99「AWOP-09-04-C0-I1 integration requires the explicitly opted-in dedicated awop_test database」、tests/integration/awop-09-19-c13-requester-private-request-list.test.ts:70「AWOP-09-19-C13-I1 integration requires the explicitly opted-in dedicated awop_test database」。各ファイルに設定不正の独立throwはないが、いずれもawop-03-01-request-api/fixtures.ts:609を読み込み、そのbeforeが有効化かつ設定不正でthrowする。代替Gateは共有before。
- 報告（未検証）: 削除可・独立ガードあり: tests/integration/awop-09-14-C1/task-comment-api.test.ts:68「requires explicit loopback awop_test opt-in for Task Comment API database evidence」。同ファイルbefore:55は有効化時にURLの存在とdatabaseIntegrationAvailableをassertして接続前に失敗する。独立したthrow文ではなく独立したassertが代替Gate。
- 報告（未検証）: 統合後削除可・独立した設定不正throwなし: tests/integration/awop-04-03-d0-supervisor-proposal-schema.test.ts:74、awop-04-03-d1-supervisor-routing-validation.test.ts:74、awop-04-03-d2-worker-task-proposal-integration.test.ts:81。3件のケース名は「database integration requires the dedicated test database configuration」。各database.connectは不正設定でreturnするため接続は防ぐが、ケース削除後は誤Skipを防ぐ失敗が失われる。代替Gateとして同一テストプロセスのbefore等に有効化時の不正設定throwを統合する。
- 報告（未検証）: 統合後削除可・独立した設定不正throwなし: tests/integration/awop-04-03-r4-durable-proposal-reservation.test.ts:330「dedicated database configuration is required when the R4 gate is enabled」、awop-04-03-r5-production-worker-task-proposal-ingress.test.ts:491「dedicated database configuration is required for the production ingress」、awop-04-03-r6-task-handoff-integrity.test.ts:301「dedicated database configuration is required when the R6 gate is enabled」、awop-04-03-r7-reserved-reconciliation.test.ts:425「dedicated database configuration is required when R7 integration is enabled」、awop-04-03-r9-task-plan-proposal-graph.test.ts:74「requires the dedicated awop_test database when database integration is enabled」。R4–R7のbeforeは不正設定でreturnし、R9のDBケースはskipする。代替は同じ実行入口で設定不正を失敗させるGate。
- 報告（未検証）: 統合後削除可・独立した設定不正throwなし: tests/integration/awop-04-04-d1/explore-accept-next-action.test.ts:577「D1 database integration requires the dedicated loopback awop_test database」。before:562は不正設定でreturnする。代替は有効化時の不正設定を接続前にthrowするbefore。
- 報告（未検証）: 統合後削除可・独立した設定不正throwなし: tests/integration/awop-09-03-c0-i2-task-group-display-read.test.ts:260、awop-09-03-c0-i4-task-group-display-producer.test.ts:391、awop-09-03-c0-i5-task-group-production-creation.test.ts:424、awop-09-14-C0/task-comment-repository.test.ts:231、awop-09-21-c14/conversation-delivery.test.ts:520、awop-09-21-c16/plan-route.test.ts:442、awop-09-21-c2/request-plan-control.test.ts:284。ケース名はいずれも「requires explicit loopback awop_test opt-in for database evidence」。beforeはavailabilityがfalseならreturnする。代替は同一入口で有効化時の不正URLを失敗させるGate。
- 報告（未検証）: 統合後削除可・独立した設定不正throwなし: tests/integration/awop-07-07-c2-gate-auth-race.test.ts:282、awop-09-04-c1-i1-human-gate-browser-api.test.ts:432、awop-09-04-c1-i4-human-gate-browser-actor-context.test.ts:335。ケース名はいずれも「requires the local dedicated awop_test database when integration is enabled」。beforeはdatabaseEnabledがfalseならreturnする。代替は同一入口で不正設定を失敗させるGate。
- 報告（未検証）: 統合後削除可・独立した設定不正throwなし: tests/integration/awop-09-06-policy-version-revocation-audit.test.ts:155「dedicated C1 integration requires the loopback awop_test database」、awop-09-06-project-scoped-owner-audit.test.ts:340「dedicated integration uses the loopback awop_test database」、awop-09-06-provider-permission-records.test.ts:102「dedicated provider permission integration requires the loopback awop_test database」、awop-09-10-audit-event-store.test.ts:128およびawop-10-03-c0-backup-generation.test.ts:219「dedicated integration requires the loopback awop_test database」。各beforeはavailabilityがfalseならreturnする。代替は同一入口で不正設定を失敗させるGate。
- 報告（未検証）: 統合後削除可・独立した設定不正throwなし: tests/integration/awop-09-08-artifact-share-transaction.test.ts:426およびawop-09-08-artifact-storage.test.ts:408「dedicated integration requires the loopback awop_test database」。各beforeはavailabilityがfalseならスキーマ作成前にreturnする。代替は同一入口で不正設定を失敗させるGate。
- 報告（未検証）: 統合後削除可・独立した設定不正throwなし: tests/integration/awop-09-14-I2/task-comment-browser-integration.test.ts:63「requires explicit loopback awop_test opt-in for browser integration evidence」。DB利用ケースは不正設定時にskipし、対象assert削除後はそのskipを失敗と区別できない。代替は同一ファイルのbefore等で有効化時に不正設定を失敗させるGate。
- 報告（未検証）: 残す: tests/integration/awop-08-01-map-integrity.test.ts:24「only a dedicated local test database is accepted」。未設定、不正URL、異なるprotocol、remote host、異なるDB名を拒否し、loopback awop_testを受理する具体的な入力を検証する。共有database.ts:142には実行環境が不正な場合の独立throwがあるが、各判定分岐の検証を代替しない。代替Gateは同じ判定関数に対する同等の入力テスト。
- 報告（未検証）: 残す: tests/integration/awop-02-02-project-list.test.ts:289「only a dedicated local test database without connection overrides is accepted」。上記の基本入力に加えhost・optionsの接続先上書きを拒否する。共有DB fixtureの接続前ガードは現在の環境設定しか観測せず、これらの入力検証を代替しない。代替Gateは同じ判定関数への同等の入力テスト。
- 報告（未検証）: CIの候補Gate: .github/actions/setup-database-integration/action.ymlはCI用のloopback awop_test URLを作り、protocol・host・port・DB名等を検査する。.github/actions/run-database-gate/action.ymlはRUN_DATABASE_INTEGRATION=1を設定しTAPを検査する。ただし、その設定Actionが各ケースのすべての実行入口で必ず先行すること、TAP検査が対象ケースごとの誤Skipを拒否することは許可範囲の証拠だけでは確認できない。したがって、これだけをローカル直接実行も含む代替Gateとはみなさない。
- 報告（未検証）: 過去の監査docs/audits/2026-11-18/test-retention-decisions.md:68はファイル全体の保持判断とDBガードなど個別ケースの見直しを区別している。今回の判定は対象ケース単位であり、製品動作を検証する同じファイルの他ケースの削除を意味しない。

## Follow-up

- case-inventory.jsonの所在と読取許可、または対象タイトルの一覧を提示してほしい。現在の39件と照合し、漏れの有無を確定するために必要。
- CI登録・TAP skip検査を代替Gateとして最終判定する場合は、各Gateの呼び出し元と.github/scripts/assert-node-test-tap.awkの読取範囲を追加してほしい。現在の統合後削除可27件には、直接実行時も含む失敗Gateの実装・検証が必要。

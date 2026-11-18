# task-transport-native-error-review-20261103 実行Summary

- Task: task-transport-native-error-review-20261103
- Worker: slot-1
- Attempt: 51e095e9-88a5-4a70-af30-01cacf707c00
- Outcome: completed
- Execution Repository: protocol
- Updated At: 2026-11-03T04:06:32.253Z

## 実行結果

Task Transport の発行済み例外レジストリは、入力検証の明示的な結果に置き換えられる。移行時は CLI availability の現行 503、認証後の既存エラー応答、および検証・認証・認可の順序を維持する必要がある。

## 変更Path

- なし

## 検証

- 指定された Protocol、Control Plane、Runner、要件および対象 Ticket の読み取り: 実施。テスト、実装、外部接続、DB、Hosted CI は実行・参照していない。

## Findings

- 報告（未検証）: 【観測】Protocol の runner-api/task-transport.ts:184 は WeakSet に登録された例外だけを isTaskTransportContractError で識別する。実際の HTTP consumer は Control Plane の src/app/api/runner/v1/commands/claim/route.ts:47 と src/app/api/runner/v1/messages/route.ts:48 で、JSON 読取 → Protocol 検証 → dependency 取得 → Bearer 検査・認証 → claim／acceptMessage の順に処理する。不正 body は認証前に 400、正常 body で不正 Bearer は 401。tests/unit/awop-05-11-c1-task-transport.test.ts:711 に認証未実行の確認がある。
- 報告（未検証）: 【観測】両 Route は認証失敗 code を先に 401 とし、発行済み Protocol 例外を 400 とする。その後、既存 code により INPUT_INVALID 400、SESSION_STALE 409、messages の INGRESS_REJECTED 409、UNAVAILABLE または未知例外 503 にする。正常時は claim 200、messages 204。route.ts の stableErrorCode は任意 object の code を読む既存動作であり、同テスト:790、:821、:865 以降は別 module 由来の既知 code と認証済み応答を実際に確認している。今回の移行でこの挙動を変更する根拠はない。
- 報告（未検証）: 【観測】runner-api/task-transport.ts:632 の CLI payload 検証は parseRunnerCliAvailabilityReport の通常 Error をそのまま外へ出す。そのため JSON として妥当だが CLI report 内容が不正な messages は現行 Route で 503 になり、一般的な発行済み transport 例外の 400 とは異なる。tests/task-transport.test.ts:320–377 は拒否を確認するが HTTP 状態までは確認していない。CLI availability validator は version・kind・2 client・status／reason の組合せを検証する（runner-api/cli-availability-contract.ts:127–205）。
- 報告（未検証）: 【観測】strictRecord は prototype、own keys、descriptor を検査して通常の accessor と余分な key を拒否するが、検査後に元 object の property を読む。payload は再帰的に descriptor を検査し、禁止 field、循環、非有限数等を拒否する。envelope は common/contracts.ts:405 の validateEnvelope で必須値と各 ID を検証し、Task Transport が kind、scope、payload を追加検証する。descriptor 操作や Proxy の例外の扱いには位置による差があるため、一般的な Proxy snapshot 強化を今回の必須変更とはしない。JSON.parse 由来の通常データと、直接 API に渡す任意 object の挙動は区別する。
- 報告（未検証）: 【提案】Protocol 内の検証を、明示的な成功値／不正結果を返す共通の実装へ移し、Route 用に claim request と ingress message の結果 API を公開する。結果は少なくとも正常、不正 transport、現行互換の CLI 検証失敗を区別する。Route は parser の結果だけを分岐して既存の 400／503 を返し、dependency・認証・業務処理の例外を不正入力と判定しない。任意の例外 message、name、code、模造 Error や発行済み object の再投入で不正入力を識別しない。
- 報告（未検証）: 【提案】既存 parse／serialize の公開形を保つ場合は、同じ結果実装から直接 native Error を throw する薄い wrapper を残し、WeakSet、発行 factory、guard を除去する。serialize は現行どおり parse 後に JSON.stringify し、wire field と値を変えない。共通 envelope と CLI validator の予期された不正を識別するには、その検証を explicit result に移すか、同じ入力条件を共有する非 throw の検証境界を設ける必要がある。下位の任意例外を一括 catch して invalid とする設計では dependency 例外との区別を保証できない。
- 報告（未検証）: 【観測】Control Plane の src/control-server/runner-transport/task-transport.ts:555、:563、:1052 は個別に parse を呼び、request／ingress の例外を invalid、生成した claim response の例外を unavailable に変換する。既存 wrapper を保持すればこれらの呼出形は維持できる。Runner の src/transport/task-transport-http.ts:434、:453、:495、:1280–1305 は serializer と claim parser を利用し、主に catch で独自 invalid response に変換しており、guard は使っていない。送信・応答の扱いを変えない consumer 検証が必要。
- 報告（未検証）: 【観測】runner-api/index.ts:17、:22 は CLI availability と Task Transport を公開する。tests/error-api.types.ts:34 は削除対象 guard の型を参照し、tests/boundary-entrypoints.test.ts は公開境界を検証する。現在の Task Transport wire version、shared envelope schema version、CLI availability protocol version はいずれも 1（runner-api/runner-transport-contract.ts:56、common/contracts.ts:10、runner-api/cli-availability-contract.ts:7）。wire 形状が不変なら wire version の変更は不要だが、公開 error API の破壊的変更は利用側移行と package release／固定依存の調整が必要。package version と consumer pin は指定 read scope 外のため未確認。
- 報告（未検証）: 【提案】実装対象は Protocol の runner-api/task-transport.ts、必要な最小限の common/contracts.ts と runner-api/cli-availability-contract.ts、および runner-api/index.ts の公開面。Control Plane は両 Route を結果 API に移し、既存 transport 内部の変換と認可は保持する。重点テストは Protocol の tests/task-transport.test.ts、tests/error-api.types.ts、tests/boundary-entrypoints.test.ts と Control Plane の tests/unit/awop-05-11-c1-task-transport.test.ts、tests/unit/awop-09-22-c1/control-command-claim.test.ts、Runner の既存 transport consumer テスト。正常 round trip、各種 invalid、CLI の現行 503、accessor 拒否、模造例外と未知 dependency 例外、既知 code、認証未実行と認証後の principal／認可を確認する。
- 報告（未検証）: 【根拠】requirements/05-local-runner.md:46–50、:137–141 は Credential の管理と message ごとの最新権限確認を要求する。implementation-tasks/05-local-runner/tickets/AWOP-05-11-C0-task-transport-protocol.md は固定 wire、追加 field・不正 identity の拒否を、AWOP-05-11-C1-control-plane-task-transport.md は認証、現在の scope／権限確認、安全な応答を求める。明示結果への移行でもこれらを弱めない。

## Follow-up

- 実装時に CLI availability の不正内容に対する現行 503 を Route テストで固定する。400 への変更を望む場合は、別途 API 挙動の変更として判断する。
- 公開 package version、Control Plane／Runner の固定依存および実際の consumer 型検査・テスト結果は、実装と統合の段階で確認する。

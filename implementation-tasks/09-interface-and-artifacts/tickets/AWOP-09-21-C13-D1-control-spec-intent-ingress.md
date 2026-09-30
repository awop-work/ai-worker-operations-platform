# AWOP-09-21-C13-D1: 仕様意図判定の受信と根拠保存を接続する

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/07-conflict-and-gates.md` §10.1、§10.6
- 対応AC：AWOP-09-21-C13の構造化根拠配送とAWOP-09-21-C5の入力
- 親：AWOP-09-21-C13
- 依存：AWOP-09-21-C13-D0、AWOP-09-21-C14
- 所有Repository：`awop-control-plane`

## 目的

認証済みRunner会話結果の仕様意図判定を受け、Project・Request・Contract／Map Versionと照合して、後続C5が参照できる根拠として保存する。

## Write Scope

- `src/control-server/request/`
- `src/control-server/runner-transport/`
- `src/control-server/persistence/`
- `prisma/schema.prisma`
- `prisma/migrations/`
- `tests/integration/awop-09-21-c13-d1/`
- `tests/unit/awop-09-21-c13-d1/`
- `tests/unit/awop-09-21-c13-d1-specification-intent-review-ingress.test.ts`

## 対象

- [x] D0の型付きResultをC14の認証済み配送から受け、判定・根拠・提案を保存する
- [x] 現在のContract／Map Versionと照合し、古い結果やProject越境を安全停止する
- [x] 同一Operationの再送・重複を一度の保存へ収束し、C5に参照可能な読取Portを提供する

## 対象外

- Human Gateの生成・担当者決定、Web表示、外部Providerへの送信

## 受け入れ条件

- [x] 仕様変更と独立競合の根拠がProject・Request・Versionに紐づいて永続し、C5が取得できる
- [x] 意図不明は質問待ちとして扱い、競合Human Gateを誤生成しない
- [x] 越境、古いVersion、異なる重複Result、不正なActorを拒否し、部分保存を残さない

## 検証

- [x] 受信・保存・再送・拒否の局所Integration
- [x] 専用`awop_test`で永続化とRollback、Typecheck、Lint、`git diff --check`

## Coordinator Review（readiness）

D0契約の確定後にREADYを判定する。C14はDONE。C16が同じControl PlaneのRequest経路を変更中のため、差分・Scope競合を照合してからDispatchする。GitHub公開・Protocol依存pin更新は親AWOP-09-21の引渡し時に扱う。

## Coordinator Review（dispatch）

D0、C14、C16はDONE。D0のProtocol契約はローカルGroup Branchで型・Parser・83件のTestを確認済み。C16のControl Plane共有ScopeはDB Gate 3/3を経て解放された。D1 WorkerはC16を含む既存未Commit差分を保持し、D1固有の変更PathとDB Evidenceを分離して報告する。外部GitHub公開と依存pin更新は行わず、ローカルProtocol成果を入力に局所実装する。Clean installと公開Revision固定は親の最終引渡しGateで確認する。

## Coordinator Review（attempt 1）

部分成果を回収。Migration、保存Repository、C14受信接続、C5読取Port、局所Unit 2件は追加された。Coordinatorが専用loopback `awop_test`でMigration適用後のDB Integration 2件を実行したところ、2件とも入力Parserで失敗した。Control Planeにインストール済みのProtocolはD0の`SPECIFICATION_INTENT_REVIEW`契約をまだ含まず、公開Revisionのpin更新を親Gateまで待つ方針と整合するローカル検証接続が必要。テスト後処理も`project_automation_settings`を残してProject削除時に外部キー違反となる。異なる重複Result、仕様変更／独立競合の保存、拒否後の部分保存を専用DBで確認する。これらをまとめてWorkerへ返し、TicketはIN_PROGRESSを維持する。

## Coordinator Review（attempt 2）

`local-test-db` Profileは起動中Hostへ`TEST_DATABASE_URL`が渡っておらず、Codex実行前に停止した。Reportの変更Pathは空で、既存のD1差分にも変化はない。Ticketの外部前提BlockerではなくAttempt環境エラーとして回収した。修正作業は`none` Profileで再割当し、専用DB GateはCoordinator側の既存の安全な`awop_test`手順で検証する。

## Coordinator Review（attempt 3）

受信・永続Repository・Version照合・再送／異なる重複Result・拒否系の実装とUnit 5件、Typecheck、Test Build、Lint、Architecture Checkを確認した。Coordinatorの専用`awop_test`では全Migration適用後、Integration 3件ともskip 0で実行したが、共通Fixtureの`contract_versions.evidence_refs_array_check`違反（23514）により保存処理前に失敗した。受入条件の実DB Evidenceが揃わないため、FixtureをSchema制約へ適合させ、同じ3件で保存・拒否・後片付けまで確認する変更をattempt 4として返した。TicketはIN_PROGRESSのまま維持する。

追加の差分確認では、`request-conversation-protocol-compatibility.ts`にD0のReview Payload検証・Parser／Serializerを重複する約790行の暫定実装が残る。D0のローカルBuild成果物を検証環境に用い、Control Plane Sourceから重複契約を除いて公式Protocolの型・Parser／Serializerへ委譲する。GitHub公開・lockfile変更は親Gateまで保留し、この修正とDB Fixtureを一括で確認する。

## Coordinator Review（attempt 4）

`evidence_refs`を配列へ直した局所Unit 5件、Typecheck、Test Build、Lintは成功。Coordinatorの専用`awop_test`では全Migration適用後のIntegration 3件がskip 0で走ったが、次の共通Fixtureの`map_versions.map_kind='SOURCE'`がDBの`map_versions_kind_check`（23514）に反して保存処理前に停止した。`map_nodes.map_kind`も同じ不正値である。Migrationの列挙値・JSON形・外部キーを一括点検し、3件の保存・再送・拒否・後片付けを完走させる。約790行の暫定Protocol互換Parserも残るため、公式D0契約への委譲と併せてattempt 5へ返した。TicketはIN_PROGRESSを維持する。

## Coordinator Review（attempt 5）

Map種別FixtureをDBの`REPOSITORY_CODE_GRAPH`へ直し、暫定Protocol互換Parser約790行を削除してD0公開型・Parser／Serializerへ委譲した。Workerの局所Unit 5件・Scoped Typecheck・Lint・Protocol Export Smokeは成功。Coordinatorが専用`awop_test`へ全Migrationを適用してIntegration 3件をskip 0で実行し、意図不明の保存／再送と仕様変更／独立競合の根拠保存は2件成功した。拒否Caseは越境Resultを安全に拒否するが、実装が`AUTHORIZATION_DENIED`を返すのにTestが`PROJECT_SCOPE`を要求して失敗。特定Error Codeを要求しないACに照らして過剰な期待かを確認し、Actor／越境／旧Version拒否、部分保存なし、Cleanupまで3件を通す変更をattempt 6へ返した。全体TypecheckはTask TransportのUnion絞り込みエラーで失敗しており、D1固有の影響か境界を特定する。TicketはIN_PROGRESSを維持する。

## Coordinator Review（attempt 6・受入）

拒否Caseは越境時の安全な拒否Code二種を許容するよう修正した。公式D0 Protocol契約への委譲とC5読取Portを含むD1固有差分を確認。局所Unit 5件、Scoped Typecheck、Lint、Prisma検証・生成、`git diff --check`が成功。Coordinatorの専用`awop_test`に全Migrationを適用し、保存・再送、仕様変更／独立競合、Actor／越境／旧Version／異なる重複Resultの拒否と部分保存なしを扱うIntegration 3件がskip 0で成功し、Fixture Cleanupも完了した。全体TypecheckのTask Transportにおける別TicketのCLI可用性Union未対応はC12-D2と親の最終Gateで確認する。D1の対象・受入条件・局所検証は満たした。

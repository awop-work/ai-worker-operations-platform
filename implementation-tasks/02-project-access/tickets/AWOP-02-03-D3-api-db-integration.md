# AWOP-02-03-D3: Role／Permission API・DB Integration

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 対応要件：`requirements/02-project-access.md` 4.3、4.5
- 対応AC：AC-06、20.1共通安全確認
- 親チケット：AWOP-02-03
- 依存：AWOP-02-03-D2

## 目的

SessionからProject認可、Role／Permission Mutation、Audit Port、DBまでの実行経路を接続し、標準Compiled Testと専用DBで親Acceptanceの証拠を取得する。

## Write Scope

- `src/app/api/projects/[projectId]/roles/route.ts`
- `tests/integration/awop-02-03-role-permission.test.ts`
- `tsconfig.awop-02-03.json`
- `package.json`のAWOP-02-03専用Build／Test登録部分
- `implementation-tasks/summaries/tickets/02-project-access/AWOP-02-03`

`package.json`の共有登録を変更する場合はCoordinatorへ変更内容を返し、他のW5 Groupの登録を上書きしない。

## 対象

- [x] Role／Permissionの最小Read／Mutation APIをD1／D2のServer境界へ接続する
- [x] Project作成seed、Role別許可、越境、非Admin、最後のAdmin、Version競合、Audit失敗RollbackをDB／APIで確認する
- [x] 専用DBのMigration／reset、Fixture Cleanup、Compiled Test discoveryを確認する

## 対象外

- UI、Capability／Task受領、Runner、横断E2E、Audit Writer、外部Service

## 受け入れ条件

- [x] Application Session→Membership→Project Context→Authorizationの順で認可される
- [x] 非Admin、越境、最後のAdmin、Audit失敗を安全に拒否し、部分Recordを残さない
- [x] 専用DBで実行結果、Evidence、Cleanupを確認し、Skip／未実行をPASSにしない

## 検証

- [x] API／DB Integration Test
- [x] 専用DB Migration／resetとFixture Cleanup
- [x] Build、Lint、Typecheck、Compiled Test discovery、`git diff --check`

## Coordinator受入Evidence

- Worker-1 attempt-17の実差分はD3 Write Scope内で、追加実装なしの確認Summaryのみ。
- Coordinator側で専用DB `awop_test` をreset後、Compiled D3の8ケースを実行し、8 PASS・0 Fail・0 Skipを確認。
- 専用DB実行にはRollbackとFixture Cleanup残留0件のassertionを含む。Build、全体Typecheck、Lint、Prisma validation、file-size、Compiled discovery、`git diff --check`も成功。

## 実装メモ

APIの入力・Error・VersionはADR 0007とD0〜D2の契約を参照する。Test Build設定は共有範囲をCoordinatorが予約する。

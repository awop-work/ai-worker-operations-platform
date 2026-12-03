# AWOP-05-02-C0: Pairing Recordと一回限り交換

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/05-local-runner.md` 8.1、8.6、8.7
- 対応AC：20.1共通安全確認
- 親チケット：AWOP-05-02
- 依存：AWOP-02-03-D0、AWOP-05-01-P5、AWOP-01-07、AWOP-01-06-D0

## 目的

平文を保存しないOwner-bound Pairing CodeをServer側で10分間だけ一回消費できる、耐久的な交換契約を作る。

## Write Scope

- `docker-compose.local-postgres.yml`の専用Local PostgreSQL接続準備
- `prisma/schema.prisma`のPairing Record追加部分
- `prisma/migrations/00000000000005_awop_05_02_pairing/migration.sql`
- `src/control-server/persistence/pairing-code-store.ts`
- `src/control-server/pairing-exchange.ts`
- `src/local-runner/pairing-client.ts`
- `tests/unit/awop-05-02-pairing.test.ts`
- `tests/integration/awop-05-02-pairing-store.test.ts`
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-02`

D0のRole／Permission Schemaがmainへ統合されるまで開始しない。C1のCLI、C2の登録Adapter、OAuth State、Keychain、実Endpointは変更しない。

## 対象

- [x] 専用PurposeのPairing Record、Digest、Owner、Canonical Origin、Restore Generation、状態、期限、Consumed時刻を定義する
- [x] Server側UTC Clockで10分境界を検査し、期待Version付きAtomic Consumeを実装する
- [x] 使用済み、期限切れ、改竄、別Origin、状態／Generation不一致、同時利用を拒否する
- [x] 安定Errorと安全な交換DTOを定義し、Code、Credential、Project、Repository情報を返さない

## 対象外

- Web発行画面、実HTTP／WSS Endpoint、Browser／Runner Session、Credential／Keychain、Runner Binding

## 受け入れ条件

- [x] 有効Codeの成功は一件だけで、競合敗者と再送に登録副作用がない
- [x] Pairing Codeの平文がDB、Log、Error、Test出力へ残らない
- [x] Owner／Control Server／Restore GenerationのServer側ContextをClient入力で置換できない

## 検証

- [x] Unit Test：形式、期限直前／境界／直後、Atomic Consume、Replay、改竄
- [x] DB Integration Test：同時Consume、別Origin、状態遷移、Cleanup
- [x] 専用DBが使えない場合は未実行をPASSにしない

## 実装メモ

PairingはOAuth用途を流用しない。方式と安全境界はADR 0007、Safety Gateとの分離はADR 0003を参照する。

## Coordinator実行記録

- Group：AWOP-05-02
- Integration target：`main`
- Group Branch：`codex/w5-awop-05-02`（所有者：Coordinator、Base commit：`5d8e058c54344eefe7b19780913031a4498b1107`）
- Child Task：AWOP-05-02-C0、担当WorkerはDispatch時に決定
- 実装方式：このGroup Branch上でC0を実行し、子Ticketの成果を確認してから`main`へ統合する
- Coordinator受入：専用`awop_test`のReset、C0 DB Integration 3件の非Skip PASS、Test後Cleanup Assertion、Unit 9件、Build／Typecheck／Lint、`git diff --check`を確認済み。

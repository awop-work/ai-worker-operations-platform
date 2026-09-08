# AWOP-09-06-C0: Project／Runner Owner Provider許可Record

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 15.4
- 対応AC：AC-21
- 親チケット：AWOP-09-06
- 依存：AWOP-02-03、AWOP-05-03、AWOP-09-01

## 目的

Project側のProvider／Adapter許可とRunner Owner側のProvider Account利用許可を二つの明示Recordとして保存し、両方が成立した場合だけ実行可能と判定する。

## 対象

- [x] Project単位のProviderとAdapter許可Recordを定義・保存する
- [x] Runner Owner単位のProvider Account利用許可Recordを定義・保存する
- [x] Project、Runner Owner、Provider、Adapter、Accountの対応を検証する
- [x] 二つの許可のAND条件を判定する
- [x] どちらか一方がない場合にAI CLI起動を拒否する契約を提供する
- [x] Provider Account TokenをRecordへ保存しない

## 対象外

- 実行途中の許可失効処理
- Policy VersionのExecution／Audit記録
- Provider CredentialのServer保存、課金管理

## 受け入れ条件

- [x] ProjectとRunner Ownerの両許可がある場合だけ利用可能になる
- [x] どちらか一方の許可がない場合はAI CLIを起動できない
- [x] Provider Account TokenをAPI、DB、Logへ保存しない
- [x] 複雑なPolicy言語なしで許可状態を判定できる

## 検証

- [x] 許可組み合わせの表駆動Test
- [x] Project越境、Owner不一致、未許可Accountの否定Test
- [x] Credential非記録Test

## Coordinator受入記録（2026-09-07）

- Worker-2 attempt-01のReport、Summary、実差分を突合し、変更がC0のWrite Scope内に限定されていることを確認した。
- Project／Runner Ownerの二重許可Record、対応識別子の検証、AND判定、AI CLI pre-start fail-closed境界、Credential非記録を確認した。
- WorkerのUnit 5/5、既存Runner境界Unit 24/24、TypeScript、対象ESLint、Prisma baseline、`git diff --check`の成功を確認した。
- Coordinator環境でPrisma Client生成を完了し、専用PostgreSQL `awop_test`へMigrationを適用した。`RUN_DATABASE_INTEGRATION=1`のDB Integration 3/3を再実行して成功を確認した。
- 以上により、C0の受け入れ条件と必要Evidenceが成立したため、Ticketを`DONE`へ受け入れた。Policy Version、途中失効、AuditはC1のScopeとして残す。

## 実装メモ

許可は二つの明示RecordとAND条件に限定する。C1がPolicy Version、Audit、途中失効を接続する。

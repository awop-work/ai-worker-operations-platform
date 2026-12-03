# AWOP-09-06-C1: Policy Version・途中失効・Audit結合

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 15.4
- 対応AC：AC-21
- 親チケット：AWOP-09-06
- 依存：AWOP-09-06-C0、AWOP-13-06 Action Matrix

## Write Scope

- `src/control-server/provider-permission.ts`：C0のtoken-free許可RecordへPolicy Version／失効判定を接続し、Action Matrixへ渡す不変な判定契約だけを所有する
- `src/control-server/provider-permission/`：Policy Snapshot、失効結果、途中失効の安全な状態変換を追加する場合の専用境界だけを所有する
- `src/control-server/persistence/provider-permission-repository.ts`：Project／Runner Owner許可の失効、Version guard、再読取を既存のProject Scope／Owner認可へ接続する
- `src/control-server/persistence/provider-permission/`：上記永続化境界を分割する場合の専用実装だけを所有する
- `src/local-runner/provider-permission.ts`：実行開始時のPolicy Snapshot検証と、失効・Version不一致をfail-closedで扱うRunner契約だけを所有する
- `src/local-runner/task-execution.ts`：既存AI CLI実行境界へPolicy Snapshot固定と途中失効時の停止を接続する最小変更だけを所有する
- `src/control-server/audit/audit-event-contract.ts`：Provider許可／失効のAudit分類または安全Metadataが既存契約で表現できない場合の最小変更だけを所有する
- `src/control-server/persistence/audit-event-store.ts`：上記Provider許可／失効Auditを既存のcaller-owned Transactionへ接続する最小変更だけを所有する
- `prisma/schema.prisma`：ExecutionのPolicy Version固定と、C1の失効／Audit結合に必要なモデル・関係だけを追加する
- `prisma/migrations/00000000000024_awop_09_06_policy_version_revocation_audit/`
- `tests/unit/awop-09-06-policy-version-revocation-audit.test.ts`
- `tests/unit/awop-09-06-policy-version-revocation-audit/`
- `tests/integration/awop-09-06-policy-version-revocation-audit.test.ts`
- `tests/integration/awop-09-06-policy-version-revocation-audit/`
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-06-C1/` のうち担当Workerが本Ticket用に新規作成するSummaryだけ

Credential／Keychain、Provider Account Token、AI CLIの実認証情報、AWOP-05-03のCredential Lifecycle、AWOP-09-09 Secret Scanner／Queue、AWOP-09-08 Artifact Repository、独自のPolicy／失効State Machine、Ticket状態、親Ticket、共有設定、不要なnpm script・依存Package・外部Service接続は変更しない。Token、Credential、鍵、Raw ContextはAPI、DB、Log、Auditへ保存・転載しない。C0のRecord契約と既存Audit Portを再利用し、未定義のPolicy言語や新しい汎用Queueを追加しない。

## Coordinator開始ゲート（2026-09-07）

- Group：`AWOP-09-06-C1`、Integration target：`main`、専用Group Branch：`coordination/awop-09-06-c1`、所有者：Coordinator、Base Snapshot：C0受入後の`24c65d4`。
- AWOP-09-06-C0が`DONE`で、C0の二重許可Record・token-free decision・Runner pre-start契約・Migration／DB Integration Gateを受入済みであることを確認した。
- AWOP-13-06 Action Matrixが`DONE`であり、Provider許可失効時は`STOP_WAITING`、AI CLI／Provider送信停止、Execution無効化、Lease解放、Claim／Reservation維持、明示再開という決定表を適用することを確認した。
- AWOP-09-09-C2およびAWOP-02-07-D3とはWrite Scopeを共有しない。C1はProvider許可のPolicy／失効／Audit結合だけを実装し、Secret Scanner／Queue、Artifact、Repository Scopeを変更しない。

## 目的

C0の二重許可判定をExecutionへ固定し、Policy VersionをAuditへ記録して実行途中の許可失効をAWOP-13-06 Action Matrixどおりに扱う。

## 対象

- [x] 実行開始時の二重許可結果とPolicy Versionを固定する
- [x] Policy VersionをExecutionとAuditへ記録する
- [x] Project側またはRunner Owner側の許可失効を検出する
- [x] 実行途中失効をAWOP-13-06 Action Matrixへ接続する
- [x] 失効後の新規AI CLI起動を拒否する
- [x] Provider Account TokenをAPI、DB、Log、Auditへ送信しない

## 対象外

- Provider CredentialのServer保存
- Providerごとの課金管理
- 独自の失効State Machine

## 受け入れ条件

- [x] ExecutionとAuditから使用したPolicy Versionを追跡できる
- [x] 実行途中の許可失効をAction Matrixどおりに扱う
- [x] 失効後に新規AI CLIを起動できない
- [x] Provider Account TokenをAPI、DB、Log、Auditへ送信しない

## 検証

- [x] 途中失効のIntegration Test
- [x] Policy Version／Audit契約Test
- [x] Credential非記録Test

## 実装メモ

途中失効の挙動をこの領域で独自決定せず、AWOP-13-06のAction Matrixを正本として参照する。

## Coordinator受入記録（2026-09-08）

- Worker-2 attempt-01のReport、Summary、実差分を突合し、変更PathがC1のWrite Scope内に限定されていることを確認した。
- Web／Runner typecheck、compiled Unit 8件、C1 Integration 4件、`npm run db:validate`、対象ESLint、差分検査の成功を確認した。
- 専用 `awop_test` をresetしてMigration 24まで再適用し、Migration／Snapshot列のCredential非保持、Project許可失効のVersion incrementとstale Version拒否を含むC1 Integration 4件を非Skipで確認した。`npm run db:generate`も成功した。
- Policy VersionのExecution／Audit追跡、Action Matrixの`STOP_WAITING`、失効後のAI CLI起動拒否、Token／Credential非記録の受け入れ条件が成立したため、Ticketを`DONE`へ受け入れた。Repository全体回帰はIntegration Gate／PR CIへ委譲する。

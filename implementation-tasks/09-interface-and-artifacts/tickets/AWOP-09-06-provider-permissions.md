# AWOP-09-06: ProviderとAdapterの二重許可

- 状態：DONE
- 優先度：P0
- 見積もり：8人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 15.4
- 対応AC：AC-21
- 依存：AWOP-02-03、AWOP-05-03、AWOP-09-01

## 目的

ProjectとRunner Ownerの双方が許可したProvider AccountだけをAI CLIで利用できるようにする。

## 対象

- [x] Project単位のProviderとAdapter許可を保存する
- [x] Runner Owner単位のProvider Account利用許可を保存する
- [x] Policy VersionをExecutionとAuditへ記録する

## 対象外

- Provider認証情報のServer保存
- Providerごとの高度な課金管理

## 受け入れ条件

- [x] どちらか一方の許可がない場合はAI CLIを起動しない
- [x] 実行途中の許可失効をAWOP-13-06のAction Matrixどおりに扱う
- [x] Provider AccountのTokenをAPI、DB、Logへ送信しない

## 検証

- [x] 許可組み合わせの表駆動Test
- [x] 途中失効のIntegration Test
- [x] Credential非記録Test

## 実装メモ

許可は二つの明示的なRecordで表し、複雑なPolicy言語を導入しない。

## 分割済み子チケット

| 子 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-09-06-C0](./AWOP-09-06-C0-provider-permission-records.md) | 4 | AWOP-02-03、AWOP-05-03、AWOP-09-01 | DONE |
| [AWOP-09-06-C1](./AWOP-09-06-C1-policy-version-revocation-audit.md) | 4 | C0、AWOP-13-06 Action Matrix | DONE |
| [AWOP-09-06-R1](./AWOP-09-06-R1-pr93-migration-baseline.md) | 0.5 | C1、PR #93 | DONE |

2026-09-07〜08、AWOP-09-06-C0／C1を専用Group Branchへ集約し、C0の実DB Integration 3/3、C1のMigration 24・専用 `awop_test` Integration 4/4（非Skip）・Generated Client・対象Validationを確認して両子Ticketを`DONE`へ受入した。親Acceptance Criteriaも二重許可、途中失効、Credential非記録のEvidenceで確認したが、PR #93のUnit Test CIでMigration baseline検証が失敗したため、R1のCI追補完了まで親Ticketを`IN_PROGRESS`へ戻した。

合計8人日。C0でProject／Runner Ownerの二重許可Recordを固定し、C1でPolicy Version、Audit、途中失効をAction Matrixへ接続した。

## Coordinator受入記録（2026-09-08）

- C0／C1のReport、Summary、実差分、依存関係を突合し、両子Ticketが本親のWrite Scopeと責務境界を満たすことを確認した。
- C0の二重許可Record／pre-start拒否と専用DB 3/3、C1のPolicy Version／失効／Audit、Migration 24、専用DB Integration 4/4（非Skip）、Generated Clientを確認した。
- 親Acceptance Criteria、許可組み合わせ・途中失効・Credential非記録のValidationが成立したため、親Ticketを`DONE`へ受け入れた。Repository全体回帰はIntegration Gate／PR CIへ委譲する。

## PR #93 CI追補（2026-09-08）

- PR #93のBuild／Lint／Typecheckは成功したが、Unit Testの`prisma-baseline`でMigration 24の複数行PRIMARY KEY制約が解析不能となった。
- 原因はC1 Migration Scope内のSQL形状であり、外部Blockerではないため、R1を起票して親Ticketを`IN_PROGRESS`へ戻す。R1受入とHead更新後CI成功まで親Acceptanceを保留する。
- R1のMigration修正、Coordinator環境Build、compiled baseline test、`db:validate`、`git diff --check`を確認してR1を`DONE`へ受入した。修正後Headをpushし、PR #93のUnit Testを含む全CI成功を確認するまで親は`IN_PROGRESS`を維持する。
- 修正後Head `fdef6376` のPR #93でBuild／Lint／Typecheck／Unit Testがすべて成功したことを確認した。R1とPR統合Gateが成立したため、親Acceptanceを完了し親Ticketを`DONE`へ戻した。

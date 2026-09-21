# AWOP-10-04: Restore世代と旧認証の失効

- 状態：DONE
- 優先度：P0
- 見積もり：10人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 18.3
- 対応AC：AC-17、20.1
- 依存：AWOP-01-04、AWOP-10-03

## 目的

Backup復元後に、復元前のSession、Credential、Command、Resultを新しい状態へ混入させない。

## 対象

- [x] Restoreごとに新しい復元世代を発行する
- [x] Execution、Lease、Browser Session、Runner Session、未完了Commandを失効させる
- [x] Runner Device Credentialを再認証待ちにする

## 対象外

- Runner IDの変更
- 復元前Executionの自動再開

## 受け入れ条件

- [x] 実行中だったTaskをWAITINGにする
- [x] 古い世代のResult、Event、Artifact、Git報告を拒否する
- [x] Browser利用者へ再Loginを要求する

## 検証

- [x] Backup巻き戻しTest
- [x] 古いSessionとCredentialの否定Test
- [x] 復元途中失敗のTest

## 実装メモ

復元世代は共通の整数またはIDとして比較し、Entityごとの独自世代を作らない。

## 分割済み子チケット

| 子 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-10-04-C0](./AWOP-10-04-C0-restore-generation-invalidation.md) | 5 | 親の先行依存 | DONE |
| [AWOP-10-04-C1](./AWOP-10-04-C1-restore-waiting-relogin-tests.md) | 5 | C0 | DONE |

合計10人日。C0→C1の順で進め、共通Restore世代を正本とする。

## Coordinator進捗記録（2026-09-21）

- AWOP-01-04とAWOP-10-03は`DONE`であり、親の開始依存を確認した。C0はattempt-02のReport、Summary、実差分を回収し、Restore世代のAdvanceと旧世代のSession／Credential／Execution／Lease／Queue／未完了Command失効、旧世代Fenceの局所Validationを確認した。
- C0は専用`awop_test` Integration 1/1成功、Unit／関連Test、対象Lint、`db:validate`、`git diff --check`を確認し、`_accept AWOP-10-04-C0`で`DONE`へ受入した。並行中のAWOP-09-05-C0-I1差分はC0受入対象外として分離した。
- C1はC0受入後にWrite Scopeと依存を確認して`READY`化し、worker-2へ`none / control-plane`でattempt-01をDispatch済みである。C1のWAITING化、再Login／再認証、復元途中失敗のEvidenceを回収するまで、親は`IN_PROGRESS`を維持する。
- C1 attempt-03は実装と専用DBケースを追加したが、Coordinatorの専用DB検証でfixtureの世代残留衝突が処理前に発生した。C1のWrite Scope内でfixture分離・cleanup修正を依頼し、attempt-04を`none / control-plane`で再Dispatch済みである。C1の専用DB永続化Evidenceと親AC確認が終わるまで、親を完了扱いにしない。
- C1 attempt-05のcompleted Reportを回収し、CoordinatorでUnit 2/2、途中失敗Integration 1/1、専用`awop_test`永続化Integration 1/1、`db:validate`、`git diff --check`を確認した。C1を`_accept`して`DONE`へ更新し、C0とC1のEvidenceを親のACへ統合した。

## Coordinator受入記録（2026-09-21）

- C0は専用`awop_test` Integration 1/1、Unit／関連Test、対象Lint、`db:validate`、`git diff --check`を確認して受入済みである。C1はWAITING化、Browser再Login／Runner再認証待機、旧Executionの自動再開防止、途中失敗時のrollbackを専用DBとUnit／Integrationで確認し、受入済みである。
- 親の全対象、受入条件、検証項目をC0／C1の実差分とEvidenceで確認した。C1の受入後、親の依存と残作業はなく、親を`DONE`へ更新する。

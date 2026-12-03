# AWOP-09-09-R5: PR #94 current main Build Typecheck修正

- 状態：DONE
- 優先度：P0
- 見積もり：0.5人日
- 対応要件：`requirements/09-interface-and-artifacts.md` 16.3、`requirements/10-deployment-and-quality.md` 18.1
- 親チケット：AWOP-09-09
- 依存：C0、C1、C2、R1、R2、R3、R4、現行`origin/main`、PR #94 Build失敗

## 目的

PR #94の変更後Buildで検出された自動Artifact snapshot Unit TestのTypeScriptエラーを、検査前のimmutable body／metadata snapshotとpayload digest整合性を保ったまま解消する。テストFixtureの型を明示し、検査対象とTransport送信対象が同じsnapshot bytesであることを検証可能にする。

## Write Scope

- `tests/unit/awop-09-09-automatic-artifact-snapshot.test.ts`
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-09-R5/` のうち担当Workerが本Ticket用に新規作成するSummaryだけ

`src/**`、`prisma/**`、Migration、Secret Scanner実装、他TicketのTest、Ticket状態、`implementation-tasks/README.md`、`implementation-tasks/EXECUTION_ORDER.md`は変更しない。型検査を無効化する、`any`で契約を隠す、mutable payloadを再利用する、Scanner／Transportの順序を弱める変更は禁止する。Secret、Credential、環境値、Raw Log、ローカル絶対Pathを結果へ出さない。

## 対象

- [x] 現行`origin/main`とのPR #94統合後Buildを再現し、spread型エラーの原因を特定する。
- [x] 自動Artifact snapshot Unit Fixtureの戻り値と入力型を明示し、body／metadataのsnapshotおよびdigest契約を維持する。
- [x] 変更後のUnit Test、Runner／Spikes Typecheck、対象Lintが通ることを確認する。

## 受け入れ条件

- [x] 現行`origin/main`統合がConflictなしで完了し、PR #94のR1〜R4差分を失わない。
- [x] `tests/unit/awop-09-09-automatic-artifact-snapshot.test.ts` の型エラーが解消され、unsafe cast／`any`／optional化で検証を迂回していない。
- [x] snapshotのbody／metadata／payloadDigestがScanner検査前に固定され、テストが同じsnapshotを送信対象として確認する。
- [x] 対象Unit Testが非Skipで成功し、`npx tsc -p tsconfig.spikes.json --noEmit --pretty false`、対象ESLint、`git diff --check`が成功する。
- [x] 変更後PR #94のBuild／Lint／Typecheck／Unit Testがすべて成功する（Coordinatorが確認）。

## 検証

- [x] `git merge-tree`または同等のConflict確認、対象snapshot Unit Test、Spikes Typecheck、対象ESLint、`git diff --check`。
- [x] Repository全体Full Checkは変更後PR CIを正本とし、同一SnapshotでWorkerが重複実行しない。

## 実装メモ

これはPR #94のR4追加Testがcurrent main統合Buildで露呈した型追随のFollow-upであり、製品コードやScannerの安全境界は変更しない。R4のimmutable snapshot保証を前提に、Fixture型だけを最小修正する。

## Coordinator受入記録（2026-09-08）

- attempt-02のReport、Summary、実差分を突合し、変更が自動Artifact snapshot Unit Testと本Ticket用Summaryに限定され、製品コード・Schema・Migrationを変更していないことを確認した。
- 対象Unit 4/4（非Skip）、Spikes Typecheck、Runner Typecheck、対象ESLint、`git diff --check`の成功を確認した。
- 修正後Head `1c26283` のPR #94でBuild／Lint／Typecheck／Unit Testがすべて成功し、merge stateが`CLEAN`であることを確認したため、R5の受入条件を満たした。親AWOP-09-09の未完了ACは別途確認する。

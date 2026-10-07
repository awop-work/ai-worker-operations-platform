# AWOP-09-19-C19-R14-P: protocolの受入済み残差分PR Snapshot

- 状態：DONE
- 所有Repository：awop-protocol
- Environment Profile：none
- Group Branch：coordination/initial-analysis-progress-20261006
- PR Delivery Branch：delivery/accepted-local-changes-20261007
- 優先度：P1
- 見積もり：1人日
- 対応要件：親R14と該当DONE Ticket
- 対応AC：PR Snapshotの必要検証と依存固定
- 依存：R3/R4/R6/R7/R8/R10/R11/R12の受入済み該当成果

## 目的

受入済み差分を独立PR Snapshotで検証し、今回のPRだけを確実に引き渡せる状態にする。

## Write Scope

実作業先はSession内dist/r14-pr-integrationのlinked worktree。ReportはそのGit root相対Pathで記載する。以下はそのSnapshot内だけのScopeで、元Session/通常checkoutへの書込許可ではない。

- `runner-api/code-graph-contract.ts`
- `runner-api/index.ts`
- `runner-api/map-change-set-draft-contract.ts`
- `tests/code-graph-contract.test.ts`
- `runner-api/initial-analysis-transport.ts`
- `tests/initial-analysis-progress.test.ts`
- `dist/r14-pr-integration/` の生成物とローカル依存。

## 作業と制約

Base/Branchと今回の限定差分を確認する。Coordinatorの保存入力とSource比較を使い、作業中のContext 3/Repository Scope拡張を含めない。Source/Testの不具合があれば必要最小の修正と原因をReportへ記載する。仕様拡張や無関係なリファクタリングを追加しない。元Session・通常checkout・node_modulesを共有して書き換えず、Snapshot専用依存を使う。Commit/Push/PRと実DBはCoordinator工程。既存署名配布物・Installed App・登録・認証情報を操作しない。

Protocolのtypecheck/build/全Testとpack/prepare入力を確認する。既存TypeScriptへのread-only依存リンクは使用可能。

## 受け入れ条件

- [x] 所有Repositoryの必要型検査/compile/対象Test/Lint（設定がある場合）とdiff checkが成功し、限定Scope・未確認Gateを正確にReportへ示す。
- [x] Consumerの公開Protocol固定Commitを揃える。P/W先行検証時の依存待ちは明示し、Coordinator供給後に変更境界だけ確認する。
- [x] Sourceに秘密値/絶対Path/生ログ/環境/配布生成物を含めない。Actorの担当Source検証が済めばcompleted handoffとし、担当外CI/DBはその旨を記録する。

## 検証

- [x] 上記Snapshotの必要最小の局所検証。成功済み全体検証を担当交代だけで再実行しない。外部AIと実会話は送信しない。

## 再試行の実行先固定

全CommandのCWDはOwner Sessionからcd dist/r14-pr-integrationしたlinked worktree。例: git -C dist/r14-pr-integration status --short。npm検証はこのworktreeのpackage.jsonを読み込む。Session rootでnpm test/packを行わない。Protocol Context 3やrepository-impact-analysis/repository-scope-assessment Testがある場合は誤ったRootであり開始前に中止する。PR Snapshotの通常request-intake-contract.tsはContext 1/2だけである。修正済みCode Graph2ファイルはCoordinatorがPR Snapshotへ移送した。今はSource変更不要でこのSnapshotの再検証と正しいReportだけを行う。

## Producer検証の完了条件

本PはProducerの128件成功、型検査/build/pack54項目と限定6ファイル確認で担当完了。Consumerの固定SHA供給と検証はCoordinatorとC/R/Wの担当であり、Pの未完了条件ではない。Source変更や成功済み検証の再実行は不要。

## Coordinator受入

正しいlinked PR SnapshotのScope6ファイルを確認。analyzedPaths由来のfile identityとFUNCTION/MODULE nodesをendpoint集合へ含め、既存File間IMPORTS、external IMPORTS、File起点CALLSを受け付け、不在のFile/Symbol/Moduleを拒否する。Source2ファイルの最小修正を確認した。attempt03のtypecheck/build、全128件成功、pack54項目、diff checkを再利用し、誤Rootの139件/pack208項目はEvidenceへ採用しない。公開Commit d79d70e28a149ebc2180462d61dfdec7f1b596b3をPush済み。担当外Consumer検証はC/R/Wへ引継ぐ。attempt04はSource変更/再検証なしのcompleted handoff。

## PR

https://github.com/awop-work/awop-protocol/pull/16。Base main、Head d79d70e28a149ebc2180462d61dfdec7f1b596b3、限定6ファイル、競合なし。CIは取得時IN_PROGRESS。

## 最終引渡し

公開HeadのPR CIはSUCCESS。通常checkout/SessionのPR基準更新と追加Source保全を確認した。

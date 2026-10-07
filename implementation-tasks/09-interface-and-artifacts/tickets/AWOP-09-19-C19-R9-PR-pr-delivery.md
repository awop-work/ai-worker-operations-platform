# AWOP-09-19-C19-R9-PR: Map Evidence接続のPR引渡し

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 対応要件：R9、2026-10-07利用者「PR作成まで進めてください」
- 対応AC：R9の受入済み変更のPR引渡し
- 依存：AWOP-09-19-C19-R9（DONE）
- Group Branch：coordination/initial-analysis-progress-20261006
- PR Delivery Branch：delivery/map-evidence-r9-20261007

## 目的

受入済みR9だけを仕様/Protocol/Control Plane/RunnerのPRとして送信し、依存固定とCIを確認する。

## 受け入れ条件

- [x] R9限定のSource、契約、要件、正式TicketをPRへ含め、並行R3/R6/R7/R8/R10/R11/R12等の未Commit差分を混ぜない。
- [x] Protocol CommitをConsumerのpackage/lockへ固定し、PR Snapshotで型検査/対象Testと必須DB Evidenceを確認する。変更Snapshotだけ必要範囲を検証する。
- [x] 仕様/Protocol/Control Plane/RunnerのPR URL、Base/HeadとCIを確認し引き渡す。Mergeは行わない。

## 子Ticketと作業先

PR-P: Protocolの限定Snapshot検証。PR-C/PR-R: Consumer依存更新と検証。Owner repo Session Worktree内dist/r9-pr-integrationはCoordinatorが作成した独立linked worktree。Git common directoryはOwnerと一致し、BaseはProtocol/Runner origin/main、Control Plane origin/develop。仕様PRはacceptance-artifacts/AWOP-09-19-C19-R9-PR/spec、Base origin/main。CoordinatorがCommit/Push/PRを担当する。

## 権限

利用者のPR作成依頼は対象GitHub4Repositoryへのbranch pushとPR作成を含む。外部へ送るのはR9限定Source、正式Ticket、検証概要。秘密情報、ローカル絶対Path、生ログ、App/配布物、ユーザーデータを送信しない。Main直接変更、Merge、Force Push、署名、公証、実環境再起動は行わない。

## Coordinator引渡し

R9限定のlinked worktreeで、Protocol 119件・Consumerの独立npm ci/prepare・Runner型検査/Build/52件・Control Plane Repository Build/Unit14件/Lintが成功した。公開Protocol固定Commitは36e17c6bb2956c679b6d42060e1c040d0d5fc04c。PR用Control Plane/Runner Snapshotを組み合わせた専用awop_test結合48件は全成功、失敗/skipなし。Prisma Client stubの起動失敗は公式generateで解消し、成功を確認した。通常checkoutとInstalled Runnerは変更していない。

| Repository | PR | Base | Source Commit | CI確認 |
| --- | --- | --- | --- | --- |
| Spec | https://github.com/awop-work/ai-worker-operations-platform/pull/247 | main | R9要件とTicket、引渡し記録 | CI check未設定、Markdown参照/diff check成功 |
| Protocol | https://github.com/awop-work/awop-protocol/pull/15 | main | 36e17c6bb2956c679b6d42060e1c040d0d5fc04c | protocol成功 |
| Runner | https://github.com/awop-work/awop-runner/pull/51 | main | 4b8bdd86376249bf67fbc23821233296b3c6be26 | validate成功 |
| Control Plane | https://github.com/awop-work/awop-control-plane/pull/135 | develop | 744bd2246ac95fa82975cc1a57ca963b50096097 | check実行中、全体回帰はPR CIに委譲 |

Headと差分、競合なしを確認し、全4PRをレビュー用に引き渡す。Control Plane CIは取得時点で実行中であり、成功とは記録しない。Merge/deployは行わない。Source/Ticketだけを送信し、App/ローカルArtifact/秘密情報/生ログ/ローカル絶対PathをCommitしていない。

# AWOP-09-19-C19-R9-PR: Map Evidence接続のPR引渡し

- 状態：IN_PROGRESS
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

- [ ] R9限定のSource、契約、要件、正式TicketをPRへ含め、並行R3/R6/R7/R8/R10/R11/R12等の未Commit差分を混ぜない。
- [ ] Protocol CommitをConsumerのpackage/lockへ固定し、PR Snapshotで型検査/対象Testと必須DB Evidenceを確認する。変更Snapshotだけ必要範囲を検証する。
- [ ] 仕様/Protocol/Control Plane/RunnerのPR URL、Base/HeadとCIを確認し引き渡す。Mergeは行わない。

## 子Ticketと作業先

PR-P: Protocolの限定Snapshot検証。PR-C/PR-R: Consumer依存更新と検証。Owner repo Session Worktree内dist/r9-pr-integrationはCoordinatorが作成した独立linked worktree。Git common directoryはOwnerと一致し、BaseはProtocol/Runner origin/main、Control Plane origin/develop。仕様PRはacceptance-artifacts/AWOP-09-19-C19-R9-PR/spec、Base origin/main。CoordinatorがCommit/Push/PRを担当する。

## 権限

利用者のPR作成依頼は対象GitHub4Repositoryへのbranch pushとPR作成を含む。外部へ送るのはR9限定Source、正式Ticket、検証概要。秘密情報、ローカル絶対Path、生ログ、App/配布物、ユーザーデータを送信しない。Main直接変更、Merge、Force Push、署名、公証、実環境再起動は行わない。

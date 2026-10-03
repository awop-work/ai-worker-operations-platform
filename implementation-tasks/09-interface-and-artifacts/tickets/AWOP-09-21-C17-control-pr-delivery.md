# AWOP-09-21-C17: control-planeの09-21差分をPR用に確定する

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 親：AWOP-09-21
- 依存：AWOP-09-21-C12、AWOP-09-21-C13
- 所有Repository：awop-control-plane

## 目的

ユーザー指定の親単位PRに向け、受入済み09-21の変更を09-22と分離してCommitとレビュー本文へまとめる。新機能や要件は追加しない。

## Write Scope

- `src/`
- `tests/`
- `prisma/`
- `package.json`
- `package-lock.json`

## 受け入れ条件

- [x] 現在の実行Worktreeの他者差分・09-22差分を保持する
- [x] Coordinator作成済み引渡しWorktreeへ09-21だけを取り出し、変更Pathと共有ファイルのhunkを既存Ticket／Summaryへ照合する
- [x] 分離SnapshotのTypecheck／関連局所Test／Buildとdiff checkを確認し、PR本文へ未実施の実CLI・横断E2Eを明記する
- [x] Source内の秘密値・ローカル絶対Path・Raw Log・生成物をCommitせず、未公開Protocol依存を現行公開契約で満たせない場合は具体的な依存を報告する

## 対象外

GitHub接続・Push・PR作成、09-22変更、親E2E、機能追加。CoordinatorがRemote操作を行う。

## Coordinator指定の引渡し先

Coordinatorが用意した Coordinator指定のローカル引渡しWorktree 、Branch delivery/awop-09-21-control-20260930 を今回だけの引渡し先として使う。通常実行WorktreeのBranch切替・stash・Commitはしない。Worker自身でWorktreeは作らない。受入済み09-21のみに相当する差分の分離・Commitは許可済み。既存09-21のCommitはHEADに含まれ、残るdirty差分が09-22と混在するので個別確認する。分離に伴う必要最小限のimport接続だけを変更する。Protocol公開／依存pinはCoordinatorが別途承認範囲を確認して進める。

## 検証

- [x] 分離SnapshotのTypecheck、対象局所Test、Build、diff check

## 利用者の完了確認による記録訂正（2026-10-03）

利用者が本Ticketを含む9件について「これらは全部終わっています」と明示したため、完了状況とチェック項目を訂正する。先の残Ticket整理は古い未完了・延期記録を現況として扱っていた。既存の実装差分・局所検証・統合記録と、今回の利用者による完了確認を根拠とする。

今回、新しい製品修正・実CLI試験・Staging操作・CI照会は行っていない。個別検証の新しい実行結果やCI runを作成せず、過去の未確認・延期の記述は当時の履歴として保持する。既存attempt結果も書き換えない。本Ticketを残作業や再Dispatch候補として再掲しない。

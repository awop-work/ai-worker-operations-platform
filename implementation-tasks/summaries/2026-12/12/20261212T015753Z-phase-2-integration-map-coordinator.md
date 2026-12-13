# 第2リリースの統合確認と構成マップ更新

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-12T02:01:13Z

## 実行結果

[要件レビューの5件目](../11/20261211T233428Z-phase-2-system-requirements-review-coordinator.md#5-統合の確認taskの完了mapの更新は別の判定になる)を整理した。Finalizerはコミット、Push、ドラフトPRの作成を行い、自動マージは行わない。担当者のRunnerが統合を確認し、Control Serverが実装Taskの完了を判定する。Git操作と統合確認の監査記録を区別した。

マップだけが更新できなくても実装Taskの完了を妨げない。ノードの対応が不明な場合は現行マップを維持する。手動確定の後に届いた古い自動更新で確定版を上書きしない。

利用者の決定により、統合・完了したTaskの変更記録を後続Taskの競合判定に使い続けない。判断には現在のコード、確定マップ、進行中の作業や未統合の変更などを用いる。検証、統合、監査の記録は保持する。

## 変更Path

- [第15章のGit操作の監査](../../../../requirements/17-second-release.md#git操作の監査とdb保存失敗の通知)・[実装Taskの完了と構成マップの更新](../../../../requirements/17-second-release.md#実装taskの完了と構成マップの更新)
- [検討ドラフトの確認例](../../../../archive/requirements/requirements-phase-2-draft.md#統合後の改名と構成マップの履歴)・[監査](../../../../archive/requirements/requirements-phase-2-draft.md#会話エラーの記録とgit操作の監査)・[受領時に確認する版](../../../../archive/requirements/requirements-phase-2-draft.md#受領時に確認するマップの版)
- このSummary

## 検証

- [04章の統合確認](../../../../requirements/04-workflow.md#79-doneへの遷移)、[08章の版管理](../../../../requirements/08-maps.md#139-versionと同時編集)、[第1リリースの完了条件](../../../../requirements/13-decisions.md#2026-10-09-phase-1)を照合した。改名後のファイルを特定できる場合、別のTaskと競合する場合、追加調査が必要な場合の受領条件を確認例で比較した。ローカル参照・表・空白と `git diff --check` は問題なし。要件のみの変更で実機の動作試験やGitHub操作は行っていない。
- awop-ops の `check-traceability`、`check-decision-mapping`、`check-open-decisions` は[既存のIDと依存関係の不一致](../11/20261211T233428Z-phase-2-system-requirements-review-coordinator.md#10-文書検査が想定する範囲と現在のid)などで失敗した。今回の要件2文書を名指しした指摘はなかった。

## Findings

第2リリースで廃止するのはMap Change Approval。統合を確定できない場合の担当者による確認と手動再解析の下書きの管理者による確定は残る。

[07章 §10.7](../../../../requirements/07-conflict-and-gates.md#107-conflict-engineの境界)と[AWOP-06-01](../../../../implementation-tasks/06-task-assignment/tickets/AWOP-06-01.md#L35)が定める受領時の版の再確認と、先行Taskの統合結果がマップに反映される時期を区別した。Control Plane `82266be` の `vendor/workflow/awop-workflow/src/` で、WebとCLIが共通で現行コードグラフの存在を調べる処理（`web_receipt.rs:190–196`、`runner_receipt.rs:173–178`）と競合判定の入力を再確認する処理（`receipt_conflict_snapshot.rs:112–113, 349–379`）を確認した。先行Taskのマップ更新完了を一律の受領条件には加えていない。

## Follow-up

正式要件への統合時には、完了条件、統合確認、マップ更新に関わる各章、実行構成図と受け入れ条件を揃える。

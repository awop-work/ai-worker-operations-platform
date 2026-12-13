# Project内での改善提案と実行Taskの管理

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-12-10T15:13:37Z

## 実行結果

AIが起票した改善提案チケットは、各Projectの「AIからの提案」で管理する。採用後も提案を残し、依頼者の契約承認後に作成した実行用TaskをTask Boardで管理する。提案からは出典のTaskと実施用Taskをそれぞれ参照できる。

[以前の記録](./20261210T140226Z-phase-2-improvement-cases-and-recovery-coordinator.md)にあった、顧客Projectの要約をAWOP運営へ自動送信する機能と、その共有を停止する設定を今回の合意で第2リリースの対象から外した。各Project内の改善事例は引き続きチケットに記録する。

## 変更Path

- `requirements/15-second-release.md`
- `requirements-phase-2-draft.md`

## 検証

提案の閲覧、採用、契約承認、Taskの作成・受領の順序を第1リリースのRequestとTaskの要件に照らして確認した。共有に関する旧記述を要件と検討稿で検索し、相対リンク先と空白を検査した。

## Findings

提案は起票時からProject参加者が閲覧できる。採用後の未承認Requestは依頼者の閲覧範囲に属するため、実施用Taskへのリンクは契約承認後にTaskが作成された時点で表示する。

## Follow-up

提案の一覧とTask Boardの表示、採用前後のリンク、Runnerの検証結果への導線を実装時に検証する。

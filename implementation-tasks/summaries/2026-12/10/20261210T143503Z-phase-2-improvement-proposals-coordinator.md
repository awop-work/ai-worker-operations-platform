# 第2リリースの改善提案、依頼下書き、Runnerの対象環境

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-12-10T14:35:03Z

## 実行結果

開発中にAIが見つけた改善案と、利用者が「改善解析」ボタンから得た改善案は、どちらもProjectの「AIからの提案」に起票する。チケットには発生箇所、問題の内容、改善案、改善の確認方法を書く。Project Adminが採用した提案を通常の依頼に引き継ぎ、依頼者本人の契約承認を経てTaskを作成する。

Markdownから複数の依頼候補を読み取ったときは、依頼者が今回進める候補を選べる。残りは本人だけが見られる下書きとして保存し、再取り込みなしで再開できる。前回の[引き継ぎ記録](./20261210T141607Z-phase-2-request-intake-coordinator.md)で未決だった個別選択の扱いが確定した。

devコンテナの最初のホスト環境はMacとし、検証用コンテナは検証時に用意する。

## 変更Path

- `requirements-phase-2-draft.md`
- `requirements/15-second-release.md`
- `requirements-draft.md`

## 検証

要件と検討稿の記載、目次からの参照、章内リンク、`git diff --check` を確認した。Stagingでの実行・復旧は今後の検証項目である。

## Findings

「改善の確認方法」は採用時に参照できるProject内のチケット項目とした。AWOP運営向けの要約には、従来どおり発生箇所・問題の内容・改善案を用いる。

## Follow-up

手動解析をTask一件に対して行うか、Project内の複数Taskに対して行うかと、ボタンの配置は未決。定期収集バッチは追加候補。Runnerと個別リポジトリの連携解除は保留。

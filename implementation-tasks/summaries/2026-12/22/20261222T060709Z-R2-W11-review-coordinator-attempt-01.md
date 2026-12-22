# R2-W11-review 実行Summary

- Worker: Coordinator
- Attempt: 01
- Outcome: completed
- Execution Repository: spec、protocol、workflow、control-plane、runner、web、ops
- Updated At: 2026-12-22T06:07:09Z

## 実行結果

R2-W11の8件のレビューを確認し、対象を選べない手動実行と、管理用の一覧・詳細・移動に関する指摘を修正した。手動実行ではリポジトリと検証版を明示し、選んだ1件だけを下書きPRまで進める。Repository Map #6は変更していない。

## 変更Path

- [公開契約 #37](https://github.com/awop-work/awop-protocol/pull/37) `4e498bb2ea38`、[Workflow #14](https://github.com/awop-work/awop-workflow/pull/14) `eddaff58d79a`、[Control Plane #211](https://github.com/awop-work/awop-control-plane/pull/211) `ae89aa985ab6` で、照会・開始・継続と固定版を合わせた。
- [Runner #91](https://github.com/awop-work/awop-runner/pull/91) `5fd840e35d8a` と[Web #77](https://github.com/awop-work/awop-web/pull/77) `5ef2e6cd1bd4` で対象と段階を表示し、選択を送る。
- [Ops #10](https://github.com/awop-work/awop-ops/pull/10) `3d86bcb8ab65` の管理ホスト設定と試験、[要件と実行順 #299](https://github.com/awop-work/ai-worker-operations-platform/pull/299) の手動開始条件と公開前の必須検査を更新した。

## 検証

- PostgreSQL 16 を試験ごとに分離した。Webで自動化をすべて無効にした場合と、受領CLIでPushだけ自動にした場合の両方で、2件の受領、検証、提出先変更と再検証、誤指定の拒否、手動開始と再送、全件の統合を確認した。外部Gitの処理結果には合成データを使った。
- Control Planeの関連試験16件が成功した。設定8通り、受領・権限と失効、通常実行、旧受領からの再開、同時配信、変更0〜2件の自動実行を含む。受領CLIの応答はProtocolで検査し、ブラウザー用の実応答8件はWebのAPIクライアントに渡して選択と再送を照合した。
- 実際の管理用ルーターと隔離したCaddyで3経路の許可・拒否を検査した。移動の履歴は再送で増えず、競合した2件のうち1件だけが成功した。

## Findings

修正前は2件とも検証済みで操作を開始できなかった。修正中に見つけた単一対象の旧CLI応答の不一致も解消した。新実行で受領が必須の場合、前の実行の証明だけでは操作を許可しない。元の受領自体がない合成例と、移行前の受領を引き継げる例を分けて確認した。

## Follow-up

公開候補に固定した版で[管理用の3経路を再確認する](../../../17-phase-2/tickets/AWOP-17-25-C1.md)。本番やStagingには配布していない。文書検査3種は修正前からの指摘が残る。実行順とチケットは別途照合した。

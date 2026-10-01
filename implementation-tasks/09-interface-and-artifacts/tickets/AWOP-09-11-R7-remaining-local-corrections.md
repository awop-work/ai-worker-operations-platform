# AWOP-09-11-R7: 未統合の招待・画面修正をPRへ引き渡す

- 状態：IN_PROGRESS
- 優先度：P1
- 見積もり：2人日
- 依存：AWOP-09-11-R7-C0、AWOP-09-11-R7-C1
- Group Branch：delivery/awop-local-invite-ui-20261001
- Integration target：develop（Runtime）、main（仕様）

## 目的・範囲

利用者がstashから復元した未統合変更の通常PR作成を依頼。Webの表示文言・レイアウト・招待受諾と、Control Planeのローカル招待メール・Production composition・受諾Transactionを対象とする。新しい機能・運用要件を追加せず、既存変更の要件整合と必要な検証を確認する。

## 受け入れ条件

- [ ] C0／C1の実差分・Validationを確認して受入
- [ ] Runtime間の招待失敗Code、CSRF、同一Origin、参加前のProject情報非表示が整合
- [ ] 正式Ticket／Summaryを仕様PR、Runtimeを各develop宛て通常PRへ引渡し
- [ ] 提出対象のCommit後に通常作業ツリーへ同じSnapshotを反映し、未コミット重複と一時コピーを残さない

## 制約

Merge、Deploy、本番・Staging変更は含まない。必要な局所検証とPR CIに絞り、過剰なTest追加と成功済み全体Testの反復を避ける。

## Runtime受入・引渡し

C0／C1はDONE。Web37 PathはPR #27（Head c6ed65d、CI成功）、Control Plane17 PathはPR #124（Head 66c2099、CI確認中）。Webの既知Error CodeとControl Planeの既存参加者409、CSRF拒否、same-origin、参加前情報非表示が一致。Unit39件、実DB8件・0Skip、専用Schema残存0を確認。正式記録のPR引渡しと最終CI確認を続ける。

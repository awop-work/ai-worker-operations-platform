# AWOP-03-03-D0: Clarifying質問Schema・状態Gate

- 状態：TODO
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/03-request-contract.md` 6.1〜6.2、`requirements/07-conflict-and-gates.md` 10.2
- 対応AC：AC-01、AC-15のTask化前条件
- 親チケット：AWOP-03-03
- 依存：AWOP-03-01、AWOP-03-02

## 目的

Supervisor提案をClarifying質問として安全に保存し、回答方法、確定対象、未解決理由がそろうまでCONTRACT_DRAFTへ進めない状態Gateを固定する。

## 対象

- [ ] Supervisor提案を質問候補Schemaとして検証する
- [ ] 質問へ具体的な選択肢または入力手順を持たせる
- [ ] 回答後に確定する項目を質問へ記録する
- [ ] 不足、曖昧さ、矛盾、優先順位未確定をClarifying理由として保存する
- [ ] 未解決Clarifying項目がある間はCONTRACT_DRAFT遷移を拒否する
- [ ] Server側の状態遷移検査を実装する

## 対象外

- Contract Draft本文の保存・差し戻し
- Explore Task、意味上のConflict Review、Supervisor本体
- 画面、Runner、Map、Human Gate、Cancel、横断E2E

## 受け入れ条件

- [ ] 未解決のClarifying項目があるRequestからDraftを確定できない
- [ ] 質問ごとに回答方法と確定対象が分かる
- [ ] 不足・曖昧・矛盾・優先順位未確定を区別して保存できる
- [ ] Supervisor出力だけで状態を変更せずServerが遷移を検査する

## 検証

- [ ] Unit Test：質問Schema、Clarifying理由、状態Gate
- [ ] 不完全回答、矛盾回答、Schema不正の否定Test

## 実装メモ

質問とClarifying理由の要件Schemaだけを実装し、会話用Rule Engineを作らない。D1がDraft lifecycleとSupervisor Mockを接続する。

# AWOP-03-03-D1: Contract Draft lifecycle・Supervisor結合

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/03-request-contract.md` 6.1〜6.2、`requirements/07-conflict-and-gates.md` 10.2
- 対応AC：AC-01、AC-15のTask化前条件
- 親チケット：AWOP-03-03
- 依存：AWOP-03-03-D0、AWOP-03-01、AWOP-03-02

## 目的

D0のClarifying Gateを満たしたRequestだけからContract Draft候補を保存し、差し戻し、遅延Result、古いDraftを安全に扱う。

## 対象

- [ ] Supervisor提案をDraft候補Schemaとして検証・保存する
- [ ] 必須情報がそろった場合だけCONTRACT_DRAFTへ遷移する
- [ ] Draft差し戻しをCLARIFYINGへ戻す
- [ ] 差し戻し後の古いDraftを承認対象から除外する
- [ ] 遅延Supervisor Resultを現在Request状態とVersionで検査する
- [ ] Supervisor MockとのIntegration Testを追加する

## 対象外

- Explore Task、意味上のConflict Review、Supervisor本体
- Requester Approval
- 画面、Runner、Map、Human Gate、Cancel、横断E2E

## 受け入れ条件

- [ ] D0の未解決項目が残るRequestからDraftを保存できない
- [ ] Supervisor出力だけで状態を変更せずServerが遷移を検査する
- [ ] 差し戻し後の古いDraftを承認対象にできない
- [ ] 遅延Resultが現在状態やVersionを巻き戻さない

## 検証

- [ ] Supervisor MockとのIntegration Test
- [ ] 遅延Result、古いDraft、差し戻し、状態競合の否定Test

## 実装メモ

D0のClarifying Schemaと状態Gateを正本とし、Draft側へ別の未解決判定を複製しない。ApprovalはAWOP-03-05へ残す。

# AWOP-08-03-C1: Analyzer Privacy境界とServer検証

- 状態：TODO
- 優先度：P0
- 見積もり：3人日
- 対応要件：[08 MapとRepository解析](../../../requirements/08-maps.md) 節13.2、13.3、13.12
- 対応AC：AC-09、AC-10、AC-15
- 親チケット：AWOP-08-03
- 依存：AWOP-08-03-C0、AWOP-05-05

## 目的

Local Runnerから送信できる解析Metadataをallowlist化し、Server側でProject ScopeとMap Versionを検証してDraftを保存する。

## 対象

- [ ] Local absolute PathをRepository相対Pathへ変換する
- [ ] Source本文、完全Diff、Raw Logを自動送信しない契約を実装する
- [ ] Server側で形式、権限、参照先、Map Versionを検査する
- [ ] 別Project、別Repository、stale Map Versionを拒否する

## 対象外

- ユーザーが選択したCode Snippet共有
- Secret検査、隔離、伏字

## 受け入れ条件

- [ ] Local absolute PathとSource本文をControl Serverへ送らない
- [ ] cross-project／cross-repository／stale Draftを保存しない
- [ ] 送信項目allowlist外の内容を拒否する

## 検証

- [ ] 送信項目allowlistのUnit Test
- [ ] RunnerからDraft保存までのIntegration Test
- [ ] absolute Path、Source本文、stale Versionの否定Test

# AWOP-05-10-R7-C5: awop-webのDMG配布接続

- 状態：DONE
- Group Branch：coordination/awop-runner-download-20261001
- 優先度：P1
- 親：AWOP-05-10-R7
- 所有Repository：awop-web
- 依存：AWOP-05-10-R7-C1、AWOP-05-10-R7-C2（DONE）、親の固定DMG契約
- 見積もり：0.25人日

## 目的

runner-settings-logic.tsのZIP限定Download Link判定をDMGへ揃える。署名・公証・対応環境・Version付きURLなど既存安全境界は保持する。親のDMG導入案内とmetadataで渡されるリンクを利用し、ZIP導線や任意拡張子許可を追加しない。既存関連Testの期待値を更新し対象境界だけ確認する。実公開ファイル配置とStaging変更はCoordinator Gate。

## Write Scope

- `src/app/runner-settings/runner-settings-logic.ts`
- `tests/runner-settings/`
- `tests/current-user/api.test.ts`

## 受け入れ条件

- [ ] 現行DMG形式を安全Gateを維持して受け入れ、ZIP前提を解消する
- [ ] 対象最小Testと型検査・差分確認に成功
- [ ] 他者成果を保持し未検証の配置Gateを明示

## 制約

既存受入済み未Commit差分を保持。正式Ticket/Summary・Commit・外部取得・Staging・実Metadata配置を変更しない。成功済み全面検証の反復は不要。

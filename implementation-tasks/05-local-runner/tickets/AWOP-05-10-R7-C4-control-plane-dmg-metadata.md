# AWOP-05-10-R7-C4: awop-control-planeのDMG配布接続

- 状態：DONE
- Group Branch：coordination/awop-runner-download-20261001
- 優先度：P1
- 親：AWOP-05-10-R7
- 所有Repository：awop-control-plane
- 依存：AWOP-05-10-R7-C1、AWOP-05-10-R7-C2（DONE）、親の固定DMG契約
- 見積もり：0.25人日

## 目的

runner-release-metadata.tsに残るZIP限定downloadUrl判定をDMGのVersion付きPathへ揃える。署名・公証・Version・checksum・対応OSの安全Gateは保持し、任意拡張子許可や不要な互換ZIP分岐を追加しない。関連既存Metadata Testの期待値を更新し、範囲に対応する成功/拒否確認だけ行う。実Metadata配置とStaging変更はCoordinator Gate。

## Write Scope

- `src/control-server/runner-distribution/runner-release-metadata.ts`
- `tests/unit/awop-05-10-r6-c0-runner-release-metadata.test.ts`

## 受け入れ条件

- [ ] 現行DMG形式を安全Gateを維持して受け入れ、ZIP前提を解消する
- [ ] 対象最小Testと型検査・差分確認に成功
- [ ] 他者成果を保持し未検証の配置Gateを明示

## 制約

既存受入済み未Commit差分を保持。正式Ticket/Summary・Commit・外部取得・Staging・実Metadata配置を変更しない。成功済み全面検証の反復は不要。

# AWOP-03-14-D1: 確認済みMapの根拠引継ぎと理由判定

- 状態：DONE
- 優先度：P1
- 見積もり：2人日
- 対応要件：AWOP-03-14
- 対応AC：該当なし
- 依存：AWOP-03-14-D0

## 目的

確認済みMapのコピーと承認済み適用でEvidence対応を維持し、未提供の理由を正しく判定する。

## Write Scope

- `src/control-server/persistence/map-snapshot-confirmed-evidence.ts`
- `src/control-server/persistence/baseline-draft-map-transaction.ts`
- `src/control-server/persistence/map-change-set-apply-repository.ts`
- `src/control-server/request/request-intake-repository-maps.ts`
- `src/control-server/request/request-intake-result-ingress.ts`
- `tests/unit/request-intake-repository-maps.test.ts`
- `tests/unit/request-intake-result-ingress.test.ts`
- `tests/unit/map-snapshot-confirmed-evidence.test.ts`
- `tests/integration/request-intake-conversation.test.ts`
- `tests/integration/awop-08-04-baseline-draft-persistence.test.ts`
- `tests/integration/awop-08-09-c1-map-domain-e2e.test.ts`
- `tsconfig.control-plane-tests.json`

## 受け入れ条件

- [x] 親のEvidence継続、理由の3分類、旧Context比較のMetadata互換を満たす。
- [x] 未確定データを昇格・提供せず、Root版、Project／世代・Task／Contract境界とtransactionの競合・rollbackを維持する。
- [x] 変更なしMapのEvidence喪失を実DBで再現し、修正後に提供を確認する。

## 検証

- [x] Unit、局所型検査・Lint、実DBの確定・適用・仕様チャット、差分確認。

# AWOP-03-14-D2: マップ未提供理由を使うRunnerの案内

- 状態：DONE
- 優先度：P1
- 見積もり：0.5人日
- 対応要件：AWOP-03-14
- 対応AC：該当なし
- 依存：AWOP-03-14-D0

## 目的

索引へ理由を保持し、未解析・下書き未確定・取得条件不整合をAIが区別する。

## Write Scope

- `src/runtime/cli-adapters/request-context-workspace.ts`
- `src/runtime/request-intake-conversation.ts`
- `src/runtime/request-impact-analysis.ts`
- `tests/fixtures/request-context-reader.ts`
- `tests/unit/request-context-workspace.test.ts`
- `tests/unit/request-intake-conversation.test.ts`
- `tests/unit/request-impact-analysis.test.ts`
- `tests/integration/request-impact-analysis.test.ts`

## 受け入れ条件

- [x] optional理由を索引と再構成で保持し、旧DTOの省略は不明として扱う。
- [x] 理由に応じて案内し、一律の初期解析やRequesterへのMap本文要求を避ける。
- [x] 元Commandによる結果検証、read-only、秘密・失効・cleanupを維持する。

## 検証

- [x] 関連Unit／Subprocess、型検査、Compile、差分確認。

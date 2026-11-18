# native-error-cp-unused-args-20261102 実行Summary

- Task: native-error-cp-unused-args-20261102
- Worker: slot-1
- Attempt: 3ab596fa-a700-472a-a43d-6096407a28e3
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-01T18:54:56.639Z

## 実行結果

未使用のフィールドラベル引数と、それを転送するだけの引数・インデックスを除去しました。入力読み取り、検証順序、エラーメッセージは維持しました。

## 変更Path

- src/control-server/analysis/incremental-analysis.ts
- src/control-server/analysis/change-set-draft.ts

## 検証

- ./node_modules/.bin/eslint src/control-server/analysis/incremental-analysis.ts src/control-server/analysis/change-set-draft.ts: 成功。警告・エラーなし。
- git diff --check: 成功。
- shasum -a 256 src/control-server/analysis/incremental-analysis.ts src/control-server/analysis/change-set-draft.ts: incremental-analysis.ts: 3b05aa01f5c2ab95429c686a960e0637a945fb0a0d8768becdf2ea2d976acc00; change-set-draft.ts: 38c8ef8ddd8c617eef7d202e9e54e6316494a55418be989c318147d39d6d4398

## Findings

- 報告（未検証）: 除去したラベルは文字列リテラルまたは数値インデックスを使うテンプレート文字列であり、副作用のため保持が必要な引数はありませんでした。
- 報告（未検証）: 対象の呼び出し元を再確認し、不要になった転送引数を除去しました。テストは契約に従い変更・実行していません。

## Follow-up

- Coordinator による指定の grouped unit tests と typechecks が必要です。

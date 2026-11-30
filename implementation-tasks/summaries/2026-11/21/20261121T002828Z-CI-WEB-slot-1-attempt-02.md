# CI-WEB 実行Summary

- Task: CI-WEB
- Worker: slot-1
- Attempt: 83437a7c-c0ff-45f7-a8ac-7129a1d1f8ad
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-21T00:28:28.718Z

## 実行結果

起点 5583733c9cd364f7ea29028c2b09e6de6e3f7992 から、通常・UIテストを package scripts に統一し、承認スコープ36件の重複実行を解消した。GitHub Actions は npm run check を使用する。

## 変更Path

- .github/workflows/ci.yml
- package.json
- tsconfig.test.json

## 検証

- npm run check: 成功。lint、型検査、通常テスト86件、UIテスト618件、Next build が完了。テストの失敗・スキップは0件。lint は既存の警告15件。
- git diff --check: 成功。初回に検出した CI ファイル末尾の空行を修正後、再実行して通過。
- 変更前後のテストケース名と出現回数の比較: 変更前740件、変更後704件。通常側から36件が減り、UI側の出現回数は一致。ケース名の集合に追加・欠落なし。同名の別ケースがあるため、名前の集合は双方700種類。

## Findings

- 報告（未検証）: 既存の dist-test は退避して保持した。

## Follow-up

- なし

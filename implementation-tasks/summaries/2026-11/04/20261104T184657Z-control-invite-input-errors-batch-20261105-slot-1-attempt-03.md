# control-invite-input-errors-batch-20261105 実行Summary

- Task: control-invite-input-errors-batch-20261105
- Worker: slot-1
- Attempt: e6370b45-680f-440f-bc7e-469c280cd0d8
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-04T18:46:57.218Z

## 実行結果

expectedVersion の通常の不正入力を例外に頼らない型付き結果へ変更し、parseInviteVersion の既存の throwing 契約と数値判定を共有しました。tokenHash の型付き結果と直接利用箇所を確認し、既存差分を保持しました。

## 変更Path

- src/control-server/invite/invite-contract.ts
- tests/unit/invite-repository.test.ts

## 検証

- 限定 tsconfig による対象8テストと依存コードのコンパイル、import 書換え、node --test: 成功。86件成功、失敗0、skip 0。Invite、acceptance、confirmation-code、route fake テストを同時実行。
- npm run typecheck:repository-remaining: 成功。
- 対象 Invite、confirmation-code、project invite route、および関連テストの npx --no-install eslint: 成功。
- git diff --check: 成功。
- npm run typecheck:control-plane-tests: 並行コンパイルの負荷を抑えるため中断。対象8テストと依存コードの限定コンパイルは成功。

## Findings

- 報告（未検証）: repository の parseInputOutcome、parsePersistedOutcome と InviteRepositoryError family は残っています。プロジェクト全体の Error 整理は完了していません。
- 報告（未検証）: 変更した判定と呼び出し元を確認し、置換後に不要となる旧経路はありませんでした。contract と既存テストへの局所変更であり、ファイル分割は行っていません。
- 報告（未検証）: 実DB、実環境での競合、ブラウザーは指定どおり未検証です。

## Follow-up

- 最終 grouped verification で実DB、競合、ブラウザーを検証してください。

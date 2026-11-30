# control-invite-lifecycle-native-errors-20261104 実行Summary

- Task: control-invite-lifecycle-native-errors-20261104
- Worker: slot-1
- Attempt: dc7c6fde-cd72-4302-bb6b-73769352e9d3
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-04T07:58:12.259Z

## 実行結果

入力検証の sentinel 例外を除去し、各 validator と preparer が入力不正を明示的に返すよう変更しました。既存の差分と直接テストを保持し、想定外の例外は固定エラーとして処理します。

## 変更Path

- src/control-server/invite/invite-lifecycle-input.ts

## 検証

- JITI_TSCONFIG_PATHS=true node --import ./node_modules/jiti/lib/jiti-register.mjs --test tests/unit/invite-lifecycle.test.ts tests/project-invites/awop-09-19-c16-invite-read.test.ts tests/invites/confirmation-code-route.test.ts tests/integration/awop-invite-production-composition.test.ts: 成功: 40 passed、4 skipped。skip は実 DB を必要とするケース。入力不正、予期しない getter・依存先の失敗、安全な HTTP mapping を含む。
- ./node_modules/.bin/tsc -p [local path omitted] --noEmit: 成功。一時設定は tsconfig.control-plane-tests.json を継承し、invite-lifecycle-input.ts、invite-lifecycle.ts、invite-lifecycle-mapping.ts、invite-production-composition.ts、project invite の collection/item route-implementation、token decline/confirmation-code route-implementation、invite-lifecycle unit test、project invite read test、confirmation-code route test、invite lifecycle integration の issue-and-revocation・runtime-and-token-read・acceptance-and-concurrency、および production-composition test を直接指定。これらの依存も型検査対象。
- ./node_modules/.bin/eslint src/control-server/invite/invite-lifecycle-input.ts: 成功。
- git diff --check -- src/control-server/invite/invite-lifecycle-input.ts src/control-server/invite/invite-lifecycle.ts src/control-server/invite/invite-lifecycle-mapping.ts 'src/app/api/projects/[projectId]/invites' 'src/app/api/invites/[token]/decline' 'src/app/api/invites/[token]/confirmation-code' src/auth/invite-production-composition.ts tests/unit/invite-lifecycle.test.ts tests/project-invites tests/invites tests/integration/awop-02-05-invite-lifecycle tests/integration/awop-invite-production-composition.test.ts: 成功。
- node --import ./node_modules/jiti/lib/jiti-register.mjs --test tests/unit/invite-lifecycle.test.ts tests/project-invites/awop-09-19-c16-invite-read.test.ts tests/invites/confirmation-code-route.test.ts tests/integration/awop-02-05-invite-lifecycle/issue-and-revocation.test.ts tests/integration/awop-02-05-invite-lifecycle/runtime-and-token-read.test.ts tests/integration/awop-02-05-invite-lifecycle/acceptance-and-concurrency.test.ts tests/integration/awop-invite-production-composition.test.ts: 失敗: alias 解決設定がなく4ファイルを読み込めず、1 passed、10 skipped。後続の JITI_TSCONFIG_PATHS=true による対象テストは成功。
- ./node_modules/.bin/tsc -p [local path omitted] --noEmit: 初回は一時設定から Node 型定義を解決できず失敗。typeRoots を明示した後の再実行は成功。

## Findings

- 報告（未検証）: failInput、createRawParser(invalid)、入力不正用の例外同一性判定、および InviteLifecycleError の対象範囲内の残存参照は検索で見つかりませんでした。
- 報告（未検証）: 変更ファイルは479行。入力検証と結果変換を同じファイルで追えるため分割せず、置換された旧 parser 型と sentinel 経路を除去しました。
- 報告（未検証）: 実 DB の競合と rollback、socket、browser、実メールは今回未検証です。先行レビュー指摘は独立検証まで open のままです。

## Follow-up

- 統合担当で linked finding の独立検証と、指定された実 DB・socket・browser・実メールの最終検証を実施してください。

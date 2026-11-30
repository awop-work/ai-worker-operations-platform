# native-error-cp-authz-contract-20261102 実行Summary

- Task: native-error-cp-authz-contract-20261102
- Worker: slot-1
- Attempt: 9e158917-a302-45f5-ab1c-bd20a6759e42
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T19:18:39.804Z

## 実行結果

指定された2ファイルの未使用エラーファクトリとthrow専用ヘルパーをnative Errorに置換した。既存の安全なメッセージ、検証順序、認可判定を維持した。依存不足により対象テストと型検査を完了できていない。

## 変更Path

- src/control-server/authorization/project-scope.ts
- src/control-server/authorization/role-permissions-contract.ts

## 検証

- shasum -a 256 src/control-server/authorization/project-scope.ts src/control-server/authorization/role-permissions-contract.ts: 変更前の両ハッシュが指定値と一致。
- npx eslint src/control-server/authorization/project-scope.ts src/control-server/authorization/role-permissions-contract.ts: 成功。
- git diff --check: 成功。
- node --import ./node_modules/jiti/lib/jiti-register.mjs --test tests/unit/project-scope.test.ts tests/unit/project-scope-browser.test.ts tests/unit/project-scope-runner.test.ts tests/unit/project-authorization.test.ts tests/unit/role-permission-mutation.test.ts: 失敗。ソース直接実行では既存の@/エイリアスを解決できず、5ファイルともテスト開始前に失敗。
- npm run typecheck:web:run: 失敗。@awop/protocolの公開サブパスを解決できず、多数の型エラーが発生。インストール済みパッケージにはexportsが参照するdist/common/index.jsとindex.d.tsが存在しない。
- npm run typecheck:control-plane-tests: 完了前に中断。
- npm run build:control-plane-tests: import alias toolのビルドは成功。テストのTypeScriptコンパイルは完了前に中断したため、コンパイル済みテストは未実行。

## Findings

- 報告（未検証）: 対象エラーの専用code、name、field、identity、ガードの参照は各対象ファイル内に限られる。Project Scopeのbrowser、runner、project-authorization、internal-api-authは例外を拒否または無効結果に変換する。
- 報告（未検証）: role-permission-mutationは入力例外を独自のmutationエラーに変換し、role-permission-repositoryは不正な保存レコードを独自のinvariantエラーに変換する。rolesルートの汎用code判定はROLE_PERMISSION_MUTATION_INPUT_INVALIDを対象とする。
- 報告（未検証）: PrincipalのWeakSetとfreeze検証、Project一致判定、管理者のsafety floorおよび拒否結果は変更していない。既存の認可テストは変更していない。
- 報告（未検証）: 変更後の不要な対象エラー識別子と旧ヘルパーは除去済み。2ファイルはそれぞれ421行、451行で、既存の責務内で削減する変更のため分割していない。
- 報告（未検証）: 実DB統合検証は依頼に従い実施していない。全体回帰も未実施。

## Follow-up

- 固定された@awop/protocol依存のビルド成果物を復旧した環境で対象テストと型検査を再実行し、coordinator側で隔離DB統合検証を実施してください。

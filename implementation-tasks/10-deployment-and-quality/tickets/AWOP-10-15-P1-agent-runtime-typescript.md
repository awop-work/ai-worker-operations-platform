# AWOP-10-15-P1: Agent協調Runtimeと関連TestのTypeScript移行

- 状態：DONE
- 優先度：P1
- 見積もり：2人日
- 親チケット：AWOP-10-15
- 対応範囲：`scripts/agents/`とAgent関連Unit Test
- 依存：AWOP-10-14

## 目的

Agent協調Runtimeの`.mjs`実装と関連Testをstrict TypeScriptへ移行し、Build後の実行でもRuntime隔離とTask状態遷移を維持する。

## 対象

- `scripts/agents/coordination-lib.mjs`
- `scripts/agents/coordination.mjs`
- `scripts/agents/launcher.mjs`
- `tests/unit/agent-coordination.test.mjs`
- `tests/unit/agent-terminal-launcher.test.mjs`
- 上記をBuildする専用`tsconfig`とSummary

## 対象外

- `package.json`の全体Script統合。これはP4で行う
- `implementation-tasks/runtime/`の実状態、既存Ticket、`README.md`、`EXECUTION_ORDER.md`
- Agent Protocolの仕様変更、実外部paneの起動、SecretやCredentialへのアクセス

## 受け入れ条件

- [x] 3つのAgent実装と2つの関連Testがstrict NodeNext TypeScriptでBuildできる
- [x] Build出力から`_dispatch`、`_accept`、`_request-changes`、`_cancel`、statusの既存動作を検証できる
- [x] `AWOP_RUNTIME_ROOT`のTest用一時Directoryが実Repositoryの`implementation-tasks/runtime`を削除・変更しない
- [x] コンパイル後の実行でもRepository root、Task JSON、Report JSONの解決先が`dist`内へ誤って移動しない
- [x] 旧`.mjs`を残した二重実装、生成物のGit追跡、Scope外変更を作らない

## 検証

- [x] 専用`tsconfig`の`tsc --noEmit`またはBuild
- [x] Build出力のAgent Unit Test
- [x] Agent Runtime isolationの否定系Test
- [x] 対象PathのESLintと`git diff --check`

## 実装メモ

Nodeの実験的TypeScript直接実行に依存しない。NodeNextの相対Importは`.js`を使い、Build後の`dist`から実行する。Repository rootはコンパイル出力の配置に依存しない方法で解決する。

## Coordinator Review

Worker-1の実差分、Report、Summaryを確認し、P1を受入した。`tsconfig.repository-agents.json`のstrict NodeNext型検査とBuild、Build出力のAgent Unit 16件、外部`AWOP_RUNTIME_ROOT`隔離、Task状態遷移、対象ESLint、`git diff --check`をCoordinatorが再実行して成功した。Reportの変更Pathはwrite_scope内で、生成物はGit未追跡だった。`package.json`の`agents`入口更新はP4へ引き継ぐ。

# AWOP-03-13-D2: Runnerの概要・詳細workspace

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 対応要件：AWOP-03-13
- 対応AC：該当なし
- 依存：AWOP-03-13-D0

## 目的

検査済み完全Command contextを安全な一時ファイルへ分割し、AIは概要と相対索引をread-onlyで参照する。最終Parser/replayは元Commandで行い、秘密・越境・失効・cleanupを検証する。

## Write Scope

- `src/runtime/cli-adapters/request-context-workspace.ts`
- `src/runtime/cli-adapters/conversation-path-boundary.ts`
- `tests/unit/conversation-path-boundary.test.ts`
- `src/runtime/cli-adapters/local-cli-adapter.ts`
- `src/runtime/cli-adapters/cli-adapter-contract.ts`
- `src/runtime/runner-conversation-production-host.ts`
- `src/runtime/request-intake-conversation.ts`
- `src/runtime/request-impact-analysis.ts`
- `tests/unit/request-context-workspace.test.ts`
- `tests/unit/request-intake-conversation.test.ts`
- `tests/unit/request-impact-analysis.test.ts`
- `tests/fixtures/request-intake-provider.ts`
- `tests/fixtures/request-context-reader.ts`
- `tests/fixtures/request-impact-analysis-provider.ts`
- `tests/integration/request-impact-analysis.test.ts`

## 受け入れ条件

- [x] 親Ticketの設計と該当ACを満たす。
- [x] 局所的な回帰・拒否Test、型検査、差分確認を行い、未確認境界を報告する。

## 検証

- [x] 対象Testと型検査。

関連151件、型検査、Compile、差分確認成功。未署名0.1.43の同梱本番Runtimeを使う7件も成功。両CLIの詳細読み取り、全Commandとの結果照合、秘密検査の先行、失効・停止・cleanupを確認した。公証・配布・インストール反映は親Ticketで利用者許可後に実施する。外部AIでの新しい会話は未実施。

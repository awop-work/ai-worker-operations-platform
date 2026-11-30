# operation-result-control-plane-20261103 実行Summary

- Task: operation-result-control-plane-20261103
- Worker: slot-1
- Attempt: 5fbce890-6656-4fdb-8848-6acd707081e6
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-03T03:34:13.798Z

## 実行結果

送信待ち後に元の準備済みコマンドを再認可・世代確認するよう修正し、IDを再生成しない回帰テストを追加しました。書き込み前の検証失敗後に修正済みResultを再送できない問題は未解決です。

## 変更Path

- src/control-server/request/supervisor/requester-runner-supervisor-dispatch.ts
- tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts

## 検証

- npm run typecheck:web:run: 指定Protocolビルドを配置した分離スナップショットで成功。
- npm run typecheck:repository-remaining: 分離スナップショットで成功。最初の並行実行は中断し、その後単独で再実行した。
- npm run build:control-plane-tests: 分離スナップショットで成功。対象テストを含むTypeScriptコンパイルとimport変換を実施。
- JITI_TSCONFIG_PATHS=false node --import ./node_modules/jiti/lib/jiti-register.mjs --test dist/control-plane-tests/tests/unit/awop-03-02-requester-runner-supervisor-contract.test.js dist/control-plane-tests/tests/unit/awop-03-03-D0-clarifying-schema-state-guard.test.js dist/control-plane-tests/tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.js: 35件中34件成功、1件失敗。不完全Draftを拒否した後、修正済みResultがACCEPTEDではなくREJECTEDになった。
- npx eslint src/control-server/request/supervisor/requester-runner-supervisor-contract.ts src/control-server/request/supervisor/requester-runner-supervisor-dispatch.ts src/control-server/request/supervisor/requester-runner-supervisor-result-ingress.ts tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts tests/integration/awop-04-12/stale-duplicate-workflow-faults.test.ts: 成功。
- git diff --check: 成功。

## Findings

- 報告（未検証）: 対象ファイルと指定Protocolソースの開始時ハッシュは指定値と一致した。既存差分にはcommandKind先頭のpayload構築とResult直列化が含まれており、関連ユニットケースは成功した。
- 報告（未検証）: 永続化ポートは書き込み前の入力検証失敗と、結果が不明なトランザクション失敗を呼び出し元に区別して公開していない。一律キャッシュを外すと重複保存の安全性を保証できないため、そのまま残した。
- 報告（未検証）: 既存の不整合なdigestを持つ送信中コマンドの安全な移行は確認できていない。また、送信・受理のMapはインスタンス内に限られ、再起動や複数インスタンス間の重複防止を保証しない。
- 報告（未検証）: 既存のsupervisorカスタムエラー群の別途必須リファクタリングは未対応。
- 報告（未検証）: ソースを直接実行するテスト試行は既存の@/ aliasを解決できず失敗した。その後、コンパイルとimport変換を経由して対象テストを実行した。
- 報告（未検証）: 実DB統合テストとリポジトリ間IPC検証は実行していない。

## Follow-up

- 書き込み前の検証失敗を安全に識別するため、repositoryの公開契約と実装を変更できるwrite scopeを追加し、修正済みResultの再送と不明な永続化結果の両方を検証する。
- 最終バッチで専用PostgreSQL統合テストとProtocol・Runnerを含むIPC検証を実行し、既存in-flightコマンドと複数インスタンス運用の安全性を確認する。

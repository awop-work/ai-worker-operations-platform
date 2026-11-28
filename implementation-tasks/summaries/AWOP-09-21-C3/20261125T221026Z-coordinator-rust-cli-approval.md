# AWOP-09-21-C3 実行Summary

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `control-plane`
- Updated At: 2026-11-25T22:10:26Z

## 実行結果

CLIからの Contract 承認・却下を既存のID導出、操作受付、監査と同じ形式で永続化する。承認対象の現在Version、承認者および Runner Session を照合する。

## 変更Path

- `crates/awop-control-plane/src/request_cli_approval.rs`

## 検証

- 入力・ID導出を含むライブラリ71件とDB不要HTTPテスト3件が成功した。

## Follow-up

- 承認された計画の適用と同じ操作IDのDB再送照合が残る。

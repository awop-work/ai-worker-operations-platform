# Task実行Summary

Summaryは実行結果と引継ぎの記録であり、要件・ADR・正式Ticketを上書きしない。Ticket完了はCoordinatorが実差分・AC・検証Evidenceから判断する。

## 共通基盤の実行記録

共通起動基盤は、タスクの実行終了時に次の形式で永続Summaryを保存する。時刻はUTCであり、Attempt番号は同一タスク内で増加する。旧記録も保持する。

```text
implementation-tasks/summaries/<AWOP-ID>/<YYYYMMDDTHHMMSSZ>-<worker-id>-attempt-<NN>.md
```

共通基盤の新規記録でもWorker（slot）、Attempt、Outcome、Execution Repository、更新時刻、実行結果、変更Path、検証、Findings、Follow-upを記録する。Workerのcompleted／partial／blockedやHostのexec_errorは実行結果であり、正式Ticketの状態と同一視しない。

現在の実行基盤は[Agent作業規約](../../AGENTS.md)を参照する。旧実装のReport schemaや回収Commandを新しい実行へ要求しない。

## 手動の引継ぎ

Hostを使わない調査・レビュー等で長期記録が必要な場合は、担当者が[_TEMPLATE.md](./_TEMPLATE.md)を使う。これは手動記録用であり、自動記録では共通基盤が同じ見出しで生成する。実際のAWOP IDがない局所作業に擬似Ticketを作らない。

一つの実行記録を複数人で共同編集しない。引渡し後の訂正は新しい時刻のSummaryから元記録を参照する。過去の形式のSummaryを一括書換えしない。

## 記載と確認

変更PathはExecution Repository相対にする。別RepositoryのEvidenceはRepository名、Commit／PR、対象Pathを識別できる形にする。Findingsには事実・仮定・未確認・Riskを区別し、Follow-upには必要Scopeと次のActionを書く。

検証は実行Command、pass／fail／skip／未実行と理由を要約する。Raw Log、完全Diff、Credential、Token、秘密環境値、接続URL、ローカル絶対Pathを転載しない。

Coordinatorは対象Ticketの最新記録と、その前提・未解決事項に関係する過去記録を確認する。無関係な全Summaryの読込を毎回要求しない。

正式Ticketのない局所作業は、summaries直下へtask IDを含むファイル名で保存する。共通基盤の内部状態・診断情報と、ここに保存する要約は区別する。自動記録の保存失敗時は内部状態の `project_log_error` を確認する。

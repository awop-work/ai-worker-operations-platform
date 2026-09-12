# Task実行Summary

Summaryは実行結果と引継ぎの記録であり、要件・ADR・正式Ticketを上書きしない。Ticket完了はCoordinatorが実差分・AC・検証Evidenceから判断する。

## Host経由の実行

WorkerはHostのstructured output schemaで結果を返し、`summary_ref` を空文字にする。Worker HostがReport artifactを保存し、Coordinatorの `_collect` が永続Summaryを生成して参照先をReportへ埋める。Workerは仕様RepositoryへSummaryを書かない。

生成先は次の形式で、時刻はUTCとする。

```text
implementation-tasks/summaries/<AWOP-ID>/<YYYYMMDDTHHMMSSZ>-<worker-id>-attempt-<NN>.md
```

形式の正本は [coordination.ts](../../scripts/agents/coordination.ts) の `materializeTaskSummary()`。Worker、Attempt、Outcome、Execution Repository、更新時刻、実行結果、変更Path、検証、Findings、Follow-upを記録する。

Outcomeは[Coordinationの定義](../../.agents/coordination/README.md#reportとattempt)に従う。Workerのcompleted／partial／blockedに加え、Hostのexec_errorも引継ぎ対象となる。いずれも正式Ticketの状態と同一視しない。

## 手動の引継ぎ

Hostを使わない調査・レビュー等で長期記録が必要な場合は、担当者が[_TEMPLATE.md](./_TEMPLATE.md)を使う。これは手動記録用であり、Hostの出力schemaではない。実際のAWOP IDがない局所作業に擬似Ticketを作らない。

一つの実行記録を複数人で共同編集しない。引渡し後の訂正は新しい時刻のSummaryから元記録を参照する。過去の形式のSummaryを一括書換えしない。

## 記載と確認

変更PathはExecution Repository相対にする。別RepositoryのEvidenceはRepository名、Commit／PR、対象Pathを識別できる形にする。Findingsには事実・仮定・未確認・Riskを区別し、Follow-upには必要Scopeと次のActionを書く。

検証は実行Command、pass／fail／skip／未実行と理由を要約する。Raw Log、完全Diff、Credential、Token、秘密環境値、接続URL、ローカル絶対Pathを転載しない。

Coordinatorは対象Ticketの最新記録と、その前提・未解決事項に関係する過去記録を確認する。無関係な全Summaryの読込を毎回要求しない。

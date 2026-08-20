# Agent作業規約

このRepositoryで複数Agentが作業する場合は、要件、チケット、実行順に加えて、関連するTask Summaryを引き継ぎ情報として使う。

## 作業開始前

1. 対応する`requirements/`、`implementation-tasks/`のチケット、`implementation-tasks/EXECUTION_ORDER.md`を読む。
2. 依存TaskのSummaryを`implementation-tasks/summaries/`から確認する。
3. 既存の作業ツリーを確認し、他Agentの変更を削除または上書きしない。
4. 同じファイルを複数Agentが変更する可能性がある場合は、Coordinatorへ分割または担当範囲の調整を依頼する。

要件、チケット、決定記録が正本であり、Summaryだけを根拠に仕様を変更しない。

## Task Summary

Workerは担当した実行単位を終了、部分完了、または中断するときに、`implementation-tasks/summaries/README.md`の規約とTemplateに従ってSummaryを一つ作る。

- 保存先は`implementation-tasks/summaries/<AWOP-ID>/<UTC時刻>-<agent-id>.md`とする。
- 一つのSummaryは一つのAgentだけが所有する。引き渡し後は原則変更せず、訂正は新しいSummaryで行う。
- 実行結果、変更ファイル、検証結果、確定事項、仮定、未確認事項、Blocker、次のActionを簡潔に記録する。
- 変更ファイルとEvidenceはRepository相対Pathで記載する。
- Secret、Credential、Token、`.env*`の値、Raw Log、完全なDiff、ローカル絶対Pathを記載しない。
- Secretの疑いがある値は転載や伏字化をせず、項目名と検出した事実だけをCoordinatorへ伝える。

## WorkerとCoordinator

Workerは明示的に担当した実装と自分のSummaryだけを変更し、チケット状態、`implementation-tasks/README.md`、`implementation-tasks/EXECUTION_ORDER.md`は更新しない。

CoordinatorはWorkerのSummaryと実際の差分、検証結果を確認してから統合する。チケットを`DONE`へ変更できるのは、受け入れ条件を満たしたことを確認した後だけである。`completed`のSummaryがあっても、それだけでチケット完了とはみなさない。

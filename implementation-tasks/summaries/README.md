# Task実行Summary

Summaryは実行結果と引継ぎの記録であり、要件・ADR・正式Ticketを上書きしない。Ticket完了はCoordinatorが実差分・AC・検証Evidenceから判断する。

## 保存先

- Ticketの記録は `tickets/<章>/<Ticket ID>/` に置く。章には正式Ticketのディレクトリ名を使う。たとえば親Ticketの [AWOP-04-13](./tickets/04-workflow/AWOP-04-13/) と子Ticketの [AWOP-04-13-C2](./tickets/04-workflow/AWOP-04-13-C2/) は、どちらも `tickets/04-workflow/` の直下に並ぶ。
- 正式Ticketがない作業の記録は、UTCの日付で `YYYY-MM/DD/` に置く。ファイル名に日付と作業IDを含める。[2026年10月](./2026-10/)、[2026年11月](./2026-11/)、[2026年12月](./2026-12/)
- 過去の運用・調査で使った章番号のない作業別フォルダは [legacy/](./legacy/) にある。
- 旧形式の共通起動基盤が直下に保存した記録を整理するときは、ファイル名を保って所定の保存先へ移し、参照先を更新する。過去の実行状態に旧パスが表示された場合は、Ticket IDまたはファイル名の日付から移動先を探せる。

## 共通基盤の実行記録

共通起動基盤は、タスクの実行が終わるたびにSummaryを1ファイル保存する。ファイル名の時刻はUTCで、Attempt番号は同一タスク内で増加する。

AWOPの `logging.layout` に `awop_chapters` を設定すると、共通起動基盤は次の保存先を使う。Ticket IDの形式に合い、対応する章がある作業は章別に保存する。それ以外の作業はUTCの日付別に保存する。

```text
implementation-tasks/summaries/
  tickets/<章>/<Ticket ID>/<UTC時刻>-<slot>-attempt-<番号>.md
  YYYY-MM/DD/<UTC時刻>-<作業ID>-<slot>-attempt-<番号>.md
```

Worker（slot）、Attempt、Outcome、Execution Repository、更新時刻、実行結果、変更Path、検証、Findings、Follow-upを記録する。Workerの `completed`、`partial`、`blocked` やHostの `exec_error` は、個々の実行の結果を表す。

現在の実行基盤は[Agent作業規約](../../AGENTS.md)を参照する。旧実装のReport schemaや回収Commandを新しい実行へ要求しない。

## 手動の引継ぎ

Hostを使わない調査やレビューで引継ぎが必要になったら、担当者が [_TEMPLATE.md](./_TEMPLATE.md) を使って記録する。正式TicketがあるときはTicket IDを使い、それ以外は作業内容を識別できるIDを使う。保存先は上記の規則に従う。

一つの実行記録を複数人で共同編集しない。引渡し後の訂正は新しい時刻のSummaryから元記録を参照する。過去の形式のSummaryを一括書換えしない。

## 記載と確認

変更PathはExecution Repository相対にする。別RepositoryのEvidenceはRepository名、Commit／PR、対象Pathを識別できる形にする。Findingsには事実・仮定・未確認・Riskを区別し、Follow-upには必要Scopeと次のActionを書く。

検証は実行Command、pass／fail／skip／未実行と理由を要約する。Raw Log、完全Diff、Credential、Token、秘密環境値、接続URL、ローカル絶対Pathを転載しない。

引継ぎ・retryでは、対象Attemptの `project_log_ref` があればそのファイルを開く。参照がない場合や移動済みの場合は、上の保存規則に沿ってTicket ID・作業ID・日付から候補のファイル名を絞る。

Coordinatorは対象Ticketの最新記録を確認する。検証結果なら「検証」、未解決事項なら「Findings」「Follow-up」から読み、判断に必要な節と関連する過去記録をたどる。複数Ticketにまたがる調査では、関係する章や期間に絞って本文を検索する。

共通基盤の内部状態・診断情報と、ここに保存する要約は区別する。自動記録の保存失敗時は内部状態の `project_log_error` を確認する。

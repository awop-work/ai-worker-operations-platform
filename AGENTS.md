# Agent作業規約

このRepositoryで複数Agentが作業する場合は、要件、チケット、実行順に加えて、関連するTask Summaryを引き継ぎ情報として使う。

## 作業開始前

1. 対応する`requirements/`、`implementation-tasks/`のチケット、`implementation-tasks/EXECUTION_ORDER.md`を読む。
2. 依存TaskのSummaryを`implementation-tasks/summaries/`から確認する。
3. 既存の作業ツリーを確認し、他Agentの変更を削除または上書きしない。
4. 同じファイルを複数Agentが変更する可能性がある場合は、Coordinatorへ分割または担当範囲の調整を依頼する。

要件、チケット、決定記録が正本であり、Summaryだけを根拠に仕様を変更しない。

## ValidationとPR CI

1. Workerは子Ticketごとに、そのTicketの変更とAcceptance Criteriaへ直接対応する局所Validationを実行する。対象Test、対象Typecheck、対象Lint、必要なDB／Migration確認、`git diff --check`を優先し、`npm run check`、Repository全体`npm test`、全体BuildをD0〜D3などの各子Ticketで機械的に繰り返さない。
2. 正式Ticketの`検証`にRepository全体Commandが一般回帰項目として残っていても、そのCommand自体がTicketのAcceptance Criteriaでなければ、Workerは局所的な同等確認を実行し、Repository全体回帰をIntegration Gate／PR CIへdeferしたことをSummaryへ記録する。このdeferだけを理由にTicketを未完了扱いにしない。
3. PRを作成する前に、対象Branchの最終Snapshotで局所Validationと`git diff --check`が成功していることを確認する。PR CIがLint、Typecheck、Test、Buildを同じSnapshotへ実行する場合は、通常はGitHub CIをRepository全体Full Checkの正本とし、同じ`npm run check`をPR前にローカルで重複実行しない。
4. CIで確認できないLocal-only Gate、またはRepository全体Command自体が成果物であるCI／Test hardening Ticketなどでは、必要なFull CheckをCoordinatorが最終Snapshotで一度だけ実行する。Snapshotが変わらない限り、子Ticket受入、PR準備、Review修正の各段階で同じFull Checkを繰り返さない。
5. PR CIのいずれかが失敗した場合はMerge可能とせず、対象変更または環境の原因を切り分ける。失敗Pathを所有するTicketが特定できる場合はそのTicketへ、統合時だけ発生する場合は明示的なIntegration Follow-upへ戻す。全Workerへ同じFull Checkを再実行させない。
6. PR Headを変更した場合は、変更後のHeadに対するGitHub CIを再確認する。ローカルの成功済みFull Checkは、関連するSnapshotが変わった場合またはCIで代替できないGateがある場合だけ再実行する。

詳細な責務分離は`.agents/skills/awop-ticket-delivery/references/validation-ownership.md`を正本とする。

## コーディング規約

1. 未公開の開発環境では、内部API、Schema、設定、古い呼び出しに対する後方互換のための処理を残さない。変更時は呼び出し側、Test、Fixture、文書も更新し、使わなくなったCode、設定、Feature Flag、依存Packageを同じ変更で削除する。DataやGit履歴を破壊する変更は、この方針だけを根拠に実行せず、対象と移行方法を確認する。
2. 要件と受け入れ条件を完全に満たす方法のうち、Code、依存関係、抽象化、運用手順が最も少ない実装を選ぶ。将来使うかもしれない機能や拡張点を先に作らない。
3. 機能は、入力、Domain処理、永続化、出力、Testがつながる小さな単位で実装する。利用経路につながらないLayerだけを先に増やさず、各段階で端から端まで動く状態を保つ。
4. Componentは責務、Dataの所有者、副作用、信頼境界に基づいて分け、凝集度を高く、結合度を低く保つ。責務が同じCodeを形式的に細分化したり、利用箇所が一つしかない抽象化を理由なく追加したりしない。
5. 複雑さ、障害の可能性、Security Riskを自前実装より明確に減らせる場合は、保守状況、利用実績、License、APIの適合性を確認し、信頼できるLibraryの採用を検討する。小さな処理のためだけに依存Packageを増やさない。
6. 実装やPackageを追加する前に、標準機能、既存の依存関係、共有Moduleで要件を満たせないか確認する。既存機能で足りる場合は再利用し、新しい依存は直接利用する最小限のものだけを追加する。
7. Architectureを決めるときは、責務境界、信頼境界、Data所有権、障害範囲、変更容易性を長期的に評価する。重要な決定はADRへ残し、不変条件を迂回する場当たり的な実装は行わない。現在の要件を単純な構成で満たし続けられる境界を選び、将来予測だけに基づく機能は追加しない。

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

- IssueまたはIssueに紐づくPRの修正では、発生元のHead Branchを作業対象として特定し、原則としてそのBranchへCommit・Pushする。発生元Branchが不明、保護対象、または競合している場合は、別Branchへ変更を保持する前にCoordinatorへ確認する。

CoordinatorはWorkerのSummaryと実際の差分、検証結果を確認してから統合する。チケットを`DONE`へ変更できるのは、受け入れ条件を満たしたことを確認した後だけである。`completed`のSummaryがあっても、それだけでチケット完了とはみなさない。

通常の子Ticketでは局所Validation成功を受入Evidenceとし、Repository全体Full Checkの未実行だけをDONE Blockerにしない。Repository全体回帰はGroup統合Snapshot／PR CIで確認する。

## 開発用4-Agent Coordination

司令塔1とTask実行者3で並列開発するときは、`.agents/coordination/README.md`のProtocolを使う。この仕組みは開発環境専用であり、製品の`requirements/`や本番Task/Execution仕様には含めない。

- Agent IDは`coordinator`、`worker-1`、`worker-2`、`worker-3`の4つだけとする。
- 正式Ticket markdownを実装実行単位とし、同内容の内部Task JSONを作らない。
- Ticket statusは`BACKLOG / READY / IN_PROGRESS / BLOCKED / DONE / CANCELED`だけを使い、Project進捗の唯一の正本とする。
- WorkerはCoordinatorが割り当てた正式Ticketだけを実行し、Worker同士で直接作業を依頼しない。
- 一つのWorkerはActive Ticket attemptを一つだけ持つ。
- `IN_PROGRESS`または`BLOCKED` Ticket同士で`Write Scope`を重複させない。Scope追加が必要ならCoordinatorへ返す。
- Worker outcomeの`completed / partial / blocked`とHost outcomeの`exec_error`はTicket statusとは別のattempt結果として扱う。
- `partial`、`exec_error`、Test失敗、Review指摘だけではTicketを`BLOCKED`にしない。
- Workerが`blocked`を返しても、Coordinatorが外部/先行条件待ちと確認するまでTicketは`IN_PROGRESS`のままとする。
- reasoning effortはTicket内容から単一classifierで`low / medium / high / max`を選ぶ。Risk Level、Complexity Level、routing versionを別管理しない。
- WorkerのReport後も、Coordinatorが差分、AC、局所Validationを確認してTicket状態を決める。Repository全体回帰はGroup統合Snapshot／PR CIで確認する。
- `implementation-tasks/runtime`はWorker割当とattempt outcomeのローカル一時状態でありGitへ追加しない。恒久的な進捗は正式Ticket、引き継ぎは既存Task Summaryへ残す。

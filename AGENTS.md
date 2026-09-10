# Agent作業規約

このRepositoryは、AWOPの要件、Architecture、ADR、実装計画、実装Taskを管理する仕様Repositoryである。Application Runtime Source、Prisma、Server / Runner / WebのBuild・Test・Release Pipelineは各所有Repositoryで管理し、このRepositoryへ戻さない。

このRepositoryで複数Agentが作業する場合は、要件、チケット、実行順に加えて、関連するTask Summaryを引き継ぎ情報として使う。

## 作業開始前

1. 対応する`requirements/`、`implementation-tasks/`のチケット、`implementation-tasks/EXECUTION_ORDER.md`を読む。
2. 依存TaskのSummaryを`implementation-tasks/summaries/`から確認する。
3. 既存の作業ツリーを確認し、他Agentの変更を削除または上書きしない。
4. 同じファイルを複数Agentが変更する可能性がある場合は、Coordinatorへ分割または担当範囲の調整を依頼する。

要件、チケット、決定記録が正本であり、Summaryだけを根拠に仕様を変更しない。

Application実装を変更するTaskでは、責務に応じて`awop-control-plane`、`awop-web`、`awop-runner`、`awop-protocol`の対象Repositoryを作業先とし、この仕様Repositoryには要件・設計・計画上必要な変更だけを入れる。

## ValidationとPR確認

1. この仕様Repositoryの変更では、対象要件、ADR、Architecture、実装Task、Summary間の整合性を局所Validationの中心とする。Requirement ID、参照Path、リンク、状態、依存順、用語、受け入れ条件の不一致がないか確認する。
2. PR作成前に対象Branchの最終Snapshotで`git diff --check`を実行し、変更したMarkdown・設定・参照関係を確認する。Application RuntimeのLint、Typecheck、Unit Test、Build、DB／Migration確認はこのRepositoryのValidation項目にしない。
3. Application実装を変更した場合のFull Checkは、その実装を所有するRepositoryのPR CIを正本とする。この仕様Repository側のTask完了判定では、対象Application PRとそのValidation Evidenceを参照し、同じRuntime SourceやCIを複製しない。
4. このRepositoryのPR CIまたはDocumentation検査が存在する場合は、PR Headを変更した後にそのHeadに対する結果を再確認する。CIが失敗した場合はMerge可能とせず、仕様変更または検査環境の原因を切り分ける。
5. Runtime RepositoryのCI失敗をこの仕様Repository内の回避実装で解消しない。必要な修正は対象Runtime RepositoryのPRへ行い、仕様・要件・計画の変更が必要な場合だけこのRepositoryへ反映する。

詳細な責務分離は`.agents/skills/awop-ticket-delivery/references/validation-ownership.md`を正本とする。ただしApplication Runtimeに関するValidation Commandは、物理Repository分離後は各所有Repositoryで実行する。

## 変更規約

1. 未公開の開発環境では、内部API、Schema、設定、古い呼び出しに対する後方互換のための処理を残さない。変更時は呼び出し側、Test、Fixture、文書も更新し、使わなくなったCode、設定、Feature Flag、依存Packageを同じ変更で削除する。DataやGit履歴を破壊する変更は、この方針だけを根拠に実行せず、対象と移行方法を確認する。
2. 要件と受け入れ条件を完全に満たす方法のうち、Code、依存関係、抽象化、運用手順が最も少ない実装を選ぶ。将来使うかもしれない機能や拡張点を先に作らない。
3. 機能は、入力、Domain処理、永続化、出力、Testがつながる小さな単位で実装する。利用経路につながらないLayerだけを先に増やさず、各段階で端から端まで動く状態を保つ。
4. Componentは責務、Dataの所有者、副作用、信頼境界に基づいて分け、凝集度を高く、結合度を低く保つ。責務が同じCodeを形式的に細分化したり、利用箇所が一つしかない抽象化を理由なく追加したりしない。
5. 複雑さ、障害の可能性、Security Riskを自前実装より明確に減らせる場合は、保守状況、利用実績、License、APIの適合性を確認し、信頼できるLibraryの採用を検討する。小さな処理のためだけに依存Packageを増やさない。
6. 実装やPackageを追加する前に、標準機能、既存の依存関係、共有Moduleで要件を満たせないか確認する。既存機能で足りる場合は再利用し、新しい依存は直接利用する最小限のものだけを追加する。
7. Architectureを決めるときは、責務境界、信頼境界、Data所有権、障害範囲、変更容易性を長期的に評価する。重要な決定はADRへ残し、不変条件を迂回する場当たり的な実装は行わない。現在の要件を単純な構成で満たし続けられる境界を選び、将来予測だけに基づく機能は追加しない。

上記のApplication実装規約は、実装方針・受け入れ条件・レビュー観点を定義する際にも適用する。実際のRuntime Source変更は必ず対象の所有Repositoryで行う。

## Task Summary

Workerは担当した実行単位を終了、部分完了、または中断するときに、`implementation-tasks/summaries/README.md`の規約とTemplateに従ってSummaryを一つ作る。

- 保存先は`implementation-tasks/summaries/<AWOP-ID>/<UTC時刻>-<agent-id>.md`とする。
- 一つのSummaryは一つのAgentだけが所有する。引き渡し後は原則変更せず、訂正は新しいSummaryで行う。
- 実行結果、変更ファイル、検証結果、確定事項、仮定、未確認事項、Blocker、次のActionを簡潔に記録する。
- 変更ファイルとEvidenceはRepository相対Pathで記載する。別RepositoryのEvidenceはRepository名とCommit / PRを識別できる形で参照する。
- Secret、Credential、Token、`.env*`の値、Raw Log、完全なDiff、ローカル絶対Pathを記載しない。
- Secretの疑いがある値は転載や伏字化をせず、項目名と検出した事実だけをCoordinatorへ伝える。

## WorkerとCoordinator

Workerは明示的に担当した実装と自分のSummaryだけを変更し、チケット状態、`implementation-tasks/README.md`、`implementation-tasks/EXECUTION_ORDER.md`は更新しない。

- IssueまたはIssueに紐づくPRの修正では、発生元のHead Branchを作業対象として特定し、原則としてそのBranchへCommit・Pushする。発生元Branchが不明、保護対象、または競合している場合は、別Branchへ変更を保持する前にCoordinatorへ確認する。
- Application Runtime Sourceの修正は、この仕様Repositoryではなく該当する所有RepositoryのBranch / PRで行う。

CoordinatorはWorkerのSummaryと実際の差分、検証結果を確認してから統合する。チケットを`DONE`へ変更できるのは、受け入れ条件を満たしたことを確認した後だけである。`completed`のSummaryがあっても、それだけでチケット完了とはみなさない。

通常の子Ticketでは局所Validation成功を受入Evidenceとする。Application Repository全体の回帰が必要なTaskでは、対象Application RepositoryのGroup統合Snapshot／PR CIを確認し、この仕様Repositoryで同じFull Checkを重複実行しない。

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
- WorkerのReport後も、Coordinatorが差分、AC、局所Validationを確認してTicket状態を決める。Application Repository全体回帰は対象RepositoryのGroup統合Snapshot／PR CIで確認する。
- `implementation-tasks/runtime`はWorker割当とattempt outcomeのローカル一時状態でありGitへ追加しない。恒久的な進捗は正式Ticket、引き継ぎは既存Task Summaryへ残す。

## 物理Repository分離後のAgent Dispatch

`npm run agents -- start`のCoordinatorはこの仕様Repositoryに残す。Application Runtime TicketのWorker実行CWDは所有Repositoryの専用Worktreeとし、`awop-control-plane`、`awop-web`、`awop-runner`、`awop-protocol`のSourceをこのRepositoryへ複製して実装しない。所有先が一意に決まらないTicketはfail-closedで停止し、CoordinatorがRepository単位へ分割するか明示Routeする。

Workerは実行先Repositoryの差分と局所Validationだけを返し、正式Ticketと要件は読み取り専用とする。Task SummaryとTicket状態はCoordinatorがこの仕様Repositoryで管理する。Runtime RepositoryのFull CheckとPRは各所有Repositoryを正本とする。

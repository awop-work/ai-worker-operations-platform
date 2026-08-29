# Agent作業規約

このRepositoryで複数Agentが作業する場合は、要件、チケット、実行順に加えて、関連するTask Summaryを引き継ぎ情報として使う。

## 作業開始前

1. 対応する`requirements/`、`implementation-tasks/`のチケット、`implementation-tasks/EXECUTION_ORDER.md`を読む。
2. 依存TaskのSummaryを`implementation-tasks/summaries/`から確認する。
3. 既存の作業ツリーを確認し、他Agentの変更を削除または上書きしない。
4. 同じファイルを複数Agentが変更する可能性がある場合は、Coordinatorへ分割または担当範囲の調整を依頼する。

要件、チケット、決定記録が正本であり、Summaryだけを根拠に仕様を変更しない。

## PR作成前のCIチェック

1. PRを作成する前に、対象Branchの最新Commitで、`.nvmrc`がある場合は指定Versionを使って`npm run check`と`git diff --check`を実行する。`npm run check`にはFile Size、Lint、Typecheck、Test、Decision Check、Web Buildを含む。
2. いずれかのCheckが失敗した場合はPRを作成せず、対象変更または環境の原因を切り分けてから対応する。Baselineまたは環境依存の失敗と判定して進める場合も、失敗内容、根拠、未確認事項をSummaryへ記録し、Coordinatorの確認を得る。
3. Local Checkの成功はGitHub CIの代替ではない。PR作成後にHeadを変更した場合は、変更後のCommitでも同じCheckを再実行する。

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

## 開発用4-Agent Coordination

司令塔1と論理Worker slot 3で並列開発するときは、`.agents/coordination/README.md`のProtocolを使う。この仕組みは開発環境専用であり、製品の`requirements/`や本番Task/Execution仕様には含めない。

- SchedulableなAgent IDは`coordinator`、`worker-1`、`worker-2`、`worker-3`の4つだけとする。
- WorkerはCoordinatorが`implementation-tasks/runtime`へDispatchしたTaskだけを実行し、Worker同士で直接Taskを依頼しない。
- 一つのWorkerはActive Taskを一つだけ持つ。
- 未完了の実装Task同士で`write_scope`を重複させない。Scope追加が必要ならCoordinatorへ返す。
- `explore`、`review`、`verify` Taskは読み取り専用とする。
- WorkerのReport後も、Coordinatorが`ACCEPTED`または`CANCELED`にするまで当該`write_scope`を予約済みとして扱う。
- Execution engineはClassicの固定Worker host + `codex exec`、または明示的に起動したNative Subagents pilotを使う。
- Native modeでもNative Agent thread IDを追加Worker IDとして扱わず、Taskごとの一時executionを論理`worker-1`〜`worker-3`へ対応付ける。
- Native modeでは`fork_turns="none"`を必須とし、Coordinatorが`_native-prepare`で確定したmodel、reasoning effort、Task messageを使用する。
- Task executionからさらにWorker/Sub-Agentを生成しない。
- Native SubagentはAWOP lifecycle commandを直接実行せず、structured resultをCoordinator側Adapterへ返す。
- Native executionが失敗した場合は、実差分を確認し、安全に継続できる場合だけ同じTask attemptを`_native-fallback`でClassic `codex exec`へ継続する。
- `implementation-tasks/runtime`はローカル一時状態でありGitへ追加しない。恒久的な引き継ぎは既存のTask Summaryへ残す。

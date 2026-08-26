# Worker実行とCoordination

このReferenceは、AWOPの既存`.agents/coordination` ProtocolへTicket Groupを接続するときに読む。Protocolは製品仕様ではなく、ローカル開発用のTask／Report管理である。

## Dispatch前

Coordinatorは、親子分解、依存、Wave、Group Branch／統合先、各Workerの`write_scope`を確定してからTask JSONを作る。Taskには少なくとも次を具体的に書く。

- `mode`: `explore`、`implement`、`review`、`verify`
- 一つの`goal`と観測可能なAcceptance Criteria
- `read_scope`、`write_scope`、依存Task、Branch／Base commit
- 新しいRuntime Fieldは追加せず、既存Taskの`context`へGroup、Integration target、Group Branch、Base commit、Worktreeの実値を明示する。Workerはその対応をReportの`findings`とSummaryへ引き継ぐ。
- 対象外、外部接続の承認条件、Validation、Report／Summaryの要求
- implement Taskの`parent_ticket`は正式TicketのCanonical AWOP ID（`AWOP-...`）でなければならない。正式IDがない場合はDispatchせず、擬似AWOP Summary IDを作らず、Coordinatorへ追加判断を返す。

`explore`、`review`、`verify`はRepository変更禁止、`implement`は予約Scope内だけを変更する。Task間のScopeを広げる必要があれば、Workerは自分で修正せず`followup_requests`へ返す。

## Workerのライフサイクル

Workerは一度に一つのActive Taskだけを持つ。通知後、次を確認する。

```sh
npm run agents -- status
npm run agents -- _begin worker-1
```

実際には固定された自分のAgent IDを使う。Taskが`ASSIGNED`なら`_begin`し、再起動後に`IN_PROGRESS`なら再度開始しない。Task JSONのGoal、Acceptance、Constraintsを正本として実行し、Worker同士で直接依頼しない。

Workerは完了、部分完了、Blockのいずれでも、次を分けてReportする。

- 実際に変更したRepository相対Path（非実装Taskは空配列）
- 実行したValidationと結果、未実行理由
- 事実、Risk、未確認事項、追加Scopeの要求
- 恒久的なSummaryのRepository相対Path

Report後も、Coordinatorが`ACCEPTED`または`CANCELED`にするまでScope予約を解放したとみなさない。

## Coordinatorの確認

CoordinatorはReportだけで受入せず、次を実際のRepository状態と照合する。

1. Task／Ticket／ADR／要件との一致
2. 実差分と`write_scope`、Branch／Worktree、Base commitの一致
3. Acceptance Criteria、依存Task、Summary／Ticket状態の確認
4. 対象Test、Lint、Typecheck、Build、`git diff --check`の結果
5. Conflict、unmerged path、想定外の外部変更、未解決Gateの有無

確認結果に応じてTaskを`ACCEPTED`、`CHANGES_REQUESTED`、`CANCELED`へ更新する。親Ticketの`DONE`、Wave完了、Remote統合完了はCoordinatorが正式Evidenceを確認した後だけにする。

## Waveと依存

- 依存Taskが`ACCEPTED`になる前に後続TaskをDispatchしない。Wave開始は`implementation-tasks/EXECUTION_ORDER.md`の明示依存と先行Gate、およびTicket本文の依存に従う。
- 無関係な前Waveの未完了だけでは次Waveを停止する根拠にしない。`EXECUTION_ORDER.md`と既存Coordination文書の運用Gateが矛盾する場合は、Workerが推測で優先順位を決めず、Coordinatorへ整合確認を返す。
- 同一Wave内でも、依存、非重複Scope、Groupの統合順が満たされるものだけ並行化する。
- Worker Report、Summary、テスト成功だけではWave完了にならない。正式Ticket状態、Evidence、`EXECUTION_ORDER.md`反映をCoordinatorが確認する。

## Wave末尾の品質レビュー

対象Waveの正式Ticketがすべて受入可能になった後、CoordinatorはそのWaveの完了判定前に、統合済みのGroup Branchまたは記録済みの統合Snapshotを対象として、変更の構造を読み取り専用でレビューする。対象Waveに未完了Ticketが残る間はこのTaskをDispatchしない。依存のない後続Waveは、正式な依存とGateを満たす範囲でこのレビューを待たずに開始できる。

レビューでは、少なくとも次を変更の実態に基づいて確認する。

- オーバーエンジニアリング: 将来用途だけの抽象化、不要なLayer・Feature Flag・依存Package、過剰な汎用化や間接化がAcceptance Criteriaに対して必要か
- 責務分け: 各File／Moduleの責務、Data所有者、入力・Domain処理・永続化・出力・副作用の境界が一貫し、変更理由の異なる責務を無理に同居させていないか
- 可読性: 命名、制御フロー、分岐、エラー処理、重複、公開境界が、既存の利用経路と一緒に読んだときに理解しやすいか
- 保守性: 変更箇所を局所化でき、関連Testが意図を示し、将来の変更時に不要な箇所まで触る構造になっていないか

見た目の好みだけの分割・命名変更や、別領域の一般的な整理は問題として扱わない。問題がある場合も、現行挙動とContractを保ったまま最小の変更で解消できるかを先に確認する。

レビュー結果に応じて次のように扱う。

1. 改善不要なら、レビューTaskのReport／Summaryに対象Snapshot、確認項目、根拠、実行したValidationを記録する。
2. 改善が必要なら、Coordinatorが正式TicketのCanonical AWOP IDに紐づくRefactor Follow-up Taskを作成する。Taskには、問題のEvidence、対象Path、非重複`write_scope`、対象外、挙動不変のAcceptance Criteria、依存、Branch／Base commit、Validationを明記する。
3. Refactor Follow-upは通常の`implement` TaskとしてGroup Branch上で実施し、Worker Reportだけで受入せず、実差分、Scope、Acceptance Criteria、ValidationをCoordinatorが再確認する。
4. Refactorで要件、公開Contract、Schema、認証・認可方針、依存Packageの変更が必要になった場合は、そのTaskを拡張せず、要件確認または別の正式Ticketへ返す。
5. Follow-upを受入するまで対象Waveを完了扱いにせず、その成果に依存する後続TaskをDispatchしない。依存のない後続Waveの実装・監査Taskは、正式な依存とGateを満たす範囲で停止しない。

# AWOP-04-13-R0: Runner通常Task実行と継続の接続範囲調査

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 対応要件：`requirements/04-workflow.md` 7.2〜7.9、`requirements/05-local-runner.md`、`requirements/12-acceptance-scenarios.md` AC-02、AC-08、AC-19
- 対応AC：AC-02、AC-08、AC-19
- 親チケット：AWOP-04-13
- 依存：なし
- 所有Repository：`ai-worker-operations-platform`

## 目的

通常Checkoutのawop-runnerを読み取り、Task受領から実Worker、Verifier／Evaluator、結果送信、Supervisorへの継続、Finalizer／Integration Evidenceまでの実経路と不足接続を確定する。

## Write Scope

- `docs/dev/task-workflow-runner-connections-20261008.md`

## 対象

- [x] `../awop-runner` の現在Source／未Commit差分を確認し、runtime/main、installation／CLI composition、task ingress、process boundary、conversation、Finalizerを追跡する
- [x] Explore／Implementation／Verifier／Evaluatorの実起動と結果Contractを追い、Control Planeへ渡す事実と必要な次処理を整理する
- [x] 既存Protocolで接続可能な最小Source／Test Scopeと、実process＋isolated Worktree／local bare Git remoteの結合検証方法を提示する

## 対象外

- 製品コード・既存差分・Ticket・Summary編集、Commit／Push、実AI CLI／外部API実行、配布・署名・公証、DB変更

## 受け入れ条件

- [x] Task受領→実process→結果送信→次処理の接続と不足をSource参照付きで区別する
- [x] 作成→DONEを最小の実Production経路で実証するためのRunner変更箇所・Contract依存・検証Command候補を提示する
- [x] 別Assignee、旧Session／Execution、未承認Scope、再接続前再開を防ぐ境界を維持する方式を示す

## 検証

- [x] 起動経路・呼出し・Contractの読み取り照合、文書参照と差分チェック

## 実装メモ

短い調査で直ちにReportする。Sourceは読み取り専用。通常Checkoutを正しい調査Snapshotとし、Session Worktreeとの差異は報告する。製品コード実装は後続Ticketへ渡す。

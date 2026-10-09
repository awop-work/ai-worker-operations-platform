# AWOP-04-13-X1: 通常Checkpointと再承認・初期Map前提の接続レビュー

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 対応要件：requirements/04-workflow.md 7.3〜7.9、requirements/05-local-runner.md 8.4、8.6〜8.7、requirements/08-maps.md 13.4、13.10
- 対応AC：AC-02、AC-08、AC-19
- 親チケット：AWOP-04-13
- 依存：AWOP-04-13-X0、AWOP-04-13-P4
- 所有Repository：spec

## 目的

実装を進める固定WorkerとScopeを分け、通常停止・再承認・開始前Mapの未接続を実Sourceと正式要件から限定してレビューする。架空の成功状態を作らず、Coordinatorへ最小修正範囲と受入検証を返す。

## Write Scope

- docs/dev/task-workflow-handoff-prerequisite-review-20261008.md

## 対象

- [x] Lease-loss時R2保存と、通常STOP／CHECKPOINT／COMPLETED STOP_PROPOSAL後のWAITINGでCheckpointが作られる実経路を区別する。停止済みProcessとHost保存Receipt、C3保存、C2復帰の間のcaller／carrier不足を特定する
- [x] Requester本人の既存再承認API、新Contract承認、正式Plan改訂と停止中Task／Assignee／Claim／Executionの対応付けを確認する。旧Planを直接seed/updateしたDBケースを通常経路の証拠として扱わない
- [x] 初期BaselineでCode Graph・Project共有Impact・関連が一Versionとして成立する実入口を確認し、既存の正規手動／解析入口とV1開始前Fixtureの意味を区別する
- [x] 追加が必要な最小Source Path、既存関数／正規DTO、所有者、必要な正常／否定系と未証明OS GateをReportする

## 対象外

- 製品Source／Test／Ticket／Summary／Runtime状態の編集、Task JSON新設、Commit／Push、外部接続、DB／VM／実サービス操作、成功済みTestの反復
- AssigneeをRequesterと偽ること、Code Pathから意味Nodeを捏造すること、既存OS DISABLEDの有効化

## 受け入れ条件

- [x] 通常callerと未接続境界をSource相対Path／関数と要件へ結び、実装不足／正規前提／未承認Gateを区別できる
- [x] 最小修正と具体的検証を指定Reportへ保存し、参照／diff checkが通る

## 割当Context

利用者が追加したCodexペインへCoordinatorが本正式Ticketを渡す。読取先はTooling所有control-plane／runner WorktreeとProtocol公開契約、仕様Repositoryの該当要件だけ。固定WorkerはC1／C4／V1を実装中で、Sourceを変更しない。Coordinatorが実DBと最終受入を担当する。Reportは秘密値・Raw Log・ローカル絶対Pathを含めない。

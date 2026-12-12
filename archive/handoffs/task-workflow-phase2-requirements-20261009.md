# Task Workflow Phase 1からの残要件

2026-10-09時点。対象はTask作成からDONEまでのPhase 1であり、AWOP全体の初回リリース要件を再定義するものではない。[Phase 1引渡し](./task-workflow-phase1-delivery-20261009.md)、[親Ticket AWOP-04-13](../../implementation-tasks/04-workflow/tickets/AWOP-04-13-production-workflow-continuity.md)、確定要件を照合した。

Phase 1では、Request作成・承認・Plan生成・本人受領・実child工程・Verifier／Evaluator・真正なCommit／Push・local Remote基準Branchへの統合・公開APIでのDONEを確認済み。以下は、その成功を取り消さずに引き継ぐ残作業である。進捗は正式Ticketを正本とし、この文書は残要件の索引とする。Ticketの状態変更、重複Ticket／Task JSONの作成、実装着手は行っていない。

## 明示的に次フェーズへ送った要件

| 残要件 | 現状と利用者への影響 | 後続の完了条件 | 所有・根拠 |
| --- | --- | --- | --- |
| 統合後のMap同期 | TaskがDONEになってもMapは統合後のコードへ更新されない。`baselineMapUpdated=false`と既存Map Versionを保持している。C2／C5の復旧・再承認とは別の処理。 | 検証済み変更・Git差分・Verified Impactを照合し、Remote基準Branchへの統合後に変更範囲のMapを更新する。不一致やNode同一性・統合・分割の曖昧さはMap Change Approvalへ送り、未同期を成功にしない。Phase 1で既にDONEとなった未同期Taskの扱いと、後続TaskのDONE条件へMap同期を戻す時点は、移行方針として確定する。 | Control Plane／Runner。親Ticket、[Map要件13.5](../../requirements/08-maps.md#135-増分更新)、[Workflow 7.9](../../requirements/04-workflow.md#79-doneへの遷移)。 |
| Finalizer監査保存・Evidence拡充 | Finalizerの監査保存呼出しは停止している。Commit／Push／統合の事実を示すEvidenceは保持するが、監査Eventの保存は保証していない。 | 実際の操作・結果と対応する監査記録を保存する。保存できなかった場合に架空Event IDや保存成功を返さない。利用者指示どおり、監査保存の失敗だけで実処理や達成済みのDONEを止めない。 | Control Plane。親Ticket、[C9の変更](../../implementation-tasks/04-workflow/tickets/AWOP-04-13-C9-finalizer-audit-continuation.md)、[監査対象16.4](../../requirements/09-interface-and-artifacts.md#164-監査対象)。C9は停止解消としてDONEであり、監査復元の完了とは区別する。 |
| DB保存エラーのHTTP 503分類修正 | 保存例外を503に集約する分類の修正を利用者が後回しにした。CLIの送信段階・既知code・期限の診断改善はPhase 1へ反映済み。 | 保存失敗の原因に応じたHTTP status／安定codeへ分類し、一時的な利用不能とその他の保存失敗を区別する。秘密値・Raw Errorを公開しない。すべての503を変更する作業には広げない。 | Control Plane。[Phase 1確定範囲](../../requirements/versions/v1/requirements/12-acceptance-scenarios.md#2026-10-09-phase-1)、[CLI調査](../../research/investigations/runner-cli-chat-result-investigation-20261008.md)。当時の個別失敗のHTTP原因は未確定であり、この分類修正や今回の非再現を根因解消の証明にしない。 |

## 接続・受入が残る要件

| 残要件 | 確認できた範囲と不足 | 後続の完了条件 | 所有・既存Ticket |
| --- | --- | --- | --- |
| 停止Taskの復旧・再開 | Scope拡張後の通常poll、新Execution、Reservation、STARTのScope一致などは局所DBで確認済み。Requester再承認後の正式Plan対応と最新承認対象への更新は未達。復旧全体を完了扱いにしていない。 | Scope承認・Blocker解消・再接続・依存完了・上限内Retryを通常Controllerから最新状態で再検査し、安全停止／Lease／Reservation／Queueを整合させて新Executionへ再開する。旧承認・旧結果・二重Execution・部分更新を拒否する。成功済みケースを反復せず、残る接続を確認する。 | Control Plane。[C2（IN_PROGRESS）](../../implementation-tasks/04-workflow/tickets/AWOP-04-13-C2-recovery-controller.md)。未完了Sourceは元Runtime作業ツリーに保持し、Phase 1 PRへ含めていない。 |
| Requester再承認からAssigneeの新計画への引渡し | WAITING対象選択・Actor拒否の局所検証は成功。新Contract承認後、Assigneeの正式提案を停止Taskへ渡す通常callerと旧／新参照の対応が未完了。 | Requester本人の新Contract承認→Assignee本人のSupervisor提案→旧Task／Plan／Claim／Executionと新Contract／Planの明示対応→現在Impact／Conflict再評価→C2の最新承認・再開へ接続する。名前やgoalの一致でTaskを推定せず、他AssigneeのTaskを変更しない。 | Control Plane。[C5（IN_PROGRESS）](../../implementation-tasks/04-workflow/tickets/AWOP-04-13-C5-reapproved-task-plan-handoff.md)。C2と引渡し境界を共有し、両Ticketを再利用する。 |
| Plan生成への現在Map・実状態の入力 | P5の`plannedImpact`解析・保持・Contract／Evidence結合は実装済み。しかし通常の承認Contextは現在Mapと意味`beforeState`を返さない。Fixtureが持つ根拠を、実AIが同じように取得できる保証がない。 | 認可済みの通常Contextから、対象Project／Repositoryの現在Map・Version／Node・Restore Generation・実状態・許可済みEvidenceをRequest／Contract／Sessionに結び付けて渡し、根拠付きPlanをAdmissionへ送れること。不足時はIDや状態を捏造せず停止する。表示名・説明・Pathを意味状態の代用品にしない。 | Protocol／Control Plane／Runner。親Ticket、[入力不足の調査](../../research/investigations/task-workflow-runner-approved-plan-20261008.md#今回の保証と残る入力不足)、[Mapの最小Schema13.11](../../requirements/08-maps.md#1311-mapとevidenceの最小schema)。P5／R1の受入済み処理とは別の入力接続として扱う。 |
| 通常製品Runnerの実行能力・AI認可 | Phase 1の工程実行はsynthetic Node ProviderとTest専用OS／Policy能力。通常製品起動で同等の能力が成立する証明はない。通常起動の既存能力と不足する接続を確認する必要がある。 | 製品の正規起動でOS隔離、工程別読取り／書込み境界、Resource制限、Credential／egress、AI providerのPermission Gateと取消し監視が成立し、許可された工程を実行できること。不成立時の`os-boundary-unavailable`／認可拒否は維持する。Test能力を製品許可へ昇格させない。 | Runner、認可入力はControl Plane／Protocol。[Runner要件8.6〜8.7](../../requirements/05-local-runner.md#86-runner-credentialとmessage認可)、[V1](../../implementation-tasks/04-workflow/tickets/AWOP-04-13-V1-production-continuity-test.md)。既存OS実装全体が無いと断定せず、通常起動での接続・受入不足として扱う。 |

## 実装漏れと区別する未検証事項

| 未検証事項 | 後続で確認すること | 根拠・既存成果 |
| --- | --- | --- |
| 通常初期解析からWorkflowへ渡すMap | Repository登録→通常初期解析→Code GraphとTaskless意味提案→Admin確定→Baseline→Plan生成へ進む。Phase 1の開始前Map Fixtureを、この正常生成の証明に使わない。 | [初期解析13.7](../../requirements/08-maps.md#137-既存repositoryの初期解析)、[初期解析画面14.3](../../requirements/09-interface-and-artifacts.md#143-baseline-map初期解析画面)。[C6](../../implementation-tasks/04-workflow/tickets/AWOP-04-13-C6-initial-impact-baseline.md)の正規受理・保存はDONEであり、再実装を前提にしない。 |
| 実AI・外部GitHub・通常利用入口での一連動作 | 上記のMap入力と製品実行能力が成立した後、実AI、通常のインストール済みRunner／CLI・Web、承認済みの外部Repositoryで作成からDONEを確認する。local bare Remoteでの成功と、外部GitHub Finalizerの成功を区別する。 | [AI CLI／GitHub要件15.3〜15.4](../../requirements/09-interface-and-artifacts.md#153-githubとrepository)、V1、Phase 1引渡し。外部接続・書込み・署名配布等は、実施時の対象と操作の承認範囲に従う。 |

## 後続の順序と対象外

実AIの正常経路には、現在Mapの入力接続と製品Runner能力の成立が先行する。初期解析の正常生成を確認したMapを用い、実AI／通常入口での一連確認へ進む。停止Taskの再承認経路はC5の正式引渡しからC2の最新承認対象・再開へ接続する。Map同期は検証済み統合結果を入力とし、この復旧経路とは別に進められる。監査拡充と503分類修正は通常工程の成功確認へ新たな待ち条件を加えない。

新しいMap同期機構や製品能力の詳細設計はこの整理では確定しない。後続実装のWrite Scopeは既存SourceとTicketの所有を確認して確定する。Phase 1の成功済み全体検証を繰り返す代わりに、追加した境界と未達条件を検証する。

Backup／S3の入口再開、運用Alert、Workflow図、新しいAI機能や画面、PRのMerge／Deploy／公開は今回の残要件整理に含めない。過去attemptの解消済み失敗、退避差分の取込み、Stash削除、`.merge-inputs`削除も残要件として再掲しない。

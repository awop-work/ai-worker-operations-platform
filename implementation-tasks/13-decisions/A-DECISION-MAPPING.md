# A-01〜A-25 実装対応表

正本は [`requirements/13-decisions.md`](../../requirements/13-decisions.md) 21.1 とする。この表は決定内容を変更せず、実装責務と検証先を一意に追跡するための索引である。

## 管理規則

- `主担当`だけが、その決定に対応する実装責務を持つ。
- `関連チケット`は括弧内の適用、結合、画面または試験だけを担当し、主担当の規則を再実装しない。
- 同じ主担当が複数の決定を担当する場合は、同じSubsystem内の別の不変条件として扱う。主担当の重複だけを実装競合とはみなさない。
- `検証先`は要件上のACまたは20.1、ならびに具体化または実行を追跡する領域12のチケットを示す。実Test名とEvidenceの保存先は `AWOP-12-03` のRegistryで一意にする。
- `予定Evidence`は完了時に残すEvidenceの種類を示す。実行前の結果や保存先を確定したものではない。
- この表の構造、決定ID、Ticket参照、重複、未対応は `awop-ops` で `npm run check:decision-mapping` を実行して検査する。

## 対応表

| ID | 決定要旨 | 主担当 | 関連チケット（非重複の責務） | 検証先 | 予定Evidence |
| --- | --- | --- | --- | --- | --- |
| A-01 | 旧Work Area／Capability決定を廃止し、Taskの明示AssigneeとRole／Permission境界へ置換 | `AWOP-13-14` | `AWOP-02-04`（CANCELED履歴）、`AWOP-02-03`（Role／Permission認可）、`AWOP-06-01`（受領条件）、`AWOP-06-04`（子Taskごとの割当）、`AWOP-02-08`（Role変更時の安全停止） | AC-06、`AWOP-12-03` | 旧決定のCANCELED記録、明示Assignee、Viewer拒否、子Task別割当のTest結果 |
| A-02 | Task等8概念の分離 | `AWOP-06-02` | `AWOP-04-01`（Task状態とExecution整合）、`AWOP-06-04`（Task Group）、`AWOP-07-07`（Human Gate）、`AWOP-05-09`（Checkpoint） | AC-03、AC-07、AC-08、AC-11、AC-16、20.1、`AWOP-12-04`、`AWOP-12-05` | Entity間参照と一意制約のMigration、原子受領、状態遷移、再開、Gate lifecycleのTest結果 |
| A-03 | Map、Graph、Impact、Version、Evidenceの最小構成 | `AWOP-08-01` | `AWOP-08-02`（Generic Analyzer）、`AWOP-08-05`（Impact Map関連付け）、`AWOP-08-06`（Task Impact）、`AWOP-08-07`（Map VersionとEvidence） | AC-09、AC-12、AC-15、`AWOP-12-02`、`AWOP-12-03` | Schema検査、Generic Analyzer fixture、Task Impact lifecycle、Map Version追跡のTest結果 |
| A-04 | Conflict Engine、Supervisor、Human Gateの判定境界 | `AWOP-07-04` | `AWOP-03-03`（Task化前Clarifying）、`AWOP-04-04`（Explore lifecycle）、`AWOP-07-06`（Conflict Review）、`AWOP-07-07`（Human Gate） | AC-04、AC-05、AC-15、AC-16、`AWOP-12-02`、`AWOP-12-04` | 不明点routing表、決定的な機械判定、Explore・Review・Gateへの結合Test結果 |
| A-05 | Private Repositoryから共有するArtifact境界 | `AWOP-09-08` | `AWOP-03-04`（Contract内のEvidence参照境界）、`AWOP-03-04-D0`（Task Contract必須Schema）、`AWOP-03-04-D1`（Project Scope・Evidence・DB結合）、`AWOP-08-03`（解析送信境界）、`AWOP-09-09`（送信前Secret検査）、`AWOP-01-06`（Log伏字）、`AWOP-09-10`（共有Audit） | AC-10、AC-21、20.1、`AWOP-12-07` | 自動送信Payload、Contract内Evidence参照、手動Preview、Secret隔離、Raw出力非送信、共有AuditのTest結果 |
| A-06 | Remote基準Branchを正とするDONE判定 | `AWOP-04-11` | `AWOP-08-07`（統合後Map更新）、`AWOP-09-05`（Integration Confirmation）、`AWOP-05-09`（Remote照合）、`AWOP-04-11-D0`（Integration EvidenceとRemote内容照合） | AC-02、AC-14、20.1、`AWOP-12-06`、`AWOP-12-08` | Integration Evidence、Remote照合、DONE否定条件、Baseline更新順序のTest結果 |
| A-07 | 公開ベータ工程とRelease Readiness条件 | `AWOP-11-01` | `AWOP-13-08`（週次工程・期限と実行順の整合確認）、`AWOP-11-03`（Release Runbook）、`AWOP-11-05`（Demo三回連続）、`AWOP-11-06`（不合格時の再Release） | AC-02、Release Readiness、`AWOP-12-08` | 週次工程と実行順の照合結果、Feature Freeze対象一覧、Release Candidate識別子、Gate結果、三回連続DemoのEvidence参照 |
| A-08 | 公開ベータP0と除外範囲 | `AWOP-11-01` | `AWOP-12-01`（要件追跡）、`AWOP-11-06`（Scope変更時の再Release）、`AWOP-12-08`（Evidence欠落集約） | AC-01〜AC-23、20.1、`AWOP-12-08` | Release CandidateのP0一覧、除外一覧、AC CoverageとEvidence欠落Report |
| A-09 | 停止、切断、同一Runnerでの新Execution再開 | `AWOP-05-09` | `AWOP-04-02`（Server側停止とRetry）、`AWOP-06-06`（Lease解放と占有維持）、`AWOP-06-08`（再開優先） | AC-07、AC-08、20.1、`AWOP-12-05` | Checkpoint checksum、停止時間、同一Runner ID・新Session/Execution、再開照合の障害Test結果 |
| A-10 | Runner通信の再送と再起動後照合 | `AWOP-05-06` | `AWOP-01-02`（Operation ID契約）、`AWOP-09-02`（耐久Command送信）、`AWOP-04-10`（Git操作冪等性）、`AWOP-05-09`（再起動後照合） | AC-08、AC-13、AC-17、20.1、`AWOP-12-05`、`AWOP-12-06`、`AWOP-12-07` | Operation Journal、同一ID再送・異内容拒否、通知喪失後のRemote観測、再起動Test結果 |
| A-11 | Project間の分離 | `AWOP-02-07` | `AWOP-01-04`（Project Scope永続化）、`AWOP-02-02`（Membership）、`AWOP-02-05`（招待受諾前の非開示）、`AWOP-09-01`（Browser・Runner API境界）、`AWOP-09-08`（Artifact認可） | AC-10、AC-17、AC-20、20.1、`AWOP-12-07` | cross-project ID、招待受諾前・未参加・退出後Browser/Runner、Queue、Artifactの否定Test結果 |
| A-12 | Local Runnerの実行制限と信頼済みRepository | `AWOP-05-07` | `AWOP-05-01`（安全方式のSpike）、`AWOP-05-08`（process・egress制限）、`AWOP-02-07`（Project側Repository認可） | AC-10、AC-21、20.1、`AWOP-12-07` | Repository Binding、Owner許可、Worktree外アクセス、未知Repository、egressの否定Test結果 |
| A-13 | Cancelと恒久Runner喪失時の安全な終了 | `AWOP-07-11` | `AWOP-05-09`（再接続時の旧process停止）、`AWOP-06-06`（中央占有解放）、`AWOP-07-12`（Remote後処理） | AC-08、AC-18、20.1、`AWOP-12-05`、`AWOP-12-06` | Execution失効、Claim・Lease・Reservation解放条件、late Result拒否、Offline Cancelの障害Test結果 |
| A-14 | 検証差分からCommit、統合、Map、DONEまでの一致 | `AWOP-04-08` | `AWOP-04-08-D0`（検証Snapshot Identity Contract）、`AWOP-04-08-D2`（内容Digestと同一性比較）、`AWOP-04-09`（Commit照合）、`AWOP-04-10`（Push・PR照合）、`AWOP-04-11`（統合とDONE）、`AWOP-04-11-D0`（Integration EvidenceとRemote内容照合）、`AWOP-08-07`（増分Map更新） | AC-02、AC-12、AC-13、AC-14、20.1、`AWOP-12-06`、`AWOP-12-08` | 検証Snapshot、Commit内容、Integration Evidence、Verified Impact、Map Version、DONE判定の連鎖Test結果 |
| A-15 | Repository横断競合と未登録依存の保留 | `AWOP-07-04` | `AWOP-07-01`（Project・Repository固定入力）、`AWOP-07-02`（Repository横断機械判定）、`AWOP-08-05`（解析範囲と未確認事項）、`AWOP-04-04`（Explore実行） | AC-05、AC-15、AC-16、`AWOP-12-02`、`AWOP-12-04` | Repository横断fixture、未登録依存Blocker、非探索、具体的未確認事項だけをExploreへ送るTest結果 |
| A-16 | Task Contract ApprovalとHuman Gateの分離 | `AWOP-03-05` | `AWOP-03-04`（Contract schema）、`AWOP-03-04-D0`（Task Contract必須Schema）、`AWOP-03-04-D1`（Task Contract Project Scope・Evidence・DB結合）、`AWOP-03-05-D0`（不可変Contract Version Store）、`AWOP-03-05-D1`（Requester Approval・APPROVED Transaction）、`AWOP-03-08`（Contract再承認）、`AWOP-07-07`（Human Gate lifecycle）、`AWOP-09-04`（別操作画面） | AC-01、AC-22、`AWOP-12-03` | ApprovalとGateの別ID・別状態、公開Projection、再承認、誤経路拒否のTest結果 |
| A-17 | Explore Taskの独立LifecycleとDONE条件 | `AWOP-04-04` | `AWOP-04-03`（Supervisor proposal）、`AWOP-04-04-D0`（Explore ExecutionとResult Contract）、`AWOP-04-04-D1`（Explore受理と次処理DONE条件）、`AWOP-07-04`（Explore routing） | AC-16、`AWOP-12-03` | Explore状態遷移、Evidence充足、Git統合不要、次処理選択のTest結果 |
| A-18 | 通信断・Restore後の旧Execution失効と再開 | `AWOP-10-04` | `AWOP-05-09`（通常切断の停止・再開）、`AWOP-10-05`（Restore後再認証・照合）、`AWOP-09-02`（旧Command拒否）、`AWOP-04-12`（stale結合試験） | AC-08、AC-17、20.1、`AWOP-12-05`、`AWOP-12-07` | 復元世代、旧Session・Credential・Command・Result拒否、Worktree・Remote照合、新Execution再開のTest結果 |
| A-19 | Cancel差異時の二択Review | `AWOP-07-11` | `AWOP-07-12`（Close・Delete・Revert）、`AWOP-09-03`（Cancel Review表示）、`AWOP-05-09`（Remote実状態照合） | AC-18、20.1、`AWOP-12-05`、`AWOP-12-06` | 二択以外の拒否、CANCELING・Reservation維持、Remote確認後の各分岐のTest結果 |
| A-20 | Supervisorの実行場所とClaim前後の担当切替 | `AWOP-03-02` | `AWOP-04-03`（Task Assignee側Adapter）、`AWOP-04-03-D0`（Supervisor typed proposal Schema）、`AWOP-04-03-D1`（Supervisor実行先とServer検証）、`AWOP-06-07`（Runner Binding）、`AWOP-07-06`（Conflict ReviewのRunner選択）、`AWOP-09-04`（待機理由表示） | AC-19、`AWOP-12-03` | Claim前Requester Runner、Claim後Assignee Runner、Offline待機、他Runner非転送のTest結果 |
| A-21 | メール招待のIdentityとLifecycle | `AWOP-02-05` | `AWOP-02-05-D0`（Invite永続契約）、`AWOP-02-05-D2`（Invite受諾Transaction）、`AWOP-02-06`（メール確認Code親境界）、`AWOP-02-06-D0`（確認Code永続契約）、`AWOP-02-06-D1`（確認Code lifecycle）、`AWOP-02-01`（GitHub OAuth Identity）、`AWOP-09-07`（メールPayload境界） | AC-20、AC-21、20.1、`AWOP-12-02`、`AWOP-12-07` | 期限・取消し・再発行・一回性・発行者権限・別Account再利用・最小メールPayloadのTest結果 |
| A-22 | Control Server、Provider、Mail、Repository Commandの送信境界 | `AWOP-09-06` | `AWOP-09-09`（Control Server向けArtifact検査）、`AWOP-09-07`（Mail最小Payload）、`AWOP-05-08`（Repository Command egress）、`AWOP-05-07`（信頼済みRepository） | AC-10、AC-20、AC-21、20.1、`AWOP-12-07` | 二重Provider許可、未検査Artifact拒否、Mail Payload、未許可egress、未知Repositoryの否定Test結果 |
| A-23 | Finalizer自動OFF時の同一手動経路 | `AWOP-04-09` | `AWOP-04-09-D0`（Finalizer Commit Command Contract）、`AWOP-04-09-D1`（Commit結果照合と通知喪失Reconcile）、`AWOP-04-10`（Push・Draft PR）、`AWOP-09-04`（手動操作画面）、`AWOP-09-10`（操作Audit） | AC-13、20.1、`AWOP-12-06` | 自動・手動の同一Command、Operation ID、Snapshot検査、再送、Auditの契約・障害Test結果 |
| A-24 | Human Gateの条件付き承認を差し戻しへ統一 | `AWOP-07-07` | `AWOP-07-08`（WAITING Blocker）、`AWOP-07-10`（対応Task作成）、`AWOP-09-04`（差し戻し・再提出画面） | AC-22、`AWOP-12-03` | 条件付き承認拒否、不足情報・必要Task・Evidence記録、同一Gate・同一承認者への再提出Test結果 |
| A-25 | Project単位のCanonical Repository ownershipとControl Server負荷境界 | `AWOP-13-20` | `AWOP-02-09`（登録競争、非開示、unregister／register、Forkの同一／別Project独立所属）、`AWOP-06-09`（bounded admission、予約安全容量、Project公平性、同一ProjectだけのFork横断判定）、`AWOP-10-08`／`AWOP-10-08-C0`／`AWOP-10-08-C1`（実測とDecision Gate） | AC-23、20.1、`AWOP-12-02`、`AWOP-12-04`、`AWOP-12-05`、`AWOP-12-07` | Canonical Identity競合、非開示、移動安全条件、Forkの同一／別Project独立所属と同一ProjectだけのRepository横断Conflict／FIFO、Queue上限、Safety operation予約、Project公平性、2 GB／4 GB容量判定のTest結果 |

## 重複を避ける境界

- 状態と権限の正本はControl Server側の主担当に置き、Runner、画面、Artifact領域はその契約を利用する。
- Local Runnerはprocess、Worktree、Credential、Journal、外部Gitの実状態を所有し、Task状態やHuman Gateを独自に確定しない。
- 領域12はTest実行とEvidence追跡を担当し、本番規則を再実装しない。
- `AWOP-13-01`は対応関係だけを管理し、各機能の本番実装を持たない。

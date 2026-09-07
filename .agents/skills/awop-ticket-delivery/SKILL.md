---
name: awop-ticket-delivery
description: Use when a request must move from AWOP requirements or a specification through parent/child Ticket decomposition, grouped Branch/Worktree implementation, Coordinator integration gates, and PR preparation. Do not use for an isolated code edit, a standalone review, or generic Git work that does not follow the Repository Ticket workflow.
---

# AWOP Ticket Delivery

このSkillは、AWOP Repositoryの依頼を「仕様確認 → Ticket分解 → 実装実行 → 統合確認 → PR準備」へ接続する。製品の要件、Ticket、ADR、`AGENTS.md`を変更する権限や、Commit・Push・PR作成の権限を追加で与えるものではない。

## 適用判断

次のいずれかを依頼された場合に使う。

- 要件または仕様から親Ticket／子Ticket、Acceptance Criteria、依存関係を整理する
- 一つのTicket GroupをGroup Branch、子Branch、Worktreeへ割り当てて並行実装する
- Coordinator、最大3 Worker、Report、Wave gateを通して実装成果を統合する
- 検証済み変更を統合Gateで確認し、明示的に許可された場合だけPR準備へ進む

単一ファイルの実装、単独のReview／Verify、通常のGit操作だけを求められた場合は、このSkillのGroup／PR手順を適用しない。

## 不変条件

- 要件本文、正式Ticket、ADR／Decisionを正本とし、Summaryは引き継ぎ情報として使う。仕様、Acceptance Criteria、依存を推測で追加しない。
- 親Ticketの対象・対象外・Acceptance Criteriaを子Ticketへ引き継ぎ、子Ticketで親のScopeを拡張しない。5人日を超える親は、正本の分割規約に従って1〜5人日の子へ分ける。
- `AGENTS.md`、`implementation-tasks/README.md`、`implementation-tasks/EXECUTION_ORDER.md`、`.agents/coordination`の所有者規約を守る。WorkerはCoordinatorが予約した`write_scope`だけを変更する。
- 仕様抽出、Ticket分解、単独のReview／VerifyではBranchを作成しない。正式なTicket Groupが`implement`へ入る時点では、子Ticketが一件、同一担当、逐次実装であっても専用Group Branchを必須とし、Integration targetへ直接実装しない。
- Group Branch作成前に、Canonical Group ID、Integration target、Group Branch名、所有者、Base commit、各TaskのScopeを既存Task `context`またはCoordinator管理記録へ対応付ける。いずれかを確認できなければ実装を開始しない。
- 開始前と統合Gateで、Group BranchのBranch名およびrefがIntegration targetのBranch名およびrefと異なることを確認する。同一ならDispatch、実装、統合を停止してCoordinatorへ返す。
- Coordinator 1体と最大3 Workerの既存Protocolを使う。Worker同士で依頼、再割当、完了判定をしない。未完了Taskの`write_scope`を重複させない。
- implement Taskの`parent_ticket`には正式TicketのCanonical AWOP ID（`AWOP-...`）を要求する。正式IDが確認できない場合はTaskを作成・DispatchせずCoordinatorへ返し、Summary保存先にも擬似AWOP IDを発明しない。
- Dirty worktree、他Agentの変更、既存Summaryを削除・上書き・強制リセットで整えない。未コミット差分だけでは停止せず、既存差分をDispatch時点の基準として記録する。変更所有者やScopeの競合、Base commit、Branch、Worktreeを確認できないときは停止してCoordinatorへ返す。
- Group BranchをTicket Groupの統合先として使う。子Branch／Worktreeは並行実装が必要な子だけに分離し、逐次実装では不要に増やさない。子成果はGroup Branchへ統合してからGateを通し、PRが許可された場合のsourceはGroup Branch、targetは記録済みIntegration targetとする。
- WorkerはTicket固有の局所Validationを所有し、Repository全体のLint／Typecheck／Test／Build一式を子Ticketごとに繰り返さない。Repository全体回帰はGroup統合Snapshot／PR CIへ集約する。詳細は[Validation Ownership](references/validation-ownership.md)に従う。
- Commit、Push、PR作成、Branch／Worktree削除は、依頼またはTaskで対象と範囲が明示的に許可された場合だけ行う。Force Pushと自動Mergeは使わない。

## Workflow

1. 依頼の正本、対象Ticket、依存Ticket、ADR／Decision、`EXECUTION_ORDER.md`、関連Summary、既存差分を確認する。仕様抽出・分解が必要なら、まず[仕様抽出とTicket分解](references/spec-and-decomposition.md)を読む。
2. 親／子のID、目的、Acceptance Criteria、対象外、依存、Validation、未決定事項、外部接続の承認条件を確定する。Validationは子Ticketの変更へ直接対応する局所確認と、Group統合SnapshotのRepository全体回帰を分離する。曖昧さがScopeや設計を変える場合はExploreまたはHuman Gateへ戻し、仮実装で埋めない。
3. 正式なTicket Groupを実装する場合は、子Ticketが一件または逐次実装でも専用Group Branchを用意し、Integration targetへ直接実装しない。仕様抽出、分解、単独Review／Verifyはこの必須条件の対象外とする。開始前に[Group BranchとWorktree](references/group-branch-worktree.md)を読み、Group Branch、統合先、Base commit、担当、依存、非重複`write_scope`を確認し、Group BranchのBranch名／refとIntegration targetのBranch名／refが同一でないことを確認する。
4. CoordinatorのTask JSONでmode、goal、Acceptance Criteria、read/write scope、branch、validationを明示し、既存`context`へCanonical Group ID、Integration target、Group Branch名・所有者・Base commit、各TaskのWorktreeまたは逐次実装、Scopeの実値を記録してから既存ProtocolでDispatchする。Group Branchや対応付けが欠けていればDispatch／実装を止める。Worker実行、Report、Summary、Wave gateは[Worker実行とCoordination](references/worker-and-coordination.md)と[Validation Ownership](references/validation-ownership.md)に従う。
5. 並行実装が必要な子だけを子Branch／Worktreeへ分離し、逐次実装ではGroup Branch上で進める。子成果をIntegration targetへ直接載せず、Group Branchへ統合してから検証する。各WorkerのReportだけで受入済みとせず、Coordinatorが実差分、Acceptance Criteria、Ticket固有Validation、依存Task、Summary／Ticket状態、競合を確認する。Repository全体Full CheckがIntegration Gateへdeferされていることだけを通常の子Ticketの受入Blockerにしない。
6. 子成果を統合しPR準備へ進むのは、全依存と統合Gateを満たした後だけとする。PRが許可された場合もsourceはGroup Branch、targetはTask contextへ記録したIntegration targetとする。統合・外部書込み・CI／PR確認が必要な場合は[統合GateとPR準備](references/integration-gate-and-pr.md)と[Validation Ownership](references/validation-ownership.md)を読む。

## Wave末尾の品質レビューとRefactor

各Waveの正式Ticketを完了扱いにする前に、統合済み成果を対象に、オーバーエンジニアリング、ファイルの責務分け、可読性、保守性を確認する。これは対象Waveの完了と、その成果に依存する後続Taskの開始を判定する品質レビューとして扱う。対象Wave内のTicketが未完了の間は開始せず、Coordinatorの計画として保持する。依存のない後続Waveをこのレビュー未完了だけを理由に停止しない。

- まず変更禁止の`review`または`verify` Taskで、実際の統合差分と関連コードを確認する。判定基準と手順は[Worker実行とCoordination](references/worker-and-coordination.md)のWave末尾レビューに従う。
- 問題が見つからなければ、確認範囲、判定、ValidationをEvidenceへ記録してWave完了判定へ進む。
- 改善が必要な場合は、完了済みTicketへ黙ってScopeを追加せず、正式なCanonical AWOP IDを持つ明示的なRefactor Follow-up Taskとして分離する。既存の依存、Group Branch、非重複`write_scope`、Report、Coordinator受入の規約をそのTaskにも適用する。
- Refactorは、根拠のある最小変更で責務境界、可読性、保守性を改善するものに限る。挙動、公開Contract、Schema、認証・認可方針、要件、依存Packageを変更する場合はRefactorの範囲外として、要件確認または別Ticketへ戻す。
- Refactor Follow-upが必要な場合、Coordinatorが受入するまで対象Waveを完了とせず、その成果に依存する後続TaskをDispatchしない。依存のない後続Waveは、正式な依存とGateを満たす範囲で停止しない。

## 停止条件

次の場合は変更や外部書込みを続けず、事実、未確認事項、必要なScopeをReportまたはCoordinatorへ返す。

- 正本間でAcceptance Criteria、依存、採用仕様が一致しない
- 他Agentの予約範囲、共有Schema／Contract、または既存差分の変更所有者と衝突する
- Base commit、Remote、統合先、検証対象の対応を確認できない
- Canonical Group ID、Integration target、Group Branch、所有者、Base commit、Scopeの対応付けがない、Branch名が衝突する、Group BranchのBranch名／refとIntegration targetのBranch名／refが同一、またはGroup Branchの実体を確認できない
- 変更、Commit対象、検証Snapshot、Remoteの内容が一致しない
- Conflict、unmerged path、想定外差分、Validation失敗、未解決Human Gateがある
- Commit、Push、PR、外部Service接続に必要な対象・データ・許可が明示されていない

## 参照先

詳細な規約の正本は次の既存文書であり、このSkillはそれらを置き換えない。

- `AGENTS.md`: Repository全体の作業・安全境界
- `implementation-tasks/README.md`: Ticket、親子、依存、Summary、Evidence規約
- `implementation-tasks/EXECUTION_ORDER.md`: Wave、子Ticket、Decision、Staging Gate
- `.agents/coordination/README.md`: Coordinator／Workerのローカル開発Protocol
- `references/validation-ownership.md`: Worker局所ValidationとIntegration／PR CI Full Checkの責務分離

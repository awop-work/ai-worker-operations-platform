# Ticket Lifecycle

CoordinatorがTicketを準備・受入・復旧するときに読む。正式状態と完了条件は[Ticket規約](../../../implementation-tasks/README.md)を正本とする。

## READYとDispatch

対象要件・AC、明示依存、実装依存、受入／Evidence依存、Decision／Gate、実行先Repositoryと非重複Write Scopeを確認する。固定済みContract／Mockで先行できる場合は、その範囲と未確認の受入条件を明記する。

Wave番号や依存先の親Ticket全体のDONEだけを一律の待機条件にしない。対象ACが必要とする個別ContractとGateで判断する。親が大きければ既存規約に従って子へ分け、手書きTask JSONを挟まず正式TicketをDispatchする。

## 受入

`_collect` 後に、実差分・Scope・AC・局所Validation・必要な否定系／DB／Migration Evidence・要求された独立Reviewを確認する。確認済みの対象／AC／検証チェックだけを `[x]` にしてから `_accept` する。Summary、Workerのcompleted、PRの存在・Mergeだけでは受入しない。

全体確認の分担は[Validation Ownership](../../skills/awop-ticket-delivery/references/validation-ownership.md)に従う。通常の子Ticketは統合時の回帰確認を待つことだけで未完了にしないが、Ticket固有の必須検証や全体Command自体がACの場合は省略しない。

Runtime resetでattemptが失われても、正式TicketがIN_PROGRESSで実差分・AC・Evidenceを再確認できればToolingの復旧受入を使える。attemptが残る場合はREVIEWかつcompletedを要求する。

## 継続とBlocker

部分成果、Test失敗、レビュー指摘、Codex／Host事故は同じTicketの修正・retryへ戻す。Workerのblocked報告を鵜呑みにせず、Decision、必要環境・権限・Credential、解消不能な先行仕様矛盾など、外部前提待ちだけを `_block` する。解消後は依存・Gateを再確認する。

通知の再送前にReport artifactと実状態を確認する。回収時の形式・Scope不一致はCoordinatorの確認事項として修正し、Git操作やHost実行を無条件に再実行しない。

## 親子と派生表示

親は子の進行に合わせてIN_PROGRESSとし、全子成果に加えて親AC・親GateのEvidenceを確認してDONEにする。親を直接Dispatchする場合も小さな実行単位とWrite Scopeが必要。

Ticket状態を変えたら、同じ作業で領域READMEの分割表、EXECUTION_ORDERの停止一覧・Wave表示・進捗集計を同期する。Merge後に追補Ticketができた場合も、そのACを別途確認する。

Wave完了時の構造レビューは[WaveとCoordination](../../skills/awop-ticket-delivery/references/worker-and-coordination.md)に従う。必要なFollow-upの受入まで対象Waveと依存成果のGateを保持し、無関係な後続作業は妨げない。

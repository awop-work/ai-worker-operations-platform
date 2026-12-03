# AWOP-10-18-C3: 未実行Testと肥大Moduleの分類監査

- 状態：DONE
- 優先度：P1
- 見積もり：2人日
- 親チケット：AWOP-10-18
- 対応要件：なし（Repository保守性監査）
- 依存：なし

## 目的

現行のActive Emit targetに入らないTestと500行・1000行超の管理対象Fileを、削除・共通化・責務分割・現状維持へ根拠付きで分類し、要件検証の欠落と無意味な分割を同時に避ける。

## Write Scope

- `implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-18-C3/`

## 対象

- [x] Active TypeScript targetとCI／Package経路に入るTest集合を確定し、未実行Testを要件・Ticket・手順と対応付ける
- [x] 500行・1000行超のSource／Testを責務、Data所有者、信頼境界、変更理由で分類する
- [x] 明確な不要File、維持すべきGenerated／Atomic File、分割候補、別Ticketが必要な項目を分ける
- [x] 分割候補には公開Contractと挙動を変えない最小Scope、局所Validation、依存を記録する

## 対象外

- Test、Source、設定、Migration、正式Ticket、Summaryの削除・分割・書換え
- 行数だけを根拠にしたProduct挙動変更、要件追加、依存Package追加
- `implementation-tasks/runtime`の掃除、Git履歴変更、外部Service接続

## 受け入れ条件

- [x] 未実行Testの全件が、Product要件、開発基盤、Manual／Spike、削除候補、未確認へ分類されている
- [x] 500行・1000行超Fileの全件が、維持理由または具体的なFollow-up候補とEvidenceへ対応付けられている
- [x] 要件検証を失う削除・分割候補を、根拠なく不要扱いしていない
- [x] SummaryにCoordinatorが次に作るべき正式Ticketの粒度、非重複Scope、Validationが記録されている
- [x] Repositoryの変更は自身のSummaryだけである

## 検証

- [x] Active tsconfigの`tsc --listFilesOnly`集合とPackage／CI実行経路の突合
- [x] Git管理対象Fileの行数・サイズと責務分類の突合
- [x] `git diff --check`

## 実装メモ

AWOP-13-12で削除済みの開発用Testと、Product機能・Security・Persistence・Runner・外部接続を検証するTestを混同しない。分類不能な項目は削除せず、明示的なFollow-upへ返す。

## Coordinator実行記録

- Group：AWOP-10-18
- Integration target：`main`
- Group Branch：`coordination/awop-10-18-cleanup`
- 所有者：Coordinator
- Base commit：`681faf7c5af780869a04f9ae303e297e685037b8`
- Worktree：Group Branchの現行Repository worktree

## Coordinator受入Evidence

- Summary：`implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-18-C3/20260904T014052Z-worker-3.md`
- 143件の管理対象Testを突合し、Active target union内95件と対象外48件を全件分類済み。対象外48件はProduct要件／Ticket／ADRまたはManual／Spikeに対応し、削除候補なし。
- 500行以上のSource 51件・Test 41件を全件分類し、Source 1000行超16件・Test 1000行超6件を具体的Follow-up候補として記録済み。行数だけで削除・分割していない。
- 分割候補ごとの責務、公開Contract、最小Scope、局所Validation、依存をSummaryへ記録済み。`git diff --check` 成功。

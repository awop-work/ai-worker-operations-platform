# AWOP-09-19-C11-D0-R2: Finalizer配送Protocol Revisionの永続化

- 状態：DONE
- 優先度：P1
- 見積もり：2人日
- 対応要件：[04](../../../requirements/04-workflow.md) 7.7、[09](../../../requirements/09-interface-and-artifacts.md) 14.2
- 親：AWOP-09-19-C11
- 依存：AWOP-09-19-C11-D0-R1
- 所有Repository：`awop-protocol`

## Dispatch準備

受入済みの[AWOP-09-19-C11-D0-R1](./AWOP-09-19-C11-D0-R1-finalizer-delivery-protocol.md)はClaim／Delivery Parser、公開Export、否定Testを完了している。一方、C11-D2の依存解決に必要なGitHub Revisionが見つからない。Coordinatorの読み取り確認ではGitHubに`main`（`d4ba57f64e0d057e99c746a0b7748aa3050a6fb6`）と`coordination/awop-12-05`（`29732f6cb14d19478b0466d9403f5574a91f72ff`）のみがあり、タグはなく、両Branchの公開APIにD0-R1のClaim／Delivery Parserがないことを確認した。

これは新しいWire仕様を足すTicketではない。既受入契約をCanonical Protocol Group Branchの正式Sourceへ残し、Control Planeが固定Revisionで利用できるようにする。既存差分の所有者とBranch／Baseを確認し、D0-R1の実装が残っていれば保持して再利用する。新たに作る場合もD0-R1のAcceptance Criteriaをそのまま満たし、既存D0のCommand／Result契約を弱めない。GitHubへのpush／公開はこのTicketのScope外であり、別途利用者の許可を得る。

## 目的

受入済みFinalizer Claim／Delivery契約をProtocol Packageの再現可能なSourceとし、Control Planeから固定Revisionで解決できるローカルCommitを用意する。

## Write Scope

- `runner-api/runner-protocol-contract.ts`
- `runner-api/index.ts`
- `tests/runner-protocol-contract.test.ts`

## 対象

- [x] D0-R1の厳格なClaim／Delivery Parserと既存D0 Command／ResultのIdentity／Target検証をProtocol Group BranchのSourceに保つ
- [x] Public ExportとPackage artifactに同じAPIを含め、clean local installから利用できる固定Commit SHAを作る
- [x] D0-R1の成功・拒否・重複再送・Session交代・古いRestore Generationの挙動を維持する

## 対象外

- 新しいFinalizer Wire Field／状態／挙動
- Control Plane／Runner Source、Dependency Pin更新
- GitHubへのpush、PR、公開操作

## 受け入れ条件

- [x] `runner-api/runner-protocol-contract.ts`にD0-R1のClaim／Delivery Parserがあり、`runner-api/index.ts`から公開される
- [x] Unknown Field／Version、不一致Session／Runner／Generation／Operation／Command Identity、重複Result再送のTestがある
- [x] Protocol Test、Typecheck、Build、Package dry-run、`git diff --check`が通る
- [x] 対象差分だけを含むローカルCommit SHAをReportし、Worker Group BranchのHEADからそのCommitを解決できる
- [x] GitHub push／PRは行わない

## 検証

- [x] `npm test`
- [x] `npm run typecheck`
- [x] `npm pack --dry-run`
- [x] `git diff --check`

## Coordinator Review

- このFollow-upはD0-R1のProtocol挙動を重複設計するものではない。受入済みAPIが利用可能なBranch／Commitに存在しないため、実装を正式Sourceへ永続化し、後続D2のlockfile pinを準備する。
- attempt-01はcompletedとして回収した。Worker Reportの変更PathはWrite Scope内の`runner-api/runner-protocol-contract.ts`と`tests/runner-protocol-contract.test.ts`だけで、`runner-api/index.ts`は既存のPublic Exportを保持している。Commit `5f52fe44ff3128d8e7bd670fb17ecc849ab28ce1`はProtocol Group Branch `coordination/awop-09-19-ui-review-followup`のHEADから解決でき、Commit差分も2 Pathだけだった。
- ParserはRunner ID／Session ID／Restore GenerationをSession Request／Response間で照合し、Deliveryに含むCommand／ResultをD0のOperation／Project／Repository／Task／Snapshot／Digestへ束縛する。Unknown Field／Version、Identity不一致、duplicate delivery、session／generation不一致の拒否Testを確認した。Worker Reportの`npm test` 54件、Typecheck、Package dry-run、`git diff --check`はすべて成功。D0-R2のローカル成果は受け入れる。RemoteへのpushはTicket外で、利用者許可を得るまで行わない。

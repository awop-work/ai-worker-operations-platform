# AWOP-05-08-C1: Path・環境変数・Credential分離

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.7
- 対応AC：AC-21、20.1共通安全確認
- 親チケット：AWOP-05-08
- 依存：AWOP-05-08-C0、AWOP-05-07

## Write Scope

- `src/local-runner/process-group.ts`
- `src/local-runner/process-isolation.ts`（必要な場合の新規境界Module）
- `src/local-runner/task-worktree-lifecycle.ts`（Task Worktreeへ固定する最小接続だけ）
- `tests/unit/awop-05-08-process-group.test.ts`
- `tests/unit/awop-05-08-process-isolation.test.ts`（必要な場合の新規Unit Test）
- `tests/integration/awop-05-08-path-env-credential-isolation.test.ts`
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-08-C1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

`src/local-runner/main.ts`、Credential Store／Keychain、Transport、egress policy、資源制限、Schema／Migration、`package.json`、Ticket statusは変更しない。C0のProcess Group契約を利用し、C2／C3の対象を先取りしない。

## 目的

C0のprocess groupをTask Worktreeへ固定し、Runner Ownerが許可した環境変数だけを渡してGit、他Repository、Runner Device Credentialから分離する。

## 対象

- [x] cwdをTask Worktreeへ固定する
- [x] Worktree外Pathへのアクセスを制限する
- [x] Runner Ownerが許可した環境変数だけを子processへ渡すApplication-level projectionを作る
- [x] Runner Device Credentialを子processへ環境変数として投影しない
- [x] 他RepositoryとGit外部Credentialを子processへ環境変数として投影しない
- [x] Secret環境変数や未許可PathをPolicy境界が受け付けないことを検証する

## 対象外

- egress allowlist
- CPU／Memory／実行時間上限と起動前probe
- Provider Account Credential保存

## 受け入れ条件

- [x] Application-levelの起動境界から未許可の環境変数、Path、Credential値を子processへ投影しない
- [x] cwdと変更対象がTask Worktreeへ固定される
- [x] Application-levelのPolicyで他RepositoryやRunner Device Credentialを子processへ渡さない
- [x] C0の子／孫processへ同じApplication-level分離を適用する

## 検証

- [x] Unit Test：環境変数・Path Policy生成
- [x] 実macOS Integration Test：Worktree外Path、Secret環境変数、Credential分離
- [x] 子／孫processでの回避試行の否定Test

## 実装メモ

AWOP-05-07のRepository Binding／Worktree境界を再利用し、別のPath解決規則を追加しない。C2が通信境界を追加する。

## Coordinator再実行メモ（2026-09-01）

初回AttemptはApplication-levelの実装と局所Testを完了したが、OS強制Credential境界のEvidence未確認により`partial`となった。再実行では本Ticketの実装・局所Validationを継続し、Developer ID署名、notarization、外部Stagingは通常の開発時検証の前提にしない。これらはRelease／配布Gateの後続Ticketで扱い、未確認のOS境界を確認済みとは記録しない。

## CI追補（2026-09-01）

PR #63の最新SnapshotでWeb側のTypeScript検査が、C1のWrite Scope内で次の型エラーにより失敗した。次回AttemptではこのCI経路を修正し、`npm run typecheck:web`相当の確認を行う。`process-group.ts`の`spawn`引数／child型と、`process-isolation.ts`の環境型を対象とし、OS強制File／Credential境界のRelease Evidenceはこの開発Attemptへ追加しない。

- `src/local-runner/process-group.ts:238`：`spawn`の`env`型不一致
- `src/local-runner/process-group.ts:241`：`child.pid`が`never`になる型不一致
- `src/local-runner/process-isolation.ts:335`：`NODE_ENV`を含まない環境型

## Coordinator境界確認（2026-09-01）

- C1が制限する対象は、Runnerが起動するTask／AI CLI／Repository由来Commandと、その子・孫processである。人が通常のターミナルから行うGit操作や、そのCredential利用はC1の対象外とする。
- Task processはTask Worktree内のファイル操作を許可するが、Worktree外のPath、他Repository、Runner Device Credential、Git／SSH Credentialは許可しない。
- 「OS強制capability」は、上記processへmacOSが実際にFile／Credential拒否を適用し、子・孫processにも継承できる実行能力を指す。Developer ID署名、notarization、外部Stagingはこの開発Attemptの前提ではない。
- ただし、OSが未許可アクセスを拒否するEvidenceが未確認の間は、Application-levelの検証成功だけでC1の受け入れ条件を完了扱いにしない。

## Coordinator次回確認（2026-09-01）

- Coordinatorの制限外読み取り確認で、既に登録済みのDeveloper ID Application Identityが有効であることを確認した。これはRelease署名を開発時の必須条件へ変更する決定ではない。
- 次回Attemptでは、証明書Import、Keychain変更、notarization、外部Staging、実Credentialを行わず、`/private/tmp`の明示した一時Directoryに合成Fixtureだけを置く。既存Identityは、一時的な検証用Hostの実効性確認に限って使用してよい。
- Signed Hostからchild／grandchildへOS境界が継承され、Worktree外File、Git helper／store相当Fixture、Synthetic SSH Endpointの4境界が拒否されるかを確認する。Host起動または拒否Evidenceが成立しない場合は、未確認のまま報告し、C1を完了扱いにしない。

## Coordinator一時Host確認結果（2026-09-01）

- 既に登録済みのDeveloper ID Application Identityを、`/private/tmp`の明示した合成Probe Bundleへの一時署名だけに使用した。証明書Import、Keychain変更、notarization、外部Staging、実Credential、Repository変更は行っていない。署名とApp Sandbox entitlementの検証は成功した。
- 通常環境で合成したWorktree外File、Credential相当File、Git credential相当File、Unix socketが存在することを確認した。署名済みHostを直接起動し、child／grandchildから4境界へアクセスさせた結果、両processとも4項目すべてがOS拒否（`ERRNO_1`）となった。値、実Credential、絶対Pathは記録していない。
- 一時Bundle、Fixture、socketは検証後にCleanupし、Repository差分は発生していない。これは現在のMacで署名済みApp Sandbox Hostによるchild／grandchild拒否を再現できることのEvidenceであり、Developer ID署名やnotarizationを通常開発の前提へ変更するものではない。
- このProbeはC1実装から起動されるProduction Runner Hostではないため、現在のRunner起動経路へOS境界が接続されていること、C1の全Acceptance Criteriaを満たすことは未確認である。次回Attemptでは既存C1 Source／Testの差分、依存、局所Validation、および実Runnerからの適用経路を確認する。

## Coordinator判定（2026-09-01）

- Attempt 14を収集した。既存C1 Source／Test、Web／Runner TypeScript、C1局所Test、対象Lint、`git diff --check`は確認済みだが、Sourceの追加変更はない。
- 一時Signed HostのSynthetic拒否Evidenceは、現在のMacでOS境界を適用できることを示す。ただし、C1のWrite Scopeでは`main.ts`とHost接続を変更できず、現行Runnerの実起動経路から同じ拒否が適用されることは未確認である。
- したがってC1は`IN_PROGRESS`を維持し、`_accept`は実行しない。C2はC1受入後まで開始しない。Developer ID署名・notarizationは通常開発の着手条件にせず、実Runnerの署名済みHostによるEvidenceはAWOP-05-10-C1のRelease／実macOS試験で扱う。

## Coordinator起動経路監査（2026-09-01）

- `src/local-runner/main.ts`は現在、CLI／healthの入口であり、`process-group.ts`または`process-isolation.ts`を呼び出してTask processを起動していないことを確認した。
- そのため、Attempt 14で確認したApplication-level Policyと一時Signed HostのSynthetic Evidenceを、現行Runnerの実Taskへ接続済みとは扱わない。
- `main.ts`およびHost起動経路をC1へ追加することは、既存C1のWrite ScopeとAcceptance Criteriaを超える。実Runnerへの接続を進めるには、別の正式Ticketを作成するか、C1のScopeを明示的に調整する必要がある。現時点ではC1を`IN_PROGRESS`、C2を未着手のまま維持する。

## Coordinator Scope Correction（2026-09-01）

- 実RunnerのTask起動経路統合は、既存C1のWrite Scope外であることを確定し、親AWOP-05-08から`AWOP-05-08-I1`へ分離した。C1で`main.ts`またはHost起動経路を変更しない。
- C1の開発受入範囲は、C0のProcess GroupへLifecycle-owned Worktree、明示Environment allowlist、Path解決、child／grandchild継承を接続するPolicy部品と、その局所否定Testである。実RunnerへのComposite接続はI1の受入条件とする。
- Developer ID署名、notarization、配布、実Credential、Release用実macOS EvidenceはC1の着手条件にしない。現在のMacで実行した一時Signed HostのSynthetic拒否結果は、C1のOS境界実現可能性を補足するEvidenceとして扱うが、Production Runnerの有効化とは扱わない。
- Attempt 14は、C1の開発受入範囲とI1の実経路統合範囲を分離したうえで、既存C1 Source／Testと局所Validationを再評価する。

## PR #64 Review対応（2026-09-02）

C1の`DONE`は、明示Environment allowlist、Worktree Path Policy、child／grandchildへのApplication-level継承を意味する。任意のchildが`fs`／`open(2)`でWorktree外FileやCredential Storeへ直接アクセスすることをmacOSが拒否する、という意味にはしない。要件8.7のOS強制File／Credential境界は未完了のProduction Gateとして、[AWOP-05-10-C1](./AWOP-05-10-C1-macos-evidence-runbook.md)と[AWOP-05-08-I1](./AWOP-05-08-I1-runner-boundary-composition.md)で確認し、成立しない間はRunnerを`DISABLED`に保つ。

## Coordinator受入判定（2026-09-01）

- Attempt 15を収集し、`completed` Report、担当Summary、実差分を確認した。追加Source変更はなく、C1の既存Policy／Testを現Snapshotで再評価している。
- C1固有のPolicy、Task Worktreeへのcwd固定、明示Environment allowlist、Path境界、child／grandchild継承と否定Testは、Unit 11件・Integration 3件、Web／Runner typecheck、対象Lint、`git diff --check`の成功で受入条件を満たす。
- Signed Host Synthetic EvidenceはOS境界の実現可能性を補足するが、Production Runner HostへのComposite接続を示すものではない。実Runner経路の接続は`AWOP-05-08-I1`の受入条件として管理する。
- Developer ID署名、notarization、配布、実Credential、外部StagingはC1の通常開発受入条件ではない。
- 上記により本Ticketを`DONE`へ更新し、依存するC2の着手を許可する。親`AWOP-05-08`はI1を含むため`IN_PROGRESS`のままとする。

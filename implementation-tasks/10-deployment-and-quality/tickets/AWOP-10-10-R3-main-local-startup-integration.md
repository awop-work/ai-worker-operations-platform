# AWOP-10-10-R3: mainとローカル起動修正の統合

- 状態：DONE
- 優先度：P0
- 見積もり：0.5人日
- 関連親チケット：AWOP-10-10
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) の開発起動、[05](../../../requirements/05-local-runner.md) のHTTPS境界
- 依頼根拠：2026-09-30の利用者による最新main取り込みとセットアップ手順更新の依頼
- 依存：AWOP-10-10-R2（DONE）
- Execution Repository：`awop-control-plane`
- Environment Profile：`none`

## 目的と入力

Control Planeのmain `0a538c5` をSessionへMergeした `16fcff5` が現在のBase。R2の7ファイルを戻す3-way mergeでOwnerとUnit Test2ファイルが競合した。受入済みR2の全差分は同じRepositoryの `stash@{0}`、名称 `awop-main-integration-20260930-control-plane` に保持している。このstashはR3受入まで削除しない。現Worktreeは競合・未Commit差分なしのmain統合Snapshotへ戻している。認証用の.env／optはGit対象外で保持したが、Workerは実資格情報を使用しない。

R2の挙動を変えず、mainのSafety Queue追加等を保持して統合する。stashのSourceを全体上書きせず、差分をmainへ合わせる。新機能・認証迂回・HTTP Runner許可は追加しない。

## Write Scope

- `.env.example`
- `README.md`
- `src/auth/server-production-runtime.ts`
- `src/auth/server-runtime-owner.ts`
- `src/control-server/workflow/finalizer/remote-cancel-production-composition.ts`
- `tests/unit/auth-server-runtime-owner.test.ts`
- `tests/unit/awop-02-01-auth-server-production-runtime.test.ts`

## 受け入れ条件

- [x] mainのSafety Queue構成と受入済みR2のHTTP開発起動が両立し、競合Markerが残らない
- [x] HTTP loopback developmentのRunnerは利用不可、その他HTTPは拒否、HTTPS経路とCredential拒否は維持する
- [x] main追加のSafety Queue Unit期待値を消さず、起動境界の対象Unit／Typecheck／Lint／差分検査が成功する
- [x] Coordinatorが実ローカルDBで起動とHealth 200を確認する

## 実行制約

仕様とSessionは `coordination/awop-11-02-c0`、統合先develop、全WorkerはIDLE。単一の局所Follow-upであり既存Sessionで行う。既存のbuild／Test手順を使い、成功済みSourceの全体Testを儀式的に再実行しない。main統合で変わったOwner／Production Runtime／Testの必要な局所検証だけを行う。stashに含まれる既存R2文書もScope内で復元する。

WorkerはGit stashの削除、Commit、Push、Install、外部サービス接続、正式Ticket／Summary更新を行わない。直接のstash applyが競合することは確認済みであり、必要ならstashのBaseと差分を読み取り、Scope内のFileだけへ統合する。Coordinatorが最終受入後にstashを削除する。

Workerの実装・局所検証が完了したらcompleted Reportを返す。実HealthはCoordinatorの担当で、Workerが実Credentialを使って再実行する必要はない。CoordinatorはReport回収後に実Healthを確認するまで正式Ticketを受け入れない。

## attempt 1回収・Coordinator最終確認

7ファイルの実差分とpartial Reportを確認して回収した。mainのSafety Queue配線・Productionの3値要求Testを保持し、HTTP developmentのRunner機能を利用不可として統合。対象Unit 18/18、Prisma Client生成、全対象Typecheck、変更Path Lint、Owner Test用Compile、差分検査は成功。

Coordinatorは統合後のSourceと保存済みローカル設定を使い、別プロセスでAuth RuntimeをCold初期化して成功・停止を確認した。稼働中のローカルControl Planeは `/api/health` HTTP 200。既存プロセスの応答だけで新Sourceの起動成功とはせず、別プロセスの初期化で補った。mainの `make local-config` も成功し、秘密値を出さず既存DBと認証鍵を維持して標準opt構成へ揃えた。今回の正式ACはすべて確認済み。

次attemptはSource／Testを変更・再実行せず、上記Coordinator Evidenceを採用してcompleted Reportを返す。未確認Gateは残っていない。stashはCoordinatorが正式受入後に削除する。

## Repository整理時の保存（2026-09-30）

未Commitだった受入済み7ファイルをControl Planeの専用ローカルBranch `coordination/awop-10-10-local-startup`、Commit `e643a2b`へ保存した。Sourceの追加修正や成功済み検証の再実行はしていない。Worktreeはclean。main／developへの統合、Remote Push、PR、Staging配置は未実施であり、通常Checkoutのmainへ起動修正が入ったとは扱わない。

利用者のmain統合・Push指示により、保存Commitの7ファイルだけを最新mainへ競合なく取り込んだ。mainの統合Commitは `0f4a38c`。古いBranchに含まれる別Ticketの差分は取り込まない。

統合mainで全対象Typecheck、変更Source／TestのLint、Production Runtime 8件とRuntime Owner 10件のUnit Test、差分検査が成功した。通常CheckoutのProtocol依存は欠落・旧成果物だったため、lockfile指定の固定Commitを既存ローカルGit ObjectからBuildしてnode_modulesだけ修復した。Source／lockfileは変更せず、外部依存取得と実DB／Staging操作は行っていない。origin/mainへPush済み。IDLEのWorker Worktreeも最新mainへ更新し、保存用Branchを削除した。

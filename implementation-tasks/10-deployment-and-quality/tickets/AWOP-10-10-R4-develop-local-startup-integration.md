# AWOP-10-10-R4: developへ受入済みローカル起動修正を統合する

- 状態：DONE
- 優先度：P0
- 見積もり：0.5人日
- 関連親チケット：AWOP-10-10
- 依存：AWOP-10-10-R3（DONE）
- 対応要件：requirements/10-deployment-and-quality.md の開発起動、requirements/05-local-runner.md のHTTPS境界
- Execution Repository：`awop-control-plane`
- Environment Profile：`none`
- Group：AWOP-10-10
- Integration target：develop
- Group Branch：coordination/awop-release-demo-20261001
- Base：develop `d513d206`
- 所有者：Coordinator／割当Worker

## 目的・調査結果

利用者のローカル起動エラー修復依頼。mainの受入済みCommit `0f4a38c9` のHTTP loopback development起動修正がdevelopにはなく、Auth Runtime Owner起動が失敗する。Coordinatorの例外分類で、createRunnerAuthenticationがHTTP originを拒否してcreateRemoteCancelProductionCompositionからinitializeへ伝播することを確認した。DB接続とMigrationは正常。依存更新、固定Protocol dist生成、Prisma Client生成はCoordinatorが通常Checkoutで実施済み。

既存修正を最新developへ統合する。main全体をMergeせず、Commitの必要な差分を現在の構成へ適応する。developの初期解析・Conversation・追加Role等を保持する。HTTP loopback developmentではHTTPS専用Runner transportを利用不可とし、Web／認証／Project APIを起動できるようにする。HTTPS経路とその他HTTP拒否を維持する。RunnerをHTTPで実接続する要件は追加しない。

## Write Scope

- `.env.example`
- `README.md`
- `src/auth/server-production-runtime.ts`
- `src/auth/server-runtime-owner.ts`
- `src/control-server/workflow/finalizer/remote-cancel-production-composition.ts`
- `tests/unit/auth-server-runtime-owner.test.ts`
- `tests/unit/awop-02-01-auth-server-production-runtime.test.ts`

## 受け入れ条件

- [x] developの既存機能を保持して受入済み起動修正を統合する
- [x] developmentのHTTP loopbackでAuth Ownerを起動でき、Runner transportとそのHTTPS専用初期解析は利用不可になる
- [x] HTTPS経路・Credential拒否・非loopback HTTP拒否を維持する
- [x] 対象Unit、必要な型検査・変更Path Lint・差分検査が成功する
- [x] Coordinatorが通常ローカルCheckoutでCold起動とHealth 200、Webページのコンパイルを確認する

## 実行制約・検証分担

Workerは製品修正と局所検証だけを行う。既存Unitを再利用し、統合に伴う具体的なリスクの確認だけに絞る。同じSnapshotの成功済み全体Testを繰り返さない。実Credential、製品DB、外部サービス、Install、Commit、Push、PR作成、正式Ticket更新はWorkerの対象外。Coordinatorが実ローカル起動を確認する。

受入済みCommitを丸ごと上書きせず現在のdevelopへ適応する。衝突や実行エラーは同じTicketで継続する。正式仕様の拡張・公開Contract・Schema変更は行わない。

## Coordinator検証（2026-10-01）

Worker attempt 1の7ファイルの差分・ACとReportを照合して回収した。対象Unit 18件、変更Path ESLint、差分検査は成功。Worker側の型検査失敗はProtocol／Prisma生成物の不一致によるものだった。

通常Checkoutの既存lockfileに従う依存更新、固定Protocol Commitの既存ローカルSourceからのdist生成、Prisma Client再生成を実施した。Source／lockfile／DBの追加変更はしていない。DB Migrationは適用済み。Workerと同一の7ファイルSnapshotを専用ローカルBranch `local/awop-10-10-r4-startup`へ反映し、`npm run typecheck:web:run` と `npm run typecheck:control-plane-tests` が成功した。

通常CheckoutでControl PlaneをCold起動し、直接 `/api/health`、Web経由 `/api/health`、Projectページのコンパイルと応答がすべて200になった。HTTP loopbackでRunner transportを利用不可とし、developのHTTPS専用初期解析も起動しない。HTTPS経路・Conversation・追加Roleの配線は保持している。認証済みProject API操作はブラウザ再確認が残り、今回の起動受入と混同しない。

依存Sourceの一時展開コピーは削除済み。秘密値・Raw Log・ローカル絶対Pathは記録していない。Workerは次attemptでSourceやTestを変更・再実行せず、このCoordinator Evidenceを採用してcompleted Reportを返す。未完了の局所検証はない。Commit／Push／PRは未実施。

## まとめPR引渡し（2026-10-01）

[Control Plane PR #123](https://github.com/awop-work/awop-control-plane/pull/123)、develop宛て通常PR、Head `1453551`。最新Safety Worker／Project削除との統合後、Typecheck・対象Compile・関連30件・Lint・diff check成功。関連Webは[PR #26](https://github.com/awop-work/awop-web/pull/26)、Head `3f7e399`、Typecheck・関連53件・Build・CI成功。正式TicketとSummaryは[仕様PR #233](https://github.com/awop-work/ai-worker-operations-platform/pull/233)。Merge／Deployは未実施。

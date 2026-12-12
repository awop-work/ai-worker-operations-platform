# Rust 移植の互換性と検証

[基準コミット](baseline.json)の [機能と契約](feature-inventory.md) に対し、移植で維持する挙動と使える既存検証を記録する。ソースの照合と配布環境の確認は証拠を分ける。

## Rust移行の受入結果（2026-12-09）

G1ではStagingのRust Control Planeと署名済みRust Runnerを対象に、配布・登録引継ぎと旧版から移植した契約を、実機の記録と対象ソースの試験結果で確認した。StagingのControl Planeは `746520c`、Webは `68adf446`。Macには `9493804` のRunner 0.2.8を導入した。実S3を用意して行う復元試験は今回の受入範囲から外した。[Control Plane PR](https://github.com/awop-work/awop-control-plane/pull/184)・[Runner PR](https://github.com/awop-work/awop-runner/pull/76)・[Web PR](https://github.com/awop-work/awop-web/pull/58)

G2で旧TypeScriptのControl Plane、Runner常駐部、比較器、重複DBゲートと旧配布経路を撤去した。WebのNext.jsとRunnerのTypeScript解析器は現役。旧版11分44秒・Rust版35分38秒は条件が異なる既存のCI実績として記録し、同条件比較は移行完了の条件から外した。[中央PR](https://github.com/awop-work/ai-worker-operations-platform/pull/269)・[Protocol PR](https://github.com/awop-work/awop-protocol/pull/25)

通常起動での一般Task実行、それによって復旧対象を用意するFinalizer実機試験、実行中Codexの切断連動停止、失敗した初回解析の再実行UIは第2フェーズとする。

## 移行開始時の基準環境

- Control Plane の main／develop は同じ Git tree。Web は両ブランチが同じコミット。開発元は Control Plane／Web が develop、それ以外は main。GitHub の先端とローカルの参照は照合済み。
- 設定済みの VPS では Control Plane と Web の両サービスが稼働していた。現在のリリース先リンクを読み取り、リリース ID が Staging の成功記録と一致することを確認した。ソースは CP が `cc9e7d0`、Web が `4c61fc2`。完全な SHA を [baseline.json](baseline.json) に記録した。[Staging 成功記録](https://github.com/awop-work/ai-worker-operations-platform/actions/runs/39207071376)
- Production の最新 CP 配布は事前検証で失敗し、配布ステップは実行されなかった。成功記録のソースは CP が `033f0e0`、Web が `a4f0938`。ユーザーは上記 VPS とは別に稼働している Production 環境がないことを確認した。受入対象は稼働確認済みの Staging VPS とする。[Production 最新結果](https://github.com/awop-work/ai-worker-operations-platform/actions/runs/44933659732) [CP 成功記録](https://github.com/awop-work/ai-worker-operations-platform/actions/runs/39156125350) [Web 成功記録](https://github.com/awop-work/ai-worker-operations-platform/actions/runs/37867251664)
- Runner の main で宣言するバージョンは 0.1.31。GitHub Releases と署名済み配布の実行一覧は空で、調査端末にも導入はなかった。ユーザーは別に導入済みの Runner がないことを確認した。後続の受入は darwin/arm64 の署名済み配布物による導入で行う。
- Rust／Cargo 1.99.1 を基準とする。ターゲットは Control Plane が `x86_64-unknown-linux-gnu`、Runner が `aarch64-apple-darwin`。同じ検証用 Cargo.lock を使用し、macOS の実行と、Docker の Debian Bookworm・linux/amd64 上のオフライン Release ビルドを確認した。Linux の8入力で macOS と同じ結果を得た。コンテナの digest と検証用ロックは [baseline.json](baseline.json) に記録した。

## 既存ケースの再利用

| 保持する境界 | 現存する検証資産（記載のリポジトリ相対） | 担当・扱い |
| --- | --- | --- |
| Operation の ID・Digest・キー順・再送、UTF-16 の Worktree identity、versionと公開エラー | Protocol `tests/{operation-identity,task-worktree-identity,result-event-delivery,internal-api-contract,shared-contracts}.test.ts` | P2／P5。観測可能な成功値・エラーを共有する。JS の prototype 等を Rust にケース単位で複製しない |
| Runner の公開入力、取消し・Checkpoint受領・Map | Protocol `tests/{task-transport,remote-cancel-transport,task-checkpoint-receipt,code-graph-contract,initial-analysis-progress}.test.ts` | P3／P5。既存の入力を再利用し、Schemaで判定できる境界と順序・意味規則を照合する |
| Browser API の Cookie／CSRF、認可、削除確認と参照範囲 | CP `tests/integration/awop-02-03-role-permission/scope-and-admin-safety.test.ts`、Protocol `tests/{project-removal-contract,repository-scope-assessment}.test.ts`、Web `tests/project-settings/api.test.ts` と `tests/request-contract-approval/scope.integration.test.ts` | P4／P6／C2。型と純粋な入力検証は Protocol に集約し、実HTTP・認可は CP と既存Webで確認する |
| 単一の有効Claim、重複予約、親子の予約共有、受理済み操作の再開 | CP `tests/integration/{awop-06-02-claim-reservation-transaction,awop-06-09-r4-safety-product-paths}.test.ts`、`tests/integration/awop-07-10-production/child-task-replan.test.ts` | C4〜C6／C9。実 PostgreSQL の競合・永続化ケースを維持する |
| 暗号化済みArtifact、バックアップと復元世代、旧Credential失効 | CP `tests/integration/{awop-09-08-artifact-storage,awop-10-03-c0-backup-generation,awop-10-04-c0-restore-generation-invalidation}.test.ts` | C8／G1。合成データから既存形式の読み書きと復旧を確認する |
| Journal v1／Checkpoint v2、再接続、Git 結果不明 | Runner `tests/unit/{awop-05-06-operation-journal,awop-05-09-checkpoint-state,awop-05-09-reconnect-reconcile}.test.ts`、`tests/finalizer/git-finalizer.test.ts` | R1／R4／G1。新旧双方の読取、途中停止と外部結果の再照合を残す |
| 子孫Processの停止、Keychain、導入更新 | Runner `tests/unit/{awop-05-08-process-isolation,awop-05-03-keychain-store,runner-release-entrypoint,runner-app-uninstall}.test.ts`、既存 Runner Release workflow | R3／R8。macOS、署名、導入試験の責任は実機・Release に残す |
| 既存TS／JS解析の CodeGraphSnapshot v1 と初期解析の送信・停止 | Runner `tests/unit/initial-analysis/{static-code-graph,static-code-graph-worker}.test.ts`、`tests/integration/awop-09-19-c26-initial-analysis-git.test.ts` | R7。既存の解析ケースを比較用に使い、追加言語を導入しない |
| 既存CLI、設定、配布前検証、DB変更と切戻しの判定 | 中央 `scripts/local`／`scripts/deployment` の既存ケース | O1／O2／G1。入口・終了コード・失敗時の判断を確認する |

上記のうち、Protocol 固定版で旧実装の比較に使う既存5スイートを実行した。CP／Runner／Web の統合スイートと実DB・実機は今回の実行対象外。ケースごとの移植、共有fixtureへの統合、型による代替、重複廃止は、同じ挙動を確認できることを根拠に判断する。 [比較結果](contract-probe.md)

## 変更の追跡

M0 の基準から既存製品の修正や契約変更が出た時点で、対象の作業に以下の項目を追加する。同じ変更 ID で旧版の修正、Rust 対応、共有fixture、実配布を追跡する。

| 変更 ID | リポジトリ／旧版 PR | Rust 作業 | Fixture 改訂 | 配布版・状態 |
| --- | --- | --- | --- | --- |

基準 SHA、現行の入口と担当、旧版と合わせる境界、受入対象、両ターゲットの Rust 版を確認し、M0 を受け入れた。検証用 Cargo.lock は固定済み。製品ごとの Cargo.lock は、依存が確定する各リポジトリの作業で作成し、M0 のツールチェーンを適用する。[デプロイと非機能要件](../../../requirements/10-deployment-and-quality.md) [作業規約](../../../AGENTS.md)

## P6 の固定版

Protocol の作業ブランチ `codex/rust-protocol-contracts` を配布元とし、GitHub 上の先端が `a716dbb4c07967feb1737922408bedfc794b4164` であることを確認した。仕様の SHA-256 は `2e8ecbad0a8b9b57d6cbfffebd8c8f46d0d0df1c05a8da1151cabbadc4a679d8`。Rust `awop-protocol` 0.0.0 と TypeScript `@awop/protocol` 0.1.0 の成果物で、版情報のバイト列が一致した。TypeScript は Node と npm だけで Git アーカイブからビルドした。[Protocol の固定コミット](https://github.com/awop-work/awop-protocol/commit/a716dbb4c07967feb1737922408bedfc794b4164)

Control Plane と Runner の移植時は、次の Git リビジョンを指定する。

```toml
awop-protocol = { git = "https://github.com/awop-work/awop-protocol.git", rev = "a716dbb4c07967feb1737922408bedfc794b4164" }
```

Web の main と develop は同じ `08b9f112b3c9ba50a75e244546f23c09e1a7e2c0` を参照していた。Web の `codex/rust-protocol-adoption` で `package.json` と `package-lock.json` を新しい Protocol SHA に固定した。既存の型検査、Browser API 99件、参照範囲36件、製品ビルドを、同じ Git アーカイブから作った npm 成果物で確認した。

旧 Control Plane `26d9455` と Staging の基準ソース `cc9e7d0` で、認証成功、未認証、セッション更新、CSRF の Origin 拒否をローカルで確認した。旧 CP／Runner の TypeScript 依存と固定比較器は `11c5bc6ea5aac5b6b335536417daa01259e966be`。比較器の撤去は G2 に含める。検証範囲はローカルの固定ソースと成果物まで。

## 2026-11-27 のローカル検証

| 利用側 | 今回照合した Protocol の固定リビジョン |
| --- | --- |
| 旧版の比較器 | `11c5bc6ea5aac5b6b335536417daa01259e966be` |
| Web | `a716dbb4c07967feb1737922408bedfc794b4164` |
| 現行ソースの TypeScript Control Plane、Rust Control Plane、Rust Runner | `529b0604741e1a0a2aecc2216fad9d601eb772d6` |

固定アーカイブからパッケージを作り、後の2版をそれぞれ旧版と照合した。各版で共通入力35件、Runner／Browser の意味検証41件、Schema の形状25件が一致した。Rust と TypeScript の適合テストは3件通過した。アプリケーション側で判定する6件と、旧新 Control Plane・Runner の4構成での HTTP 検証はこの件数に含めていない。

受付停止に対応した旧 Control Plane の Next.js 製品ビルドと Rust バイナリを使い、使い捨ての PostgreSQL 16 に79件の移行を適用した。同じ DB とポートを使い、旧版→Rust 版→旧版の順に一つずつ起動した。旧版で停止した新規受付は、Rust 版の起動時と旧版への切戻し時にも停止していた。各段階で HTTP 200 と `X-AWOP-Admission: held`、DB の残件ゼロを確認し、Rust 版と切戻し後の旧版で受付を再開できた。

同じ合成セッションを3回の起動にまたいで使った。利用者情報、所属プロジェクト一覧、Request 一覧、Map、所属外プロジェクトの Request 参照の5経路で HTTP ステータスと JSON が一致した。所属する1件だけが一覧に現れ、所属外へのアクセスは拒否された。匿名のプロジェクト一覧と Request 一覧、Runner の Task Claim に対する OPTIONS と無効な POST の4経路も一致した。

切替を再検証するときは、隔離した DB に所属先と所属外のプロジェクトを1件ずつ用意する。旧版で取得したセッションを保存し、各版で次を確認する。

1. 受付停止前後に `/api/health` を読み、停止後に `X-AWOP-Admission: held` が付くことを確認する。新規開始を止めている間も、同じ Cookie で `/api/auth/me` と `/api/projects` を読める。
2. `awop-db check-drain-local` で残件を確認する。処理中の会話、委譲中または Runner が受領した初期解析は切替を止める。結果の適用や解析ドラフトの保存を確認すると先へ進める。
3. 現在のプロセスを終了し、同じ DB、固定した鍵、同じ受付停止ファイルで次の版を起動する。旧版へ戻すときも同じ順序で検証する。

同じ Mac と PostgreSQL で、受付停止中に認証済みの `GET /api/auth/me` を10回ウォームアップしてから60回ずつ直列に呼んだ。CPU はその60回の間のサーバープロセスの使用秒数、RSS は終了時の値。起動時間はプロセス開始から初回の正常なヘルス応答までで、約200 ms 間隔で観測した。

| ローカルで起動した版 | API 中央値 | API p95 | CPU | RSS | 起動 | 停止 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 旧 Next.js | 7.32 ms | 12.59 ms | 0.33 秒 | 249.8 MiB | 1,267 ms | 35 ms |
| Rust | 4.23 ms | 17.57 ms | 0.09 秒 | 30.8 MiB | 416 ms | 4 ms |
| 切戻し後の旧 Next.js | 5.58 ms | 6.83 ms | 0.25 秒 | 248.8 MiB | 1,145 ms | 38 ms |

旧版は Next.js の製品ビルド、Rust は macOS 向けのデバッグビルドを `--local-preview` で起動した。計測は各1回で、CPU と RSS の集計対象はサーバープロセスのみ。

### Control Plane と Runner の混在検証

PostgreSQL 16 に79本の移行を適用し、4構成にそれぞれ独立した DB を割り当てた。旧版と Rust 版の Runner の HTTP クライアントから、実際に起動した Control Plane の v1 API にローカル HTTPS で接続した。新しいセッションで PAUSED を確認してから、テスト対象の Runner を受付可能にした。

| Control Plane | Runner | Task 受領・結果再送 | 取消し・再接続 | Queue 待ち時間 |
| --- | --- | --- | --- | ---: |
| TypeScript | TypeScript | 成功 | 成功 | 5,174 ms |
| TypeScript | Rust | 成功 | 成功 | 557 ms |
| Rust | TypeScript | 成功 | 成功 | 152 ms |
| Rust | Rust | 成功 | 成功 | 679 ms |

- 同じキーで2回受領し、初回の `ACCEPTED` と再送の `DUPLICATE` が同じ Execution を指すことを確認した。別に用意した通常のリポジトリコマンドは終了コード1で終了した。各 Runner の結果形式で同じ結果を2回送り、Control Plane の `operation_results` に `FAILED` が1件だけ残った。
- 取消しの受け渡しを2件用意し、PR クローズとブランチ削除の観測結果をそれぞれ2回送った。Control Plane は Task を `CANCELED` にし、再取得時の待ち行列は空だった。外部 Git 操作の結果は合成データを使った。再接続後、旧セッションは `CLOSED` となり、旧セッションからの取得は HTTP 401 になった。
- Queue 待ち時間は DB の `eligible_at` から `claimed_at` まで。各構成1回で、プロセス起動とウォームアップの条件が異なるため、版間の性能比較には使えない。

### Web と署名済み Runner

同じ Web の製品ビルドを Chrome で開き、新旧それぞれの Control Plane でプロジェクト一覧、Request 一覧、Task 一覧、Map の4画面を描画した。ブラウザーからの削除要求は、不正な CSRF トークンが 403、所属外の Runner が 404、操作を許されたテスト用 Runner が 204 だった。検証中、Map の履歴だけが残るプロジェクトで Rust 版のダッシュボードが 503 になる差を確認した。現行 Map が未設定なら旧版と同じ 200 と `map: null` を返すように修正し、実 DB でも確認した。[Control Plane 候補](https://github.com/awop-work/awop-control-plane/pull/171)

Mac の隔離したホームで、署名検証済みの 0.1.31 のサービスを起動し、ローカルソケットの応答を確認して停止した。同じ Runner ID で署名検証済みの Rust 版 0.1.32 を PAUSED で起動し、旧版への切戻し後も登録情報と操作 Journal がバイト単位で一致した。この試験では保管済みの署名版を使い、テスト用ホームで版を選択した。候補ブランチでは、子プロセスがファイル記述子を継承した場合の起動ロック解除も修正した。[Runner 候補](https://github.com/awop-work/awop-runner/pull/69)

Runner 候補 `c64c112` の arm64 リリースビルドから、Developer ID 署名のみの 0.1.31 DMG を作成した。読み取り専用でマウントし、App・DMG の署名、VM ヘルパーの仮想化 entitlement、公証未実施を示す内外の manifest を確認した。旧版と同じバージョン番号のため、隔離ホームに別々のディレクトリを用意した。旧サービスの停止後、マウントした候補で PAUSED 起動と正常終了を確認し、旧版へ戻して登録情報と Journal の一致を再確認した。DMG の SHA-256 は `85defa901a55267cf6cb974c7b86cd14350460b2b9b0e17614b6ad32d4c2f9c8`。この時点では通常インストーラーを通していなかった。

続いて、Runner 候補 `050172c` に 0.2.0 を割り当てた。macOS 26 の Apple Silicon Mac で Developer ID 署名したアプリと DMG は、ともに Apple の公証とチケット検証を通過した。旧 0.1.31 の試験用インストールに対し、DMG 上のアプリの更新処理を実行した。launchd の PID とローカルソケットの応答から PAUSED を確認し、登録、操作 Journal、Task Checkpoint のバイト列が一致した。候補を停止して旧版に切り戻した後、旧版自身が同じ Runner ID・操作・Checkpoint を読み戻した。公証チケット添付後の DMG の SHA-256 は `2271b85fb352f512ee8f560a99c18d4f0e613d9278edc5e5dca8439b101504d5`。実 Staging での Task 実行は G1-A で確認する。

Control Plane 候補 `ac9b2f2` を Linux amd64 と Rust 1.99.1 でオフラインビルドした。同じバイナリから2回梱包したアーカイブはバイト単位で一致し、SHA-256 は `3b1c2004d05f4cf53f33b5d46ffc8e0e1084c67adb2df7d97ab550eb9305b411` だった。

### 切替の受入状況

5リポジトリの対象 main／develop の SHA は M0 の記録と一致した。Web・Protocol・中央配布検査の候補 CI のジョブ実行時間はそれぞれ10分45秒、15分52秒、9分56秒だった。CI の構成や実行機が異なるため、所要時間は言語間の速度比較には使えない。[基準の SHA と配布履歴](baseline.json) [Web CI](https://github.com/awop-work/awop-web/actions/runs/46002677846) [Protocol CI](https://github.com/awop-work/awop-protocol/actions/runs/46002680452) [中央配布検査](https://github.com/awop-work/ai-worker-operations-platform/actions/runs/46002684751)

### G1-A TypeScript Control Plane と Rust Runner

Staging の基準コミット `cc9e7d0` には `POST /api/runner/v1/tasks/lease-check` がない。上のローカル混在試験で使った TypeScript 版にはこの経路と新規受付停止を追加している。基準版のままでは Rust Runner は実行直前の Lease を確認できず、Task を起動しない。

P6 と R8 の成果物を揃え、旧版と異なるバージョンを持つ署名済み Runner を用意する。先に Lease 照会と新規受付停止に対応する TypeScript 版を Staging に配布し、稼働コミットと配布記録を照合する。Runner を PAUSED で導入して登録、Journal、Checkpoint を照合した後、対象を限定した Task で受領、実行直前の Lease 照会、結果返送、取消し、再接続を確認する。旧 Runner へ戻して状態を再照合し、使用した両コミット、配布物のハッシュ、結果を記録する。この段階は TypeScript 版で実施できる。

2026-11-29、1台の Mac を実 Staging に接続し、署名済みの旧 Runner 0.1.55 の登録、Rust 0.2.0 の PAUSED 導入と接続、0.1.55 への切戻しと再接続を確認した。Runner ID と登録ファイルは全段階で一致した。タスク履歴のない端末を使用し、Staging で実行した Task は 0 件。Task の受領・Lease 照会・結果返送・取消し・処理後の再接続が残る。[実機検証と配布物の照合記録](../../../implementation-tasks/summaries/2026-11/29/20261129T034800Z-g1-runner-staging-g2-protocol.md)

同日、検証端末のアプリと常駐サービスを0.2.0に切り替え、同じ登録情報でStagingに再接続した。旧0.1.55は切戻し用に保持している。[現在の稼働版とローカルControl Planeの移行](../../../implementation-tasks/summaries/2026-11/29/20261129T054852Z-rust-runtime-switch.md)

### G1-B Rust Control Plane の切替・切戻し

Rust 版の Project 削除は、承認済みの東京 S3 バケットへの署名付き転送を接続し、実 Staging で次の順に確認してから受け入れる。2 件の Project を含むバックアップと一覧、そのハッシュを保管し、1 件を通常の API で削除する。成功直後に元 DB を切り離し、一覧を再出力せず同じファイルとハッシュで隔離復元する。残る 1 件の DB 行・Artifact のみが復元されること、台帳を取得できない場合や処理中の ID が残る場合は復元が止まることを記録する。ローカル試験は転送サービスの条件付き書き込みを模擬する。今回のG1では、未準備の実S3を使う検証は利用者指定により対象外。[復旧手順](../../../operations/backup/control-plane-recovery.md)

2026-11-29（UTC）、StagingのDBを初期化し、Rust Control Plane `f72d5ef1` の配布と受付再開を確認した。新DBに検証用の `awop-demo` を作成し、署名済みRust Runner 0.2.0を再登録した。対象リポジトリの実行許可と、Runnerからのタスク一覧取得（0件）を確認した。現行版の `awop-db` で、保存済みTypeScript版の移行SQL全80件が現DBの履歴と一致した。旧版への切戻しとRust版への復帰は未実施。[VPSの配布記録](../../../implementation-tasks/summaries/2026-11/29/20261129T155647Z-staging-rust-cutover.md)・[再登録とDB互換の検証結果](../../../implementation-tasks/summaries/2026-11/29/20261129T173200Z-g1-g2-rust-staging-and-verification.md)

同日、現用Rust版で受付停止、残件0、再起動、データ照合、受付再開、署名済みRunnerのハートビートと一覧取得まで確認した。同じVPSの隔離DBでは、Rust → 旧TypeScript → Rust の2回の切替を通して受付停止と保存済みのOAuth処理を引き継いだ。現用Rust版のアーカイブとsystemd設定は、配布時のダイジェストと照合してVPSに保存した。[VPS検証記録と実測値](../../../implementation-tasks/summaries/2026-11/29/20261129T175545Z-vps-g1-g2-rehearsal.md)

2026-11-30（日本時間）、公開中のStagingを旧TypeScript Control Planeに切り戻す試験と、それに必要な旧アーカイブの確保をG1・G2の受入条件から外した。限定タスクの受領、Lease照会、結果返送、取消し、再接続は、StagingのRust Control Planeと署名済みRust Runnerで検証する。

同日、固定コマンドを `awop-demo` の `main`（`9c41d9d7`）に取り込み、Mac のチェックアウトで終了コード0を確認した。Rust Control Plane の受領・配信・Lease 照会・結果保存はローカルの PostgreSQL で確認した。VPS の登録コミットは `504a6944` で、現行コードマップと受領可能タスクは0件だった。[配布・検証結果と残作業](../../../implementation-tasks/summaries/2026-11/30/20261130T025218Z-g1-g2-staging-demo.md)

その後、Staging VPSをRust版 `c81dc98f` に更新した。VPSで固定コマンドが8.014秒で終了し、同ホストの隔離DBでは受領・配信・Lease照会・結果保存の試験が通過した。共有Stagingでは配布済み85ファイル、操作定義97件、DB移行80件を照合し、署名済みRunnerの認証付き一覧取得を確認した。共有プロジェクトの実行対象は0件で、Runnerによる実タスク完了は未確認。[VPSでの配布と検証](../../../implementation-tasks/summaries/2026-11/30/20261130T035806Z-g1-g2-vps-fixed-command.md)

同日、`awop-demo` の固定コマンドとControl Planeの専用配信・初回解析処理を撤去した。Stagingと署名済みRunnerによる通常タスクの受領・実行・結果返送は未確認。[撤去範囲と検証結果](../../../implementation-tasks/summaries/2026-11/30/20261130T093433Z-remove-staging-fixed-task.md)

複数 Project の DB と Artifact、外部バックアップからの隔離復元、通常処理が混雑した状態での安全処理も切替前に検証する。Staging と署名済み配布物の受入後、G2 で Control Plane の TypeScript 実装とともに、同版のビルド・配布・切戻し経路、移行用の比較器を撤去する。Web の TypeScript 配布は継続する。[Staging の切替手順](https://github.com/awop-work/awop-ops/blob/main/deployment/staging/README.md)

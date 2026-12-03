# classify-startup-registrations-dec02 実行Summary

- Task: classify-startup-registrations-dec02
- Worker: slot-1
- Attempt: 83876590-d465-4494-a8fc-a4ed5fca2eac
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T14:18:33.064Z

## 実行結果

旧 instrumentation.ts の実行時 export 11 個を列挙し、起動・終了と各 DI getter の主な呼出経路を分類した。Rust 側の Router 接続は確認できたが、全 getter の利用先について公開レスポンスまでの同等性を判定するには調査が残る。リポジトリは変更していない。

## 変更Path

- なし

## 検証

- git show 26d9455:src/instrumentation.ts; git grep による src・tests の呼出元調査: 実行時 export は 11 個。以下の行番号は旧版 26d9455、Rust は 81a55d6 を指す。
- 起動・登録: configureAuthServerRuntimeOwner、register: 旧 src/instrumentation.ts:178 は process の Symbol registry に owner を一度だけ登録し、同一インスタンスの再登録を許す。:436 の register は NEXT_RUNTIME=nodejs 以外では何もせず、未登録時は production owner を生成し start 後に Baseline bridge と終了 handler を登録する。Rust crates/awop-control-plane/src/main.rs:37-60,152-267 は引数・設定・DB・各 state を組み立て local_router に渡す。採否: Next.js の registry・register hook は旧実行環境固有で Rust に同名の公開操作は不要。Rust の起動は成功時 Ok(())、失敗時 Err を返す。
- Browser DI: getAuthServerRouteDependencies、getAdditionalRoleAssignmentsReadPort: 旧 instrumentation.ts:224 は開始済み owner の route dependencies、:235 は追加 Role 一覧 port を返し、未設定・不正時は例外。前者は src/app/api の Browser route 群、後者は src/app/api/projects/[projectId]/roles/assignments/route-implementation.ts:387-406 で利用。Rust main.rs:195-229 と http.rs:151-184 が BrowserState を各 Router に渡し、browser_roles.rs:187-205,245-265 は追加 Role を DB から読み assignments を返す。採否: getter 自体は置換不要、公開 HTTP 処理として採用。個々の Browser route の全レスポンス同等性は未判定。
- Baseline DI: configureBaselineAnalysisRouteDependencies、getBaselineAnalysisRouteDependencies: 旧 instrumentation.ts:259 は bridge を同一値でのみ再登録可能、:280 は登録済み bridge を返し未登録時に例外。:288-301 で owner.start の route から登録し、baseline-analysis/route-implementation.ts:700 と baseline-drafts/route-shared.ts:750 が読む。Rust http.rs:157-160,175 は browser と runner がある場合に analysis、browser がある場合に draft routes を接続し、browser_baseline_analysis.rs:28 と browser_baseline_draft.rs:24-32 に公開経路がある。採否: bridge 登録・取得は旧 DI 固有、HTTP routes は採用。条件未充足時の公開レスポンスの比較は未判定。
- OAuth DI: getAuthServerOAuthRouteDependencies: 旧 instrumentation.ts:304 は owner の OAuth bridge を返し、owner または bridge 不在時に例外。src/app/api/auth/github/start/route.ts:39 と callback/route.ts:68 が利用する。Rust main.rs:252-267 は設定された OAuth state を組み立て、http.rs:189-190 が oauth routes を接続し、oauth.rs:24-28 が start・callback を定義する。採否: getter 自体は不要、公開 routes は採用。設定不足時の HTTP 応答の同等性は未判定。
- Runner DI: getRunnerTransportRouteDependencies、getTaskTransportRouteDependencies: 旧 instrumentation.ts:327 は registration・authentication・remoteCancel・taskTransport 等の操作を検証して transport を返す。:378 はその authentication と taskTransport の frozen object を返す。Runner routes が前者を使い、commands/claim/route.ts:46 と messages/route.ts:47 が後者を使う。Rust main.rs:230-251 と http.rs:186-187 は RunnerSessionState と routes を接続し、runner_task_command_claim.rs:25 と runner_task_liveness.rs:39 に対応経路がある。採否: DI getter は置換不要、Runner HTTP 経路は採用。各 transport のレスポンス全体は未照合。
- 内部 Repository: getRemoteCancelReviewRepository: 旧 instrumentation.ts:318 は開始済み owner の cancelReviewRepository を返す。固定旧版の src 内ではこの export の製品呼出元は見つからず、tests/integration/awop-07-12-r6-remote-cancel-transport.test.ts:365 で直接 decide する。Rust http.rs:186-187、runner_session.rs:51-55,85-87,220-222 に Remote Cancel の公開処理と復旧入口がある。採否: テスト用の直接取得を公開関数として移植する根拠は確認できない。直接 decide と製品経路の結果同等性は未判定。
- 停止: stopAuthServerRuntimeOwner と通常シグナル処理: 旧 instrumentation.ts:396 は owner 不在なら戻り、存在すれば stop を待つ。製品の signal handler は :404-433 で NEXT_MANUAL_SIG_HANDLE=1 の場合に登録し、owner.stop 後 SIGINT=130、SIGTERM=143 で終了する。owner 側は src/auth/server-runtime-owner.ts:832-879 で worker 停止と DB 切断を待つ。Rust main.rs:341-357,447-468 は SIGINT/SIGTERM で graceful shutdown、worker 停止・join・pool close を待ち、run の結果に応じ ExitCode を返す。採否: 直接 stop getter は旧 DI・試験向け、通常終了処理は Rust main に存在する。
- 既存 control-plane-startup.tsv の読取と src/auth/server-runtime-owner.ts:620-708、Rust main.rs:281-340 の照合: 既存記録は safety queue、初期解析、Workflow・Finalizer・Remote Cancel 復旧、Artifact 回収の入口と初回時刻を分類している。旧 owner は Finalizer 継続と Remote Cancel 起動を await した後に各 worker を開始する。Rust は listener 構築後に各 worker を spawn する。TSV の全行に記載された個々の worker 実装・観測結果は今回独立に再検証していない。
- テスト実行: 実行していない。読み取り専用の調査として既存ソースと試験の呼出箇所を確認した。外部接続や新規環境の作成は行っていない。

## Findings

- 報告（未検証）: 通常終了のプロセス終了値は異なる。旧 instrumentation.ts:404-433 は手動 handler 有効時に SIGINT で 130、SIGTERM で 143 を指定する。Rust main.rs:28-35,341-357,447-468 は正常な graceful shutdown 後に成功終了を返す。
- 報告（未検証）: 起動時の処理順序は異なる。旧 src/auth/server-runtime-owner.ts:642-645 は保留 Finalizer 継続と Remote Cancel の開始を待つ。Rust main.rs:270-272,304-317 は listener を bind した後に両復旧 worker を spawn する。
- 報告（未検証）: Rust main.rs:447-466 は SIGUSR1 で新規実行受付を drain し、その後 SIGINT または SIGTERM を待つ。旧 instrumentation.ts:404-433 の終了 handler は SIGINT と SIGTERM のみを登録する。
- 報告（未検証）: Rust http.rs:157-160 は BrowserState があっても RunnerSessionState がなければ Baseline analysis routes を組み込まない。一方、同ファイル:175 は Baseline draft routes を BrowserState があれば組み込む。

## Follow-up

- 残る判定: Baseline・OAuth・Runner の各 getter について、依存関係が未設定の具体的な構成で旧 route の例外処理と Rust Router の fallback が返す HTTP status/body をソースから照合する。
- Browser route 群と Remote Cancel の直接 Repository 利用について、該当する Rust handler から永続化までを追い、具体的な公開挙動差の有無を確定する。
- 既存 startup TSV の各 worker 行を固定コミットの worker 実装と既存正常系試験に照合し、初回時刻・Heartbeat・停止条件の記録を独立に検証する。これらはソースで確定できる範囲であり、現時点で HTTP や実機の再実行は要求しない。

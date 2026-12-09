# review-g2-fixed-demo-rust-analyzer 実行Summary

- Task: review-g2-fixed-demo-rust-analyzer
- Worker: slot-1
- Attempt: fb4dc1fa-257e-480f-9138-1da97a6691c8
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-07T05:41:25.261Z

## 実行結果

Rustの固定Git解析からDraft生成までの通常経路と、Control Planeから受け取った命令を結合するテスト境界を特定した。実Demo、Runner登録、DB、外部接続には触れていないため、固定Demoでの実行成功とControl Planeへの結合成功は未検証。

## 変更Path

- なし

## 検証

- git status --short --untracked-files=no: 確認対象のRunner実装を含む多数の追跡済みファイルに未コミット変更あり。以下の判断は現在の作業ツリーに基づく。未追跡ファイルは確認していない。
- 対象Ticketと指定されたRunnerのソースを静的に確認: 読み取り専用で確認。テストやバイナリは実行していない。

## Findings

- 報告（未検証）: 【要件】C1は固定Commit 504a6944aec65b5cf4e03c5cf47ed052c132bc58 の実Git解析Draftを製品の初期解析経路へ渡すことを要求する。R2は合成SourceのCI回帰を固定Demo受入の代替にしないと定める（spec: implementation-tasks/11-release-plan/tickets/AWOP-11-02-C1-local-demo-initial-analysis.md、AWOP-11-02-R2-demo-creation-and-acceptance.md）。
- 報告（未検証）: 【観測】通常の入口はcrates/awop-runner/src/analysis/handler.rs:83のHandler::execute。元の命令JSONとdigestを検証し、binding::authorize、transport::execute、supervisor::prepare_draft、draft::from_snapshotの順に進む（同ファイル:92、:103、:171、:236、:272）。transportはJournalに結果を保存し、Draftの後にResultを送る（analysis/transport.rs:58、:147）。
- 報告（未検証）: 【観測】analysis/git_snapshot.rs:300のsnapshotは命令の完全なbaseCommitShaをcommitとして解決して一致を検査し、treeとGit objectを読む。SystemReadは固定の/usr/bin/gitと読み取り用引数を使い、ネットワークGit protocolを禁止する（同:25、:38、:83）。Snapshot::resultはGit tree由来の変更候補と検証済みcode graphをまとめ、analyzerIdをgeneric-gitとする（同:617）。
- 報告（未検証）: 【観測】現行の通常経路はGeneric Git部分だけで完結しない。supervisor::prepare_draftはsnapshot後に必ずlegacy_typescript::analyzeを呼ぶ（analysis/supervisor.rs:36、:61、:71）。ApprovedBridgeには実行ファイル、絶対パスのbundleとcwdが必要で、子プロセスにsourceをstdinで渡し、Protocolでgraphを検証する（analysis/legacy_typescript.rs:22、:73、:111、:165）。README.md:9はTypeScript構文解析にanalyzers/typescriptを使うと記載する。
- 報告（未検証）: 【観測】draft::from_snapshotは命令とsnapshotのbase・target commitおよびtreeの整合を検査し、ProtocolのMapChangeSetDraftを構築する（analysis/draft.rs:34、:143、:172）。Protocol依存はcrates/awop-runner/Cargo.toml:7でGit revision 37b68809a00e7fb0ffc5947f1807f5a3bfac3167に固定されている。
- 報告（未検証）: 【観測】命令のRunner ID、現行Session、期限、repositoryRunnerBindingId・Project・Repository・Runnerに一致するローカル登録、およびGit root・origin・基準branchの検証が必要（analysis/binding.rs:49）。通常起動ではbundleからInstalledAnalysisを取得できた場合だけ解析laneが起動する（src/main.rs:646、src/runtime.rs:1199）。この条件を満たさない場合、固定Commitが存在するだけでは通常経路を実行できない。
- 報告（未検証）: 【提案】後続の隔離テストでは、CoordinatorがControl Planeから受領した元の命令JSONと対応digestを入力として保持し、Runner crate内のテスト入口でHandler::executeに渡す。固定Demo cloneを指す隔離されたbinding store、対応Session、SystemRead、実Analyzer bridge、DraftとResultを捕捉するOutputを用意すれば、合成Draftを作らず、捕捉した生DraftとResultをCoordinatorの製品経路に渡す境界になる。Session、登録、期限、元のJSONのdigestを実際の命令と整合させる必要がある。
- 報告（未検証）: 【制約・未解決】外部integration testからはApprovedBridge.installedとHandler.supervisorがpub(crate)のため、提示された公開フィールドだけでは通常Handlerを直接構築できない（analysis/legacy_typescript.rs:23、analysis/handler.rs:67）。crate内テスト入口または別途明示的に設計された公開境界が必要。既存バイナリのbundle内Analyzerの具体的配置や、Coordinator側の受領・再投入コードは今回のread scope外であり確認していない。実行時に固定Demoのtree・sourceがサイズ制限を満たすかも未検証（analysis/git_snapshot.rs:10）。
- 報告（未検証）: 【差分】特にanalysis/binding.rs、draft.rs、git_snapshot.rs、handler.rs、legacy_typescript.rs、supervisor.rs、transport.rs、Cargo.toml、main.rs、runtime.rsは未コミット変更を含む。記載した挙動を既存コミット済みの状態と同一とは判断できない。

## Follow-up

- 固定Demo受入の実行段階では、隔離Runner設定とAnalyzer bundleを用意し、Coordinator側の命令受領・Draft／Result再投入境界を対象スコープに含めて確認する。

# review-g1-ci-build-parity 実行Summary

- Task: review-g1-ci-build-parity
- Worker: slot-1
- Attempt: abc85861-a5ad-4ae0-acc8-069e3f8416a5
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T03:44:02.244Z

## 実行結果

ローカルで比較できる候補は、旧Next.jsサービスの本番ビルドとRust workspaceのreleaseビルド。ただし生成物と対象範囲が異なるため、同一成果物の等価なCI工程とは断定できない。実測は行っておらず、同条件CI所要時間は未解決。

## 変更Path

- なし

## 検証

- 固定コミットの .github/workflows/ci.yml、package.json、Cargo.toml と指定された既存記録の読み取り: 完了。ビルド、テスト、CI起動、DB操作、外部接続は実行していない。

## Findings

- 報告（未検証）: 観測: 旧版 c19e46d の .github/workflows/ci.yml は check ジョブで npm run check を実行する。同版 package.json によれば、その準備で Prisma Client と保守・残りのRepository・テスト用JavaScriptを生成し、検査と通常テストの後に next build --webpack を実行する。Next本番出力とテスト・保守用 dist が含まれ、ビルドだけの工程ではない。
- 報告（未検証）: 観測: 7712161 は旧TS試験の基準として指定されているが、同コミットの通常 check と package.json の build はすでにRustを指す。TS側を測る際は npm run build ではなく、同版 package.json の明示的なTSスクリプトを使う必要がある。
- 報告（未検証）: 観測: Rust配布版 ecd2b5c7 の .github/workflows/ci.yml は cargo fmt、clippy、cargo test の後に cargo build --workspace --release --locked --offline を実行する。Cargo.toml の workspace は crates/awop-control-plane を対象とし、release成果物を生成する。先行工程がCargoキャッシュを温めるため、この最後のコマンド単独を空のtargetから測った結果は実際のCIステップ内のビルド時間とは異なる。
- 報告（未検証）: 提案: 本番サービスを起動可能な成果物へコンパイルする比較として、同一マシンの各固定ソースで、旧 c19e46d は事前に依存を固定・導入したうえで `npm run db:generate && npm run build:web:compiled`、Rust ecd2b5c7 は依存取得済みで `cargo build --workspace --release --locked --offline` を計時する。旧側はNext本番出力とPrisma Client、Rust側はworkspaceのrelease成果物であり、成果物の形式・対象機能・追加CLIの範囲は一致しない。CIの共通した目的に基づく近似比較として報告する。
- 報告（未検証）: 提案: 旧CIの準備・テスト用成果物を別に測るなら `npm run check:prepare`、Rust CIの全ビルド関連負荷を測るなら `cargo fmt --all -- --check && cargo clippy --workspace --all-targets --locked --offline -- -D warnings && cargo test --workspace --locked --offline && cargo build --workspace --release --locked --offline` を使う。前者はTSテスト等の生成、後者は検査・テスト実行を含むため、相互に等価なビルド時間ではない。
- 報告（未検証）: 提案: 計測前に同一OS・CPU・メモリ・並列度・電源状態、固定コミットと各ロック依存、Node/npmとRustツールチェーン、環境変数、利用可能なディスク容量を記録する。依存取得とインストールは計時外とし、npm依存・Cargo registry/git依存を事前に満たす。各試行は隔離された新規出力領域を使い、旧側の .next、dist、生成Prisma Client、増分コンパイル情報と、Rust側の CARGO_TARGET_DIR を初期化した状態を明示する。依存キャッシュは両者とも事前充填済みとし、OSファイルキャッシュは制御できなければその旨を記録して順序を入れ替え複数回測る。
- 報告（未検証）: 観測: docs/migrations/rust/compatibility-matrix.md:117 の既存GitHub PR記録は #180 が28分55秒、#181 が21分13秒で、最初のジョブ開始から最後のジョブ終了までを含む。後続ジョブの実行機とキャッシュは揃っておらず、ジョブ待ちや検査範囲も含むため、提案した局所ビルド時間とは別指標である。
- 報告（未検証）: 観測: ecd2b5c7 の通常同一リポジトリPRでは固定Runnerの取得・ビルドと合成デモが加わり、実行機はmacOS ARM64に限定される。Linux X64だけで実行するrelease archive再現性検査もある。GitHubのスケジューリング、認証付き取得、Runner側作業、DBやプラットフォーム条件を含むPR全体のwall timeは、ここで提案した単一マシンのビルドだけでは複製できない。
- 報告（未検証）: 未解決: 指定範囲には各ビルドの完全な入力・出力定義や実CIの初期キャッシュ記録が揃っていない。特にNext本番出力とRust workspaceの実際の配布対象の対応、Rust release成果物の具体的な一覧、および初期キャッシュ状態は追加確認が必要。

## Follow-up

- 両版のビルド成果物と配布対象を固定ソースで照合し、比較をサービス本体に限定するか、CIで生成される補助成果物まで含めるか決める。
- 比較条件を確定後、依存準備済み・出力キャッシュ空の隔離環境で各コマンドを複数回計測し、実GitHub PRのwall timeとは別に記録する。

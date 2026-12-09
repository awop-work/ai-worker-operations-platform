# review-rust-operational-docs-control-plane-20261209 実行Summary

- Task: review-rust-operational-docs-control-plane-20261209
- Worker: slot-1
- Attempt: e8c1e118-a079-4202-a807-317630894c39
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-09T06:26:33.317Z

## 実行結果

基準はローカル Git オブジェクト 746520c3c33217c98f1af234e45312ec38c6ba12。文書は既存差分を含む作業ツリーと比較した。現行手順として示された箇所に、配布版の Rust CLI・パッケージと食い違う記述がある。実 DB、実 Staging、外部サービスおよび範囲外のリポジトリは確認していない。

## 変更Path

- なし

## 検証

- git rev-parse、git status、git diff、git show、git ls-tree、git grep、および対象ファイルの読み取り: 基準オブジェクトと作業ツリーの差分、CLI、パッケージ構成を静的に確認。Git は sandbox 内の一時キャッシュ作成について警告したが、対象オブジェクトは読み取れた。コマンドやテスト、DB操作、ネットワーク操作は実行していない。

## Findings

- 報告（未検証）: README.md:103 — Mailpit の設定を .env.local に追加して Control Plane を再起動するよう案内している。一方、746520c の crates/awop-control-plane/src/main.rs:426 はプロセス環境の AWOP_MAILPIT_URL を読み、README.md:128 自身も Rust は .env を自動読込しないと説明している。Rust 起動時にこの手順だけでは設定が反映されず、ローカル招待メールを使えない。修正候補: Rust を起動するプロセス環境に設定する手順に変更し、旧 TypeScript 版の .env.local とは区別する。
- 報告（未検証）: docs/dev/migration-recovery.md:31-47, 69-85, 119-124 — 現行の移行・復旧手順が npm run db:validate、db:test:reset、Prisma CLI と旧 Node テストを前提にしている。746520c の package.json:5-16 にはこれらの npm script や Prisma 依存がなく、crates/awop-control-plane/src/bin/awop-package-release.rs:72-113 が配布するのは Rust バイナリ、README、migration SQL 等である。crates/awop-control-plane/src/bin/awop-db.rs:12-13, 83-124 には status-local、plan-local、check-local、apply-local、apply-dev がある。配布版の利用者は記載の検査・テスト・復旧コマンドをそのまま実行できない。修正候補: 現行の検査・適用を Rust CLI に合わせ、Prisma 固有の復旧操作は別途必要な環境と手動判断として切り分ける。未確認の復旧コマンドを代用品として断定しない。
- 報告（未検証）: docs/dev/migration-recovery.md:7, 47, 128 — 38 業務 Table と 00000000000001_awop_table_definitions が現行・最新だと記載している。しかし 746520c の prisma/migrations には 20261206010000_runner_request_preparation まで後続 migration が存在する。また 746520c の prisma/schema.prisma:1-10 は model を含むため、この文書が示す古い単一 schema と業務 Table 数を現行境界として固定する根拠にならない。運用者が後続 migration を想定外と判断したり、最新適用状態を誤認したりする。修正候補: 現行の migration tree を正本として案内し、38 Table 等は当時の Evidence と明示する。
- 報告（未検証）: docs/dev/demo-project-creation.md:16-26 — 固定 Demo の現行受入として npm run test:demo:acceptance と TypeScript の Demo 作成経路を指定している。これらは作業ツリーの package.json:31-33 に復元されているが、基準 746520c の package.json には存在しない。同文書:28-36 には Rust の固定 Demo 試験が別途示され、746520c の awop-db.rs:28-38 は Rust の create-demo-project-local を受け付ける。基準版では案内された npm 受入コマンドが存在せず、別実装による受入を現行版の証拠と誤認する。修正候補: 旧受入を過去の実施記録とし、現行の受入入口を Rust 試験の前提・コマンドに統一する。Runner 側の実行可能性は範囲外のため未確認。
- 報告（未検証）: docs/dev/staging-services.md:45-46, 65, 142-144 — Control Plane のローカル systemd unit、NODE_ENV=production と ExecStartPre、旧 Node 構成テストを現行手順として示している。746520c の Git tree には deployment/staging/systemd/awop-control-plane.service がなく、package.json に build:control-plane-tests と typecheck:control-plane-tests は存在しない。配布側の手順に従う利用者は unit と検査コマンドを見つけられず、OAuth の検査主体も誤認する。修正候補: 基準版の文書にある中央リポジトリの unit 参照へ戻し、基準版で使える検査だけを記載する。中央側 unit の実際の設定は今回の読取範囲外で未確認。

## Follow-up

- 実 Staging の unit・配布処理、Runner 側 Demo 試験、および Prisma 固有の復旧操作の代替可否は、この静的レビューでは未確認。
- 配布通知 workflow は中央 deployment の dispatch であることを確認した。通知自体を配布処理の実行結果とは扱っていない。

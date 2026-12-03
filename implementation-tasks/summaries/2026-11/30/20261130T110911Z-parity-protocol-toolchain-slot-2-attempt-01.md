# parity-protocol-toolchain 実行Summary

- Task: parity-protocol-toolchain
- Worker: slot-2
- Attempt: d56d00d1-1c5d-4a9b-adb4-b62cf5ea1d11
- Outcome: completed
- Execution Repository: protocol
- Updated At: 2026-11-30T11:09:11.545Z

## 実行結果

529b060 の静的調査では、Rust crate の直接生成に必要な Node/TS 実装は generate-rust.mts である。一方、統合 generate と CI の全体検証は probe、TypeScript 生成、固定 baseline 比較も実行する。以下の行番号はすべて 529b060 時点のもの。

## 変更Path

- なし

## 検証

- git rev-parse HEAD 529b060; git ls-tree / git show / git grep: 指定 commit の対象範囲を静的に確認。HEAD は別 commit のため、ファイル内容と行番号は git show 529b060 を使用。ビルド、テスト、外部接続は実行していない。Git は一時キャッシュを作成できない警告を出したが、読み取り結果は取得できた。

## Findings

- 報告（未検証）: 公開コマンド: `cargo run -p xtask --locked --offline -- contracts check` は catalog と参照を確認し、`contracts generate` は probe、Rust crate、TypeScript binding を順に生成する。`contracts verify --scope probe` は probe の再生成と8入力の比較、`contracts verify --scope all` は probe、両 binding の再生成比較、Rust test、TypeScript typecheck/conformance、Browser round trip を実行する。実装には個別の `contracts generate-rust` もある。根拠: tools/contracts/README.md:7-18、xtask/src/main.rs:51-75。
- 報告（未検証）: Rust crate の直接生成: xtask の `contracts generate-rust` は tools/contracts/generate-rust.mts だけを Node で起動する（xtask/src/main.rs:23-27、51-53）。同ファイルは schema catalog を読み、projection を作り、xtask の `internal-rust-generate` を呼び、Rust DTO と adapter を crates/awop-protocol/src/wire に出力する（tools/contracts/generate-rust.mts:8-15、135-164、196-214）。Rust 側は typify で生成する（xtask/src/main.rs:146-150、xtask/Cargo.toml:6-12）。したがって TypeScript binding generator や baseline comparator はこの個別生成の直接依存ではない。
- 報告（未検証）: 統合生成上の注意: `contracts generate` は Rust 生成の前に contracts.mts generate を必ず実行し、その後 generate-typescript.mts を実行する（xtask/src/main.rs:54-57）。contracts.mts は catalog 検査と Rust probe 検査を行い、openapi-typescript と Ajv standalone、および Rust の内部 generator で probe 成果物を作る（tools/contracts/contracts.mts:46-53、73-80、110-113、116-140）。また xtask 自体は既存の probe Rust 成果物を include する（xtask/src/main.rs:1-7）。個別 crate 生成経路と統合コマンドの前提は区別する必要がある。
- 報告（未検証）: TypeScript 向け生成: tools/contracts/generate-typescript.mts は Browser/Runner OpenAPI と schema catalog から bindings/typescript/src/generated の browser.ts、runner.ts、schemas.ts、validators.ts を生成する（同ファイル:7-18、74-81、110-130）。root package は `./wire` を生成された TypeScript binding に公開する（package.json:27-30）。これは Rust crate の直接 generator ではないが、統合 generate と verify all では必須である。
- 報告（未検証）: 再生成比較: tools/contracts/verify-generated.mts は Rust と TypeScript の両 generator を一時ディレクトリで実行し、ファイル一覧と内容を既存成果物に照合する（同ファイル:7-10、20-31）。これは固定 baseline との互換性比較ではなく、生成物の再現性検証である。
- 報告（未検証）: 固定 baseline 比較: CI は commit 11c5bc6ea5aac5b6b335536417daa01259e966be の archive を別途 build して AWOP_BASELINE_PROTOCOL_DIR に設定し、verify all を実行する（.github/workflows/ci.yml:12-13、53-69）。tools/contracts/verify-typescript.mts は baseline と current を別 process で評価し、Runner/Browser の共有 semantic 結果、serialization、fixture、および現在の生成 validator の構造判定を確認する（同ファイル:44-46、61-76、79-120）。conformance/v1/compare-common.mts は両 package に対して common と operation-identity の fixture を検証する（同ファイル:9-18、28-30、54-58；呼出しは verify-typescript.mts:85-91）。application-owned fixture は consumer 側検証に残る（verify-typescript.mts:44-46、120-121）。
- 報告（未検証）: その他の検証: tools/contracts/project-removal-round-trip.mts は build 済み Browser API で Rust wire の decode と TypeScript wire の encode を行う補助であり、xtask verify all は対応する Rust の ignored round-trip test を起動する（同ファイル:3-10、xtask/src/main.rs:65-70）。tools/contracts/contract-revision.mts は contract 入力と generator version から revision を write/check/stamp する別経路で、root build が stamp、CI が check を実行する（同ファイル:6-28、74-85、package.json:65-70、.github/workflows/ci.yml:66-69）。
- 報告（未検証）: manifest 上、tools/contracts/package.json は Ajv、openapi-typescript、TypeScript を固定し、root package は別の TypeScript と Ajv を持つ（tools/contracts/package.json:1、package.json:82-87）。CI は両 npm dependency を用意する（.github/workflows/ci.yml:48-58）。

## Follow-up

- なし

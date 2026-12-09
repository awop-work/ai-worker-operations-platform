# review-g2-control-plane-legacy-ci-closures-dec09 実行Summary

- Task: review-g2-control-plane-legacy-ci-closures-dec09
- Worker: slot-1
- Attempt: bd0a0f09-721a-4510-a7c9-596d6fb4f267
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-09T01:30:00.600Z

## 実行結果

指定された隔離候補を静的に調査した。必須Rustジョブから旧TypeScriptジョブへの依存はないが、手動DBゲートの維持とRust側の検証結果の照合を現行CI文書が求めている。ケースごとの対応と過去の試験結果は今回の証拠から確定できないため、手動ゲート全体を安全に削除できるとは結論できない。

## 変更Path

- なし

## 検証

- 指定された隔離候補の .github、package.json、tsconfig、README、scripts、tests、crates を読み取り専用で調査: 静的な参照関係を確認。制約に従いDB、テスト、外部接続、ファイル編集は実行していない。

## Findings

- 報告（未検証）: 観察: .github/workflows/ci.yml:20 の check は rust_contract の結果と条件付き synthetic demo の成功を確認する。request_intake_database_gate と database_gates は同ファイル:439、:483 で workflow_dispatch の場合だけ実行され、check に依存するが check の前提ではない。
- 報告（未検証）: 観察: request_intake_database_gate は build:repository、固定Runnerのセットアップ、専用DBを経由し、tests/fixtures/pr-integration-database.ts のコンパイル結果から request-intake-conversation.test.ts と cli-chat-intake.test.ts を起動する。.github/actions/setup-request-intake-runner/action.yml:54 は共有のNodeセットアップを使い、固定Runnerをビルドする。
- 報告（未検証）: 観察: database_gates の foundation、workflow、product は package.json:51 の build:database-gates を呼ぶ。scripts/quality/build-database-gate-tests.ts:5 は各 group の action.yml から対象を読み、必要なTypeScript出力と reset-test-database をコンパイルする。.github/actions/run-database-gate/action.yml:63 は必要に応じてDBをリセットし、Node/Jitiでソースまたは dist のテストを実行し、.github/scripts/assert-node-test-tap.awk で結果を検証する。
- 報告（未検証）: 観察: package.json:14–21、:27–28、:31–46、:48–51 の旧入口は、TypeScriptのビルド、import alias書換、Prisma生成、旧DBリセット、旧型検査、コンパイル済みテスト、architecture/file-size/classes検査へつながる。一方、標準の dev、build、start、db:migrate、lint、typecheck、test、check は同ファイル:12–13、:22、:25–26、:29–30、:38、:47 にあるRust入口である。
- 報告（未検証）: 観察: scripts/load/README.md:98、:168、:185、:388、:450 は npm script ではなく Jiti/Node の直接コマンドを案内する。scripts/load/synthetic-load.ts:4 は旧TypeScriptの admission、scheduler、metrics を参照し、scripts/load/staging-database-measurement-contract.ts:31 は tests/load のDB計測を起動対象に含める。tests/load は scripts/load の各モジュールを参照するため、片方だけの削除では旧入口が壊れる。現行Rust向けの同等の負荷計測入口は調査した crates 内では確認できなかった。
- 報告（未検証）: 観察: 共有ファイルの .github/actions/setup-database-integration/action.yml は .github/workflows/ci.yml:161 で必須Rustジョブにも使われ、Rust側は initialize-with-prisma=false を指定する。同 :79 の setup-node-dependencies は条件付き synthetic demo の固定Runnerビルドに使われる。run-rust-synthetic-demo action、prisma/migrations、標準Rust npm入口も維持対象である。
- 報告（未検証）: 観察: Rust側の既存検証には crates/awop-control-plane/tests/database_contract.rs:290 の migration retry、runner_session_http.rs:36、:1388 の復元後失効と同時失効、restore_database.rs:10 の復元時原子性、browser_auth_http.rs:253、:4617、:7299 の承認・会話関連コードがある。.github/workflows/ci.yml:350–403 は ignored を含む専用DB試験を明示実行する。README.md:128、:179–188、:224–238 はRustの起動、migration、backup/restore、DB検証コマンドを示す。
- 報告（未検証）: 提案: 必須Rustジョブへの参照だけを基準にする場合、旧手動ジョブ2件、専用の setup-request-intake-runner、run-{foundation,workflow,product}-database-gates、run-database-gate、TAP検証、旧ビルド・リセット・型検査・管理入口、およびそれらだけが使う設定・実装は、参照元を同時に整理する一まとまりの候補となる。旧負荷計測は scripts/load と tests/load と運用説明を合わせた別の削除単位とする。共有action、Rust入口、migrationは含めない。個別ファイルの最終削除前には残存参照の確認が必要である。
- 報告（未検証）: 未解決: .github/CI.md:13–25 は旧DB Gateの維持と、置換前の対象ケースのRust側検証結果の照合を記載する。Rustテストの存在は旧ゲート全ケースの同等性や成功を証明しない。負荷計測を削除すると記載済みのローカル／Staging計測手段も失われる。旧手動検証と計測を廃止できるか、また必要なケースの既存成功証拠があるかは未確認であり、最も広い安全な削除境界の確定を妨げる。

## Follow-up

- 旧DBゲートを廃止する判断に必要な、対象ケースと既存Rust試験の対応および成功済み結果を提示する。
- scripts/load と tests/load が提供する運用計測を廃止してよいか、または維持が必要な計測範囲を確認する。

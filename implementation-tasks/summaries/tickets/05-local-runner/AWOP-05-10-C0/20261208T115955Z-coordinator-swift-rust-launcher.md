# AWOP-05-10-C0 Swift HostからRust Runnerを起動

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `runner`
- Updated At: 2026-12-08T11:59:55Z

## 実行結果

Runner 0.2.7の配布元 `5375901` を基準に、Swift Hostに残っていた旧Node起動の分岐とビルドフラグを削除した。Hostと初期設定画面はRust実行ファイルを直接呼び出す。連なったシンボリックリンク経由でもRust実行ファイルを解決し、引数をそのまま渡す。Rust実行ファイルがない場合は、旧Nodeの配置があっても起動を拒否する。

## 変更Path

- `.github/workflows/runner-release.yml`。先行の配布検査の差分を同梱。
- `native/runner-host.swift`、`native/runner-onboarding.swift`、`native/runner-ai-agent.swift`、`scripts/build-runner.sh`
- `xtask/tests/native_launcher.rs`、Swift画面の既存テスト3件、旧Node起動テスト2ファイル
- `docs/architecture.md` の起動経路

## 検証

- Rustのネイティブ起動試験1件が成功。PATH、相対・絶対パス、空白を含む引数、Rust実行ファイルがない状態を確認した。
- Swift画面のテスト3件が成功。AIエージェント設定、初期設定、Repository操作の確認と再試行を検査した。初期設定のみ、サンドボックス内でmacOSの画面サービス接続に失敗したため、同じ試験をサンドボックス外で再実行した。
- Swift Hostの再ビルド後、既存のRust・解析器成果物を使って未署名Appを組み立てた。`release:verify` が成功し、配布物のCLIが `--help` を返した。基準版からのパッチ適用検査が成功した。

## Findings

- 同梱Node.jsはTypeScript／JavaScript解析に使用する。Runnerの起動に必要だった旧Node証明書オプションの試験を外し、Rust実行ファイルの起動試験に置き換えた。

## Follow-up

- 旧TypeScriptの業務処理を直接importする他の開発CI試験について、Rust側の検査を照合する。署名とGitHub上の必須CIは統合後に確認する。

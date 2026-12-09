# AWOP-10-02 G1のStaging配布準備

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `spec`
- Updated At: 2026-12-06T00:15:33Z

## 実行結果

Protocol PR #23はCI通過後にmainへ取り込み、`b597a4c9740b9072183f6d0a4fca5a33e1a1ea35` をControl PlaneとRunnerの両方のCargo依存に指定した。Control Plane PR #177はdevelop向け、Runner PR #70はmain向け。中央リポジトリのPR #264ではRust Control Planeの配布前検査と検証ツールを更新した。

## 変更Path

- protocolの `crates/awop-protocol/src/lib.rs` と `bindings/typescript/tests/conformance.test.ts`。追加された6件を含む契約カタログの期待件数を447件に更新した。
- control-planeとrunnerの `Cargo.lock` と各Rust crateの `Cargo.toml`。両者が同じProtocolを利用する。
- runnerの `.github/workflows/ci.yml` と `.github/workflows/runner-release.yml`。ビルド先の設定を実行機の割当後に移した。
- specの `.github/workflows/deployment-check.yml`。配布基盤の検証ジョブを既存のmacOS ARM64実行機に指定した。

## 検証

- ProtocolのRustライブラリ試験42件、TypeScript型検査、GitHub Actionsの契約検証が通過した。
- 配布基盤の配布契約検証とRust配布ツールの13件が手元で通過した。
- StagingのControl Planeは稼働中。読み取り専用で確認した時点では、`awop-demo` は1プロジェクト、タスク0件、READY 0件、実行可能なキュー0件だった。

## Findings

Runnerの最初のワークフローにはジョブ定義で使えない実行機コンテキストがあった。修正後にCIジョブが実行機に割り当てられた。中央リポジトリの検証ジョブは共有実行機が空いている間も未割当だったため、既存実行機のラベルを指定したコミットで再確認する。

## Follow-up

Control Planeと配布基盤のCI通過後にStaging配布を確認する。Runner 0.2.2は前回と同じこのMacでの署名・Apple公証を使い、既存登録を保持して更新する。タスクの受領、Lease、再接続、取消し、結果返送は実行可能な通常タスクがある時点で確認する。

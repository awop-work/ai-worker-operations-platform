# AWOP-10-02 Rust配布時に必要なビルド環境

- Worker: Coordinator
- Attempt: Stagingと本番に共通するRustビルドActionを照合
- Outcome: partial
- Execution Repository: spec、control-plane
- Updated At: 2026-12-05T15:28:47Z

## 実行結果

現行の配布はSelf-hosted Runnerで実行する。Rustでは指定バージョンのBookwormイメージでLinux amd64向けに依存を取得し、鍵ファイルを除去した後、ネットワークを切ったコンテナでビルドとパッケージ化を行う。配布物を2回生成して一致とSHA-256を検査する。Rustサービスの配布でも、既存の事前検査・配布処理に使うLinux版Nodeを同じジョブで準備する。

## 変更Path

- ワークフローと配布コードの変更なし。

## 検証

- `.github/actions/build-rust-control-plane/action.yml:29–82` とStaging／本番の呼び出し元を確認した。ビルドは同一ジョブ内の直接転送につながり、このActionにGitHubへの成果物アップロードはない。
- `crates/awop-control-plane/src/bin/awop-package-release.rs:162–175` のパッケージ検査はLinux amd64向けELF形式を確認する。VPSで使う動的ライブラリの互換性まではこの検査に含まれない。

## Findings

- Linux Runnerへ移す場合、VPSへ到達できる既存の許可済み送信元、固定RustとLinux版Node、現在のVPSとのライブラリ互換性を確認する。Dockerを外す場合も依存取得とネットワークを切ったビルドの境界を維持する。実際のLinux RunnerとVPSへの接続は未確認。[先行レビュー](../../../2026-12/05/20261205T114347Z-review-g2-deploy-linux-runner-boundary-slot-1-attempt-01.md)

## Follow-up

- 許可済みLinux Runnerと配布先の組合せを確認した後、同一ジョブ内のビルドと直接転送で検証する。

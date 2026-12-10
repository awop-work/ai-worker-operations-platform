# Staging配布先をawop-opsに切り替える準備

- Worker: Coordinator
- Outcome: partial
- Execution Repository: `awop-ops`、`control-plane`、`web`
- Updated At: 2026-12-10T01:26:16Z

## 実行結果

`awop-ops` に `staging` Environmentを作成した。配布ワークフローの3ジョブに専用ランナーグループを指定し、認証情報を再発行する手順とともにPR #1で `main` に取り込んだ（`1ad1167`）。ランナーグループのワークフロー許可を更新した際、GitHubでリポジトリの選択がクリアされたため、旧・新両リポジトリを登録し直した。最終確認では許可リポジトリは2件、許可するワークフローは旧2本と新Stagingの計3本で、専用ランナーはオンラインだった。

Control PlaneのPR #193とWebのPR #62で、`develop` へのマージ通知を `awop-ops` の `deploy-staging.yml` に向けた。両方ともドラフトで、現在の `develop` は旧配布先を使う。新しいStaging配布の実行は0件。

## 変更Path

- `awop-ops` — `.github/workflows/deploy-staging.yml`、`deployment/staging/README.md`
- `control-plane`、`web` — `.github/workflows/notify-staging-deploy.yml`

## 検証

- 通知スクリプトを模擬APIで実行し、`awop-ops` の `main` 宛てにマージSHAと対象名が送られること、SHA欠落時にエラーになることを両方で確認。移設先の配布CLIは各通知から該当する1サービスだけを選んだ。
- `awop-ops` の `npm run check:deployment`、`npm run test:deployment`（33件）、PR CI、各リポジトリの `git diff --check` が成功。再発行手順のシェル例は構文を確認した。
- WebのPR CI `check`、Control PlaneのPR CI `Rust Control Plane contracts` と `check` が成功した。
- 3件のPR作成後、`awop-ops` のマージ後とも、対象3リポジトリの通常・専用作業ツリーで `git status --short --untracked-files=all` の出力は0件。

## 残作業

利用者が移設先のリポジトリSecret 2件とStaging環境Secret 3件を登録し、両通知元のトークンに移設先でのActions書き込み権限を付ける。設定後に通知元PRをマージし、各マージSHAの配布結果を移設先のActionsで確認する。

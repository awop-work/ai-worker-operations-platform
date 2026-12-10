# 本番配布元の移設準備

- Worker: Coordinator
- Outcome: completed（移設先の設定と通知元のドラフトPR作成）
- Execution Repository: `awop-ops`、`control-plane`、`web`

## 実行結果

`awop-ops` に `production` Environmentを用意した。旧環境と同様に個別の保護ルールは設けていない。専用ランナーグループの対象は旧・新の2リポジトリ、許可するワークフローは各リポジトリの `main` にあるStaging・本番の計4本。本番有効化変数は移設先で未設定、本番EnvironmentのSecret登録は0件、本番配布の実行は0件だった。

| リポジトリ | 変更 | 結果 |
|---|---|---|
| awop-ops | 本番ワークフローの実行グループと配布元切り替え手順 | PR #2を `main` にマージ（`d713482`） |
| Control Plane | `.github/workflows/notify-production-deploy.yml` の通知先 | PR #194。 `main` 宛てドラフト |
| Web | 同名ワークフローの通知先 | PR #63。 `main` 宛てドラフト |

## 検証

- 両アプリの通知ステップを模擬APIで実行し、移設先の `main`、ワークフロー名、マージSHA、通知元を確認した。受信側のCLIは該当コンポーネントだけを選択し、通知側は不正なSHAやリポジトリを拒否した。
- 既存の本番有効化条件を比較し、全3ジョブのランナーグループを確認した。配布設定検査、既存の配布テスト33件、差分の空白検査、awop-opsのPR CIが通った。
- 両通知元のドラフトPRでも、Webの `check`、Control Planeの `Rust Control Plane contracts` と `check` が通った。
- 3件のPR作成後とawop-opsのマージ後に、3リポジトリの通常・専用作業ツリーで `git status --short --untracked-files=all` の出力が空であることを確認した。

## 残作業

両環境の通知先は各アプリでドラフトのまま。利用者が認証情報を登録して切り替えを決めるまで、既存の配布経路を維持する。仕様リポジトリには移設元の54ファイルすべてが残っている。旧配布経路の参照と、ローカル開発手順が参照するツールの移設先が確認できてから整理する。

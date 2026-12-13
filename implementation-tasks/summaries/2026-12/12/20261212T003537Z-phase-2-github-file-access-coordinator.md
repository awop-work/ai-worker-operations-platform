# 第2リリースのGitHubログインとファイル閲覧

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-12T00:58:47Z

## 実行結果

[要件レビューの2件目](../11/20261211T233428Z-phase-2-system-requirements-review-coordinator.md#2-githubの本人認証とファイル閲覧の用途が揃っていない)について、構成マップのファイル名からGitHubを別タブで開く方針に決まった。リンクは対象リポジトリ、マップの基準コミット、当時の相対パスで決める。AWOPは公開・非公開とも閲覧のために本文を取得・保存しない。リンクを押した履歴やGitHubでの閲覧結果も記録しない。任意階層の `.env` と `.env.*` は[現行の除外規定](../../../../requirements/08-maps.md#1312-repository解析の共通方式)を引き継ぎ、マップに載せずリンクも作らない。

AWOPの認証はログインとリポジトリ連携時の権限確認に使う。トークンの自動更新に失敗してもログインを維持し、連携時に再認可を案内する。[GitHub Appのアクセス喪失時](../../../../requirements/17-second-release.md#github-appがアクセスを失った場合)も連携情報と保存済みマップは残す。[別タブでの閲覧](../../../../requirements/17-second-release.md#githubでの閲覧と権限)はGitHubの認証と権限に従う。

## 変更Path

- [第15章](../../../../requirements/17-second-release.md#github認証と非公開リポジトリの連携)
- [検討ドラフト](../../../../archive/requirements/requirements-phase-2-draft.md#構成マップからgithubでファイルを開く)
- このSummary

## 検証

- GitHubとVercelの公式ドキュメントで、利用者の認証、トークンの更新、コミットを指定する固定リンク、公開範囲、プレビューの制限、Appのアクセス喪失時の動作を確認した。リポジトリへの外部接続、アカウント操作、製品の変更や動作試験は行っていない。
- 公開から非公開へ変更した場合、改名前の版を開いた場合、別リポジトリに同名ファイルがある場合、Project参加を解除した場合の閲覧条件を照合した。Appと本人の権限喪失、アクセス回復、自動更新の成否、再認可、ログアウトとの競合を確認例に加えた。RunnerとControl Planeで `.env` などの除外処理を確認した。目次と両文書のローカル参照・表・空白、`git diff --check` を確認した。
- awop-ops の `check-traceability`、`check-decision-mapping`、`check-open-decisions` は[従来のIDと依存関係の不一致](../11/20261211T233428Z-phase-2-system-requirements-review-coordinator.md#10-文書検査が想定する範囲と現在のid)などで失敗した。今回の要件2文書を名指しした指摘はなかった。

## Findings

[第1リリース](../../../../requirements/02-project-access.md#42-認証と参加)と[ADR 0005](../../../../decisions/0005-auth-session-boundary.md#provider設定とoauth-token)は本人確認後にトークンを破棄する。第2リリースではログイン中に限って暗号化して保持する。RunnerがPushやドラフトPR作成に使う認証は別に扱う。

[前回の方針記録](../11/20261211T151500Z-phase-2-second-review-decisions-coordinator.md#L203-L210)と本文で、公開ファイルを取得する認証の扱いに差があった。今回の決定により、AWOP内での本文表示と、そのためのAPI呼び出しは不要になった。

## Follow-up

正式要件への統合時は、01、02、04、09、12とADR 0005で本人確認、ファイル閲覧、RunnerのGit操作の記述を揃える。

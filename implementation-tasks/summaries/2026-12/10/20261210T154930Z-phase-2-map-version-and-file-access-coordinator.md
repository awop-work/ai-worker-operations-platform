# 構成マップとコードの版、非公開ファイルの閲覧条件

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-12-10T15:49:30Z

## 実行結果

[前回の引き継ぎ](./20261210T153943Z-phase-2-github-writes-and-map-files-coordinator.md)から、構成マップを開いたときの表示と本文の閲覧条件が決まった。最初に選択中のリポジトリの最新マップを表示する。ファイルを開くと、そのマップの基準コミットと相対パスに対応する本文を表示する。非公開ファイルを読むには、AWOPで対象Projectのマップを閲覧でき、本人のGitHubアカウントで対象リポジトリを読める必要がある。

## 変更Path

- `requirements/15-second-release.md`
- `requirements-phase-2-draft.md`

## 検証

マップの更新前後で表示する本文の版を切り替える例と、GitHubまたはAWOPの権限を失った後の取得拒否例を、既存の版管理・Project認可要件に照らして確認した。文書の参照と `git diff --check` を確認した。実機での検証は未実施。

## Findings

現行の構成マップ取得処理（`awop-control-plane` の `82266be`、`map_read.rs`）は版を読み取り、表示用の応答には現行版を含める。第2リリースでは過去の確定版も利用者が選べる。過去のマップでファイルを開くと当時の本文が表示され、アクセスの可否は本人の現在の権限で判断する。

## Follow-up

最新版を開いてから過去の版を選び、選んだ版のファイルを読めることを実装時に検証する。

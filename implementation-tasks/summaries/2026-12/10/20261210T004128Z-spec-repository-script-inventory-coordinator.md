# 仕様リポジトリにある実行ファイルと設定

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `spec`
- Updated At: 2026-12-10T00:41:28Z

## 調査結果

`main` の `b64053ee` を調査した。

| 用途 | 対象 |
| --- | --- |
| WebとControl Planeの共通配布 | GitHub ActionsのWorkflow 3件とComposite Action 1件、`deployment/` のShell 10本、配布定義2件、systemd unit 4件 |
| ローカル開発とDB | `Makefile`、PostgreSQL用Composeと初期化SQL、Node.jsとnpmの設定 |
| 運用と文書検査のCLI | 呼び出し口の `scripts/awop-ops`、Rustのバージョンを確認するCargoラッパー `tools/awop-ops/cargo`、同じCrateの `src/` にあるRust本体18件と統合テスト3件 |
| デザイン調査と試作 | `.agents/skills/ui-ux-pro-max/` のPython 4本と検索データ、`docs/design/references/awop-console-v7/` の動作する試作資料 |

ローカルにはGit管理外のビルド出力、過去の作業ツリー、外部の運用ツールを呼ぶMakefileリンク、ローカル設定ファイルもある。設定の中身は調査していない。

`tools/awop-ops/` はRust移植時の #260（`df512a9a`）で、このリポジトリの既存の配布・ローカル開発・文書検査を支えるCrateとして追加された。配布ワークフローとMakefileが直接使うため、これらを移設する場合はCrateと呼び出し口も同じ移設先に含める。

## 移設案

1. 共通配布、起動・検証コマンド、Docker設定を専用の運用リポジトリへ移す。兄弟ディレクトリにある別用途の `awop-ops` は変更しない。
2. 文書検査CLIは仕様リポジトリを読み取り対象として指定できるようにする。移設先で配布検証を通し、Stagingで通知とランナー割り当てを確認する。
3. WebとControl Planeの配布通知先、移設先のGitHub Actions Environment、認証、ランナーの利用先を揃えてから、旧配布ファイルを取り除く。本番への切替は別の運用判断とする。
4. 仕様リポジトリには要件、設計、チケット、Summary、手順、文書の図表を置く。デザイン検索ツールと動作する試作資料の保管先を分け、現行文書の参照先を更新する。Git管理外の作業ツリーと設定は、用途を確認してから移す。

## 検証

`git ls-files` と `git worktree list` で対象を確認した。両アプリの配布通知が仕様リポジトリへ向いていること、文書検査が仕様リポジトリの `package.json` を起点判定に使うことを現行ソースで確認した。この調査に伴う実行や設定変更は行っていない。

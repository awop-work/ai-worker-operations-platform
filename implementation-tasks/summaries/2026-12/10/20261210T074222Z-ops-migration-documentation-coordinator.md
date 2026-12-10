# 運用ツール移設後の文書整理

- 担当 Coordinator（手動）
- Outcome `completed`
- 対象 仕様、awop-ops、Control Plane、Web
- 更新日時 2026-12-10T07:42:22Z

## 変更とマージ結果

| リポジトリ | 更新した文書 | 取り込み先 |
|---|---|---|
| 仕様 | `README.md` に、ホームから開発エージェントを起動する手順と、`awop-ops` でアプリを起動する手順を記載 | main [#279](https://github.com/awop-work/ai-worker-operations-platform/pull/279) |
| awop-ops | `README.md` と `deployment/staging/README.md`、`deployment/production/README.md` に、アプリからの配布通知、認証設定の登録先、本番配布の有効化条件を記載 | main [#3](https://github.com/awop-work/awop-ops/pull/3) |
| Control Plane | `README.md` と `docs/dev/staging-services.md` の Makefile、CI、systemd、SSH事前確認の参照先を修正 | develop [#197](https://github.com/awop-work/awop-control-plane/pull/197)、main [#198](https://github.com/awop-work/awop-control-plane/pull/198) |
| Web | `README.md` に、Web単体の `npm run dev` と、Web・Control Planeを起動する `awop-ops` の `make dev` の実行場所を記載 | develop [#64](https://github.com/awop-work/awop-web/pull/64)、main [#65](https://github.com/awop-work/awop-web/pull/65) |

## 検証

- 変更した参照先と見出し、Makefile、配布通知・有効化条件を実ファイルと照合した。全PRで `git diff --check` が通り、変更対象はMarkdownのみ。awop-ops、Control Plane、WebはPRのCIも成功した。仕様PRにはCIの設定がない。
- Stagingは両方とも、通知元と対象SHAがdevelopのマージに一致し、配布ステップまで成功した。[Web](https://github.com/awop-work/awop-ops/actions/runs/48493639060)／[Control Plane](https://github.com/awop-work/awop-ops/actions/runs/48495837664)
- 本番は両方とも、通知元と対象SHAがmainのマージに一致し、検証と対象判定が成功した。本番配布は無効のためスキップされた。[Web](https://github.com/awop-work/awop-ops/actions/runs/48494090694)／[Control Plane](https://github.com/awop-work/awop-ops/actions/runs/48495757005)
- PR作成時とマージ後に `git status --short --untracked-files=all` を確認し、6件のPR用作業ツリーに差分がないことを確認した。通常の作業ツリーも取り込み済みのブランチに同期した。仕様リポジトリには既存の未追跡Summary 12件と本記録がある。

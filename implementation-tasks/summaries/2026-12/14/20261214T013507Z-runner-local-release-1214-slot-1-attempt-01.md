# runner-local-release-1214 実行Summary

- Task: runner-local-release-1214
- Worker: slot-1
- Attempt: 49d265e1-7df0-4550-99ee-85a395931ec9
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-14T01:35:07.296Z

## 実行結果

指定ブランチ chore/runner-release-local-only（9e82198）で手動リリース用Workflowを削除し、READMEの配布案内をローカルMacでの署名・Apple公証・DMG生成・検証手順に更新しました。本番公開は検証後に明示承認を得て別途行う旨を明記しました。変更は指定の2ファイルに限定し、未ステージ・未コミットで残しています。

## 変更Path

- .github/workflows/runner-release.yml
- README.md

## 検証

- git diff --check: 成功。空白エラーなし。
- git diff --exit-code HEAD -- .github/workflows/ci.yml package.json scripts/runner-release.sh: 成功。対象3ファイルはHEADと同一。
- ruby --disable-gems -ryaml -e 'puts YAML.load_file(ARGV.fetch(0)).fetch("jobs").keys' .github/workflows/ci.yml: 成功。YAMLを解析し、validateジョブを確認。
- bash -n scripts/runner-release.sh: 成功。構文エラーなし。
- git status --short --untracked-files=all: 手動リリース用Workflowの削除とREADME.mdの変更のみ。ステージ済み・未追跡ファイルなし。

## Findings

- 報告（未検証）: 残存するActions定義はci.ymlのみ。Rust・TypeScript・Nativeのテストと未署名配布物の生成・検証が維持され、正式リリース、署名・公証、DMG生成・検証、アップロード、本番公開の入口はありません。
- 報告（未検証）: requirements/05-local-runner.md §8.1と既存配布手順を照合し、正式配布入口をawop.appのRunner設定ページと明記しました。固定NodeアーカイブとKeychainの境界を維持し、署名済みアプリとDMGの検証引数、SHA-256確認手順を照合しました。
- 報告（未検証）: 指定どおり静的検証のみ実施しました。ビルド、署名、公証、DMG作成、配布、外部接続、Keychainアクセスは行っていません。

## Follow-up

- なし

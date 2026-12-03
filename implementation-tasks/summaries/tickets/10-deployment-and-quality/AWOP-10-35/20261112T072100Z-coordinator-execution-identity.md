# 実行識別の共通化

- Task: AWOP-10-35
- Worker: coordinator
- Outcome: 局所変更済み
- Execution Repository: control-plane

## 実行結果

通常実行と待機中の実行で重複していた現在の実行識別確認を共通化した。Project、Task、Claim、Runner、Sessionと世代の照合順を維持し、復旧世代の不一致は従来どおり別の理由で拒否する。

## 変更Path

- `src/control-server/workflow/execution-validity.ts`
- 対応するUnit Test 2ファイル

## 検証

- 製品・テストのTypeScript検査、対象ファイルのLint: 成功。
- Human Gate、Project境界と実行識別に関するUnit Test計72件、レビュー後に追加した検証を含む実行識別関連31件: 成功、skipなし。
- 通常・待機双方の識別不一致、Project期待値なしの横断照合、待機時の世代不一致、期待値の読取順と短絡を確認した。
- 独立レビューで具体的な回帰は見つからず、指摘された読取順と復旧世代のテストを追加した。
- 対象ファイルと検証コピーの一致、`git diff --check`: 成功。
- 実DB・競合の最終検証は後続の横断検証で行う。

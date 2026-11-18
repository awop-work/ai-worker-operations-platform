# Map承認の入力エラー

- Task: AWOP-10-35
- Worker: coordinator
- Outcome: 局所変更済み
- Execution Repository: control-plane

## 実行結果

Map Change Approvalの入力項目名を、人工的な`Error.cause`ではなく通常のエラーメッセージに記録するよう整理した。入力値そのものをメッセージに含めず、判定順序、Project照合、承認・拒否の判断を維持する。ディスクリプター確認で失敗した際に例外を作って直後に捕まえる処理も直接判定にした。

## 変更Path

- `src/control-server/analysis/map-change-approval.ts`
- `src/control-server/analysis/map-change-approval-evaluation-input.ts`
- `tests/unit/awop-08-09-c0-map-change-approval.test.ts`

## 検証

- 製品・テストのTypeScript検査、対象ファイルのLint: 成功。
- Map承認、Gate、表示に関するUnit Test 30件: 成功、skipなし。
- 入力の拒否順序と項目名、異なるProject、アクセサーとProxy、確認されていないEvidenceを検証した。
- 独立レビューで判定順序の変更は見つからず、指摘された診断と安全境界のテストを追加した。
- 対象ファイルと検証コピーの一致、`git diff --check`: 成功。
- 初回のテスト実行はAliasを解決できず実行前に失敗した。コンパイルとAlias書換え後に再実行し成功した。

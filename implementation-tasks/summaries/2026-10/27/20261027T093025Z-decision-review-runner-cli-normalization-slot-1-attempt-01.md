# decision-review-runner-cli-normalization 実行Summary

- Task: decision-review-runner-cli-normalization
- Worker: slot-1
- Attempt: 8f41d3c6-5fcd-4e16-94c9-a9be54187542
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-10-27T09:30:25.788Z

## 実行結果

指定ハッシュの CLI 正規化をレビューした。コード上、受理・拒否条件、エラー、操作の順序に具体的な挙動変更は確認できなかった。一方、共通化された応答 identity 検証には境界テストの不足がある。

## 変更Path

- なし

## 検証

- shasum -a 256 src/runtime/cli.ts tests/unit/awop-05-02-cli.test.ts: 両ファイルとも指定 SHA-256 と一致。
- git diff および対象ソース・テストの読み取り: 変更前後と関連実行経路を照合。契約に従いテストやビルドは実行していない。

## Findings

- 報告（未検証）: [P2] 応答 identity の各フィールドを個別に不一致にするテストを追加する — tests/unit/awop-09-22-c2-runner-cli-claim.test.ts:354、tests/unit/awop-09-22-c2-runner-cli-task-read.test.ts:260。現在、両テストが不一致として検証するのは operationId のみ。今回共通化された判定では、claim の action・projectId・taskId・runnerBindingId・client と、list の projectId・runnerBindingId・client もそれぞれ検証が必要であり、特に claim にだけ必要な taskId の比較が欠落しても既存テストは検出しない。各フィールドを一つずつ変更した有効な応答を返し、失敗終了と標準出力なしを確認するのが最小の補正。list は taskId を要求せず、正常な結果とサーバー拒否結果を従来どおり表示する挙動を維持する。

## Follow-up

- 通常の入力と Protocol が生成する通常の結果オブジェクトでは、in による taskId 判定は claim と list を区別できる。プロトタイプが外部から変更された環境での挙動は今回の証拠から問題として断定していない。

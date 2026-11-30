# control-verify-request-outcomes-20261105 実行Summary

- Task: control-verify-request-outcomes-20261105
- Worker: slot-1
- Attempt: fbcaac56-1c48-43a1-9eac-d4cd008ba394
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-05T10:15:57.622Z

## 実行結果

直接呼び出し元と認証経路を調査しましたが、移行は未実装です。既存差分を保持し、ファイルは変更していません。

## 変更Path

- なし

## 検証

- git status --short: 既存の広範な未コミット差分を確認。
- rg -l 'verifyRequest' src tests: 本番ルート、注入ポート、unit・integration テスト、および指定された2つの fixture に直接利用を確認。
- 対象テスト、型検査、lint、git diff --check: 未実行。実装変更を行っていないため、受入条件は検証されていません。

## Findings

- 報告（未検証）: runner-authentication.ts の verifyRequest は activeCredential、ownerForRunner、currentGeneration などを通じて認証エラーを生成します。これらの下位処理は credential 発行・接続・rotation などとも共有されており、verifyRequest のみを結果型に変更する際は transaction の rollback 動作を変えずに分離する必要があります。
- 報告（未検証）: 各ルートでは認証呼び出しの失敗と業務エラーの処理が接続されています。偽装された依存例外をルート固有の未知エラーへ送る変更と、principal ブランド・identity の検証を一緒に移行する必要があります。
- 報告（未検証）: これらの接続箇所を安全に一括移行し、必要なテストで確認するところまでは完了できませんでした。現時点で受入条件を満たしたとは判断できません。

## Follow-up

- 共有認証ヘルパーの結果型化と transaction 経路への影響を整理したうえで、全直接 caller・fake・fixture を一括移行し、指定の grouped validation を実施してください。
- 実DB並行性、ブラウザー、統合検証は契約どおり最終 grouped phase で実施してください。

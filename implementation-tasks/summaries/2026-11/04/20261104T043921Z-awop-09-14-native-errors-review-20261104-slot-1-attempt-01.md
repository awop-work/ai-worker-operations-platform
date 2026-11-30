# awop-09-14-native-errors-review-20261104 実行Summary

- Task: awop-09-14-native-errors-review-20261104
- Worker: slot-1
- Attempt: 5597e9c7-8b48-42a1-be68-74365dbb1267
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-04T04:39:21.198Z

## 実行結果

Task Comment の指定範囲を読み取り専用でレビューした。対象の独自エラーは削除され、検査済みの保存行の不正や偽装例外は安全に処理される。一方、保存後の表示名検証には既存のロールバック漏れがある。全利用側の追跡と認証依存先の HTTP 応答の完全な照合は、指定された読み取り範囲だけでは完了できなかった。

## 変更Path

- なし

## 検証

- git diff HEAD -- 指定された Task Comment、認証、テストの各範囲: 差分を静的に確認。テスト、型検査、DB、ブラウザーは実行していない。
- 先行 attempt の実行 Summary 確認: 対象 unit test 11件、限定型検査、Lint の成功と、広い型検査の失敗が報告されている。実行結果や限定型検査の設定は独立に確認できていない。

## Findings

- 報告（未検証）: 既存からの問題: src/control-server/persistence/task-comment-repository.ts:291 は作成行の authorDisplayName が空白または不正な値でも toRecord から返し得る。トランザクションはそのまま commit され、その後 src/app/api/projects/[projectId]/tasks/[taskId]/comments/route-serialization.ts:226 が表示名を拒否すると POST は 503 になる。利用者が失敗と判断して再試行すると重複投稿になり得る。表示名を含む返却行の検証を transaction 内で完了させ、作成後に不正な表示名が返るケースの rollback を確認することを提案する。
- 報告（未検証）: 観察: requirements/09-interface-and-artifacts.md:69 と AWOP-09-14 正式 Ticket は VIEWER を含む参加者の投稿、時系列表示、越境拒否を要求する。Route は既存の viewer 認可と Task の Project 照合を使い、対象 unit test は VIEWER、MEMBER、PROJECT_ADMIN と越境・不存在を扱う。
- 報告（未検証）: 観察: 指定範囲の Route は不正入力を 400 TASK_COMMENT_REQUEST_INVALID、CSRF 拒否を 403 TASK_COMMENT_CSRF_REJECTED、認証・認可拒否や Task 不存在を 404 TASK_COMMENT_NOT_FOUND、Operation 例外を 503 TASK_COMMENT_UNAVAILABLE に対応付ける。認証・認可依存先が返す 503 はそのまま通すため、その body は範囲外の依存先を確認せずには断定できない。
- 報告（未検証）: 観察: repository は Project と Task を指定した FOR UPDATE の後に最大 sequence を読み、作成行の toRecord を transaction callback 内で行う。tests/unit/awop-09-14-C0-task-comment-repository.test.ts:279 は挿入後の偽装例外と不正本文を返す作成結果について、メモリ上の rollback と安全な例外を確認する。integration test の重複 ID ケースは create 自体が失敗するケースであり、実 DB での作成成功後 rollback の証拠ではない。
- 報告（未検証）: 観察: 指定された Task Comment 実装内では旧エラー factory、コード別 wrapper、対象の巨大な混合条件は除去されている。repository および Route は依存先から投げられた旧エラーコード付き例外を既知の業務結果として扱わず、固定の安全な応答へ変換する。指定テストは偽装例外と秘密らしい文字列の応答漏れを検査する。
- 報告（未検証）: 未解決: repository と Web Operation の戻り値は HEAD の値そのものから status/value に変更されている。指定範囲内の Route と production composition は新契約に接続されているが、全直接利用側を検索するには指定範囲外のソースを読む必要があるため、戻り値契約の回帰がないとは断定できない。src/auth にも広範な差分があり、その全利用側の互換性もこのレビューでは未確認。

## Follow-up

- 作成後の不正な投稿者表示名による commit 後 503 を修正し、意味のある保存後 rollback テストを追加する。
- 全直接利用側と認証・認可依存先の HTTP body を確認できるよう、必要な読み取り範囲を指定する。
- 統合段階で専用テスト DB とブラウザーによる検証を実施し、限定型検査の設定と結果を確認する。

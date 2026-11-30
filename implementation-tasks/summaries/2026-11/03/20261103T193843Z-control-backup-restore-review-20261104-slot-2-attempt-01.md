# control-backup-restore-review-20261104 実行Summary

- Task: control-backup-restore-review-20261104
- Worker: slot-2
- Attempt: 4fe7f402-370a-4456-8c67-b62c6fda5cca
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-03T19:38:43.061Z

## 実行結果

指定範囲の差分と要件を読み取り専用でレビューした。確認できた呼び出し経路に具体的な回帰は見つからなかったが、範囲外の呼び出し元と型検査を確認できないため、レビューは部分完了。

## 変更Path

- なし

## 検証

- 指定範囲の git diff、実装、テスト、要件、Ticket、前回 Summary を静的確認: 実施。テスト、型検査、DB、外部サービスへの接続は実行していない。
- 前回 Summary の npm run typecheck:control-plane-tests: 前回実行は中断され、終了コード130。型検査の成否は未確認。

## Findings

- 報告（未検証）: 確定した回帰: 指定された範囲内では発見していない。src/control-server/backup/backup-restore.ts:523 の入力拒否は例外から REJECTED に変わったが、確認できた実際の呼び出し元 src/control-server/backup/backup-retention.ts:685 は REJECTED を検出して例外へ変換している。直接呼び出す範囲外の利用者や確立済み契約は、この調査範囲では確認できず、安全とも回帰とも断定できない。
- 報告（未検証）: 確認済み: 手動要求、Project、Generation、整合性の判定は副作用前に残り、復元は safety marker、DB、削除記録、Artifact、Generation 更新、marker 完了の順に進む。途中の port 例外は marker の unsafe 処理を試みて操作失敗になる。tests/unit/awop-10-03-c1-backup-retention-integrity.test.ts:329 と tests/unit/awop-10-04-c0-restore-generation-invalidation.test.ts:339 に順序、拒否、失敗の検証がある。
- 報告（未検証）: 検証上の不足: tests/unit/awop-10-04-c0-restore-generation-invalidation.test.ts:412 は DB 復元時の例外で unsafe 処理を確認するが、completeRestoreSafety の例外時に成功を返さず unsafe 処理を試みるケースは指定テスト内で確認できなかった。marker 完了が復旧の安全境界であるため、この分岐の局所テストが有用。
- 報告（未検証）: 構成・不要コード: 対象2ファイルは差分上合計で減少しており、新しい独立責務の追加に伴う分割の必要は確認できなかった。旧識別子の残存利用や互換性は指定範囲外を検索できないため、不要コードの全利用者確認は未完了。

## Follow-up

- 許可された追加の読み取り範囲で restoreBackupGenerationManually と削除されたエラー識別子の全呼び出し元・契約を確認し、REJECTED の処理漏れがないか判断する。
- 実装担当側で対象型検査を完了し、marker 完了時の例外ケースを既存テストに追加または既存ケースで検証する。

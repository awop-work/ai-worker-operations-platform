# control-backup-generation-final-review-20261104 実行Summary

- Task: control-backup-generation-final-review-20261104
- Worker: slot-3
- Attempt: 5400d294-460b-476a-a2b1-c53aa9bb9840
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-04T03:48:49.167Z

## 実行結果

指定範囲の現行差分とHEAD、要件、対象Ticket、直接利用側、テスト記録を読み取り専用で照合した。Restoreの失敗がPromiseの正常終了に変わる動作上の回帰を1件確認した。最終ファイルに対する過去の検証結果の適用と実DBでの整合性は確認できない。

## 変更Path

- なし

## 検証

- git diff HEAD -- 指定されたBackup実装・テスト: 差分を確認。テスト、型検査、実DB接続は契約に従い実行していない。
- 指定された3件のSummaryと対象ファイルの更新時刻を照合: 最新Summaryは対象型検査と16テスト成功を報告しているが、内容ハッシュや検査設定の完全な記録がないため、現在の全対象ファイルに適用されることを独立に証明できない。

## Findings

- 報告（未検証）: 動作回帰: src/control-server/backup/backup-restore.ts:523-535 は、不正な候補、Project scope違反、Restore Generation不一致、payload整合性エラーをcatchして { status: "REJECTED" } で正常終了する。HEADではこれらは例外として拒否されていた。直接呼び出し側が従来どおりawaitの成功をRestore成功と扱うと、実際には復元されていないのに後続処理へ進み得る。:557-559、:601にも途中の整合性失敗を正常終了へ変換する経路がある。src/control-server/backup/backup-retention.ts:685-696 はその結果を再び例外へ変換しており、標準Errorへの移行に際して導入された結果値・フラグ・変換処理が互換性を損ねている。提案: Restore自身が失敗を標準Errorで送出し、利用側でも正常終了と失敗を区別できるよう整理する。
- 報告（未検証）: 確認事実: requirements/10-deployment-and-quality.md:73-75は同一整合点、失敗時の既存成功世代保持、別鍵暗号化を要求し、:85は外部操作の個別承認を要求する。AWOP-10-03-C0-backup-generation-checksum.md:13-37は整合点、Checksum、削除記録、送信前暗号化を要求する。src/control-server/backup/backup-capture.ts:780-830の二重取得・比較、backup-generation-transfer.ts:48-103、:435-493の鍵検査と承認検査、および指定範囲内の保持処理をHEAD差分と照合した範囲では、前記Restoreの回帰以外に具体的な回帰を確認していない。
- 報告（未検証）: 確認事実: src/control-server/backup/backup-capture.ts:648-687の比較はDB bytes、Artifact metadataおよびbodyを含む。tests/unit/awop-10-03-c0-backup-generation.test.ts:437付近の合成テストは内容変更を拒否するが、body変更は先にchecksum変更として検出されるため、bodyのbyte比較単独を検証しない。
- 報告（未検証）: 確認事実: 指定されたGeneration・Captureの実装と3テスト内では削除された専用エラー型への残存依存を確認していない。指定範囲外の消費者は調査できないため、削除されたexportや例外分類への依存の有無は未確認。
- 報告（未検証）: 未検証: 最新Summaryは対象テスト16件と対象型検査の成功を報告しており、観測した対象ファイルの更新時刻はその記録以前だった。ただし時刻だけでは同一内容を保証できず、テスト設定の詳細も欠ける。実DBとArtifact保存先の同時更新下の整合性、および最終snapshotの必須DB integration gateは未検証。

## Follow-up

- Restoreの失敗通知を修正したうえで、直接呼び出し時のscope違反・Generation不一致・破損payloadがPromiseを拒否することを確認する。
- 最終snapshotの対象テストと型検査を実行し、専用テストDBで必須integration gateを実施する。指定範囲外の直接消費者について削除されたexportと失敗処理への依存を確認する。

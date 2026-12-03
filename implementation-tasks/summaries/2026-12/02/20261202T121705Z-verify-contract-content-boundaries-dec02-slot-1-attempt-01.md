# verify-contract-content-boundaries-dec02 実行Summary

- Task: verify-contract-content-boundaries-dec02
- Worker: slot-1
- Attempt: 0e44f285-9bea-42d9-8d28-0aa68f0e72fe
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T12:17:05.484Z

## 実行結果

指定コマンドを1回実行し、135ケースの比較結果と全差分条件を記録した。出力には基準データの受理結果が個別に示されていないため、その受理は確認できなかった。

## 変更Path

- なし

## 検証

- node [local path omitted] [local path omitted] [local path omitted] 終了コード0。入力135件。旧・Rustとも受理し項目差なし31件、ともに不受理101件、旧のみ受理1件、ともに受理しrepositoryIdsに差あり2件。入力指紋SHA-256: fa0e30bef2b54e0a4d42eec6b20e16a2b9932930b964027e1cd728d12cf94ed0。

## Findings

- 報告（未検証）: 受付の違い: project-slashは旧Protocolが受理し、Rustが不受理。
- 報告（未検証）: 項目の違い: extra-repo、second-repo-then-firstは双方が受理し、返されるrepositoryIdsが異なる。出力から具体的な正規化内容までは確認できない。
- 報告（未検証）: DB保存、HTTP配布、旧の全エラー内容との同一性は検査対象外。

## Follow-up

- 基準データを両実装が受理したことを確認できる個別の結果を提示してください。

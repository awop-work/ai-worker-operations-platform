# request-plan-replay-dependency-fix-20261031 実行Summary

- Task: request-plan-replay-dependency-fix-20261031
- Worker: slot-1
- Attempt: 1f172ec6-3a25-443f-b273-f0f9219a1162
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-10-31T15:45:45.147Z

## 実行結果

既存実装と要件を確認しましたが、Runner 結果受理の修正と回帰テストは完了していません。この試行ではファイルを変更していません。

## 変更Path

- なし

## 検証

- shasum -a 256 src/control-server/request/request-plan-control.ts src/control-server/persistence/task-plan-repository.ts: 両ファイルのハッシュがタスク契約に記載された値と一致しました。

## Findings

- 報告（未検証）: restoreGeneration と transaction を伴う Runner 結果受理では、通常経路の永続グラフ比較を通らず、既存 Plan を repository が返しても CREATED と報告されます。
- 報告（未検証）: 既存 Plan の replay でも workflow admission が必要です。判定時に早期 return すると admission を迂回するため、プロジェクトロック下でのグラフ照合、永続 Task ID の順序、replayed 結果を同一トランザクションで引き継ぐ修正が必要です。
- 報告（未検証）: 実装と要求された Runner 経路の統合テストは未追加です。テスト、型検査、lint、DB 検証は実行していません。

## Follow-up

- 既存の永続グラフ照合を transaction 内の admission に再利用し、作成と replay の結果を区別したうえで、指定の実 DB 回帰ケースを追加してください。グループ検証は契約どおり Coordinator が実行してください。

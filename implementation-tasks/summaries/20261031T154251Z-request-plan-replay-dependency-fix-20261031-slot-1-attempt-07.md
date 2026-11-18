# request-plan-replay-dependency-fix-20261031 実行Summary

- Task: request-plan-replay-dependency-fix-20261031
- Worker: slot-1
- Attempt: a71dafe4-230a-455e-a986-bcbe43b68950
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-10-31T15:42:51.975Z

## 実行結果

Runner の transaction 経路を調査しましたが、実装修正と要求された回帰テストは完了していません。既存差分は保持し、この試行による変更は残していません。

## 変更Path

- なし

## 検証

- git diff --check -- src/control-server/request/request-plan-control.ts: 成功。既存差分を含む対象ファイルの空白エラーなし。
- shasum -a 256 src/control-server/request/request-plan-control.ts src/control-server/persistence/task-plan-repository.ts: 両ファイルとも契約に記載された作業前 SHA-256 と一致。
- テスト・型検査・Lint・DB integration: 指定に従い未実行。Coordinator によるグループ検証が必要。

## Findings

- 報告（未検証）: Runner の restoreGeneration と transaction を伴う経路は既存グラフの照合を迂回し、既存 Plan を CREATED として返す可能性があります。
- 報告（未検証）: 既存 Plan の照合後に早期 REPLAY を返すだけでは、従来の Workflow admission が再送時に実施する権限、Generation、Impact、Queue の検証を省いてしまいます。安全な修正には、永続グラフの ID 対応と照合、Workflow admission、CREATED／REPLAY の判定を同じ transaction 内で接続する必要があります。
- 報告（未検証）: 実 Runner result admission の同一・変更グラフ、旧 ID、並行作成に関する実 DB 回帰ケースは未追加です。

## Follow-up

- transaction 内の Workflow admission を維持したまま、永続グラフ比較と再送結果の判定を Repository に接続し、要求された実 DB 回帰ケースを追加してください。
- 完成した変更に対し、Coordinator が指定のグループ unit・型検査・Lint・分離 DB integration を実行してください。

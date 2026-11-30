# native-error-intake-cross-review-20261103 実行Summary

- Task: native-error-intake-cross-review-20261103
- Worker: slot-1
- Attempt: 981219fd-80db-45bc-903d-4e77e5884875
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-11-02T16:34:40.092Z

## 実行結果

候補と現行ファイルの基準ハッシュを照合し、検証エラーの公開・内部伝播に互換性上の問題を確認した。全候補の詳細レビューと実DB・IPC検証は完了していない。

## 変更Path

- なし

## 検証

- baseline.json の全ファイルについて現行ファイルの SHA-256 と候補を読み取り専用で比較: 全27ファイルの現行ハッシュが基準と一致。候補は25ファイルで差分があり、Runnerの2ファイルは同一。差分出力の一部が切り詰められたため、全差分の詳細照合は未完了。
- テスト・DB・IPCの実行: 契約で禁止されているため未実行。提示された過去のテスト成功は独立に再検証していない。

## Findings

- 報告（未検証）: [P1] 構造化結果への移行で、既存のthrowing APIと永続化呼出し側が利用できた検証詳細の形が変わる。Protocol候補 runner-api/task-contract-schema.ts:670 は既存の code・field を持つエラーを通常の Error に置き換え、request-intake-contract.ts:315 と runner-conversation-contract.ts:1601,1718 はネストされた失敗を汎用メッセージに変換して詳細を cause に移す。Control Plane候補 src/control-server/persistence/task-contract-repository-input.ts:249 および task-contract-version/store.ts:351,385 も code・field を Error 自体ではなく cause に置く。ユーザーが許容したのは公開エラーconstructorの互換性破壊であり、既存機能と具体的なschema-field検証詳細の維持までは免除されていない。旧呼出し側が error.code／error.field またはトップレベルのメッセージに依存する場合、入力不正の識別・表示が失われる。構造化結果を信頼された内部境界で明示的に変換し、各公開・内部呼出し側で必要な code、field、メッセージを保持する移行を確認すべき。
- 報告（未検証）: テスト上の盲点: Protocol候補 tests/task-contract-schema.test.ts:37 は新しい結果APIを検証する一方、既存throwing APIの code・field とネストされたメッセージの維持を検証していない。Control Plane候補 tests/unit/awop-03-05-d0-contract-version-store.test.ts:112 は新しい cause のみを期待し、既存呼出し側への影響を検出できない。例外の文言を偽装した外部callbackをPROCESS_FAILEDへ落とすRunner候補 tests/unit/conversation-failure-diagnostics.test.ts:94 の検証は有用だが、信頼された実際のschema失敗が全経路で同じ詳細に到達することとは別の確認が必要。
- 報告（未検証）: 観察: Protocol候補 runner-api/request-intake-contract.ts:266 は MISSING_FIELD を Runnerの INVALID_FIELD に写像し、既知fieldを伝播する。Runner候補 src/runtime/request-intake-conversation.ts:80 はその結果を受け取る。ただし、全ての入力・複数エラー時の優先順・例外経路で旧挙動と一致するとまでは確認できていない。
- 報告（未検証）: 観察: Control Plane候補では不正Contractの検証が transaction 開始前に行われる経路があり、tests/unit/awop-03-05-d0-contract-version-store.test.ts:112 は偽transactionでそれを確認している。実DBでのProject・Evidence認可、保存途中の失敗時の両側rollback、競合、Version・digest整合性は未検証。要件 requirements/03-request-contract.md:177 は仕様と影響解析の同一transaction保存を要求する。
- 報告（未検証）: 未確認: 実Runner processの中断・終了・一時workspaceのcleanup、および認証済みRunnerとControl Plane間の実IPCでの拒否結果とfield詳細の伝播。提示された focused test の成功だけではこれらを実環境で確認したことにはならない。

## Follow-up

- 全候補差分をファイル単位で再照合し、特にthrowing APIの既存利用者に必要な code・field・メッセージの移行方針を確定する。
- 認可失効、異常入力、保存途中の失敗、競合、digest不一致について専用実DBテストを実施し、実IPCとprocess cleanupを統合Snapshotで検証する。

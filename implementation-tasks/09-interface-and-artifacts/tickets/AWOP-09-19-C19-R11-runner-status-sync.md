# AWOP-09-19-C19-R11: 初期分析とプロフィールのRunner状態同期

- 状態：DONE
- 優先度：P1
- 見積もり：0.5人日
- 対応要件：requirements/09-interface-and-artifacts.md §14.3、利用者追加指示
- 対応AC：該当なし（利用者追加指示）
- 依存：AWOP-09-19-C19-R6、AWOP-09-19-C19-R10

## 目的

初期分析のRunner表示が古い一覧取得時の状態に固定され、プロフィールの最新接続確認・受領状態と食い違う不具合を修正する。

## Write Scope

- Web: src/app/current-user/RunnerAvailabilityControl.tsx、runner-availability-state.ts。
- Web: src/app/project-maps/project-maps.tsx、project-maps-api.ts、project-maps-logic.ts。
- 対応tests/project-maps、tests/current-userの局所検証。
- 対象Ticket・Summary・README・実行順、要件09の該当箇所。

## 受け入れ条件

- [x] モーダルと開始確認はプロフィールと同じ本人Runner Availability API・表示判定を使う。古い一覧statusを最新状態の代用にしない。
- [x] モーダルを開いている間とプロフィールのRunner表示中は5秒間隔で再取得する。解析進捗の既存取得と離脱後の解析継続を保持する。
- [x] 本人の停止・再開・手動再取得はモーダルの再取得へ通知する。APIによる本人認可、CSRF、Version照合を変更しない。
- [x] 状態不明・取得失敗・利用不可時は開始を許可しない。状態変更で古い確認・取得応答を無効にする。操作前のGETが操作後の結果を上書きしない。
- [x] 関連API／interaction／render Test、型検査、Lint、diff checkを通し、ローカル実行Webへ反映する。

## 対象外

Runnerの状態変更・データ更新を伴う実機テスト、Serverの状態判定や権限変更、Runner再配布、Commit・Push・PR。

## 検証

本人Availability APIの参照、接続途絶・読取失敗、停止通知と確認無効化、再開と新規確認、遅延GET／操作／離脱の競合、既存解析とCLI未確認の回復。

受入記録：[Summary](../../summaries/tickets/09-interface-and-artifacts/AWOP-09-19-C19-R11/20261006T194858Z-root-acceptance.md)。関連126件、型検査、Lint成功。ローカルWebへ反映済み。

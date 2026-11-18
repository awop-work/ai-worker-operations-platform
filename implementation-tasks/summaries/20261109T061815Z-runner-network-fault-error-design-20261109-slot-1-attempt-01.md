# runner-network-fault-error-design-20261109 実行Summary

- Task: runner-network-fault-error-design-20261109
- Worker: slot-1
- Attempt: 86aebeb8-4569-4e62-bc08-7bd617197d72
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-09T06:18:15.232Z

## 実行結果

読み取り専用で例外の生成箇所、復旧時の分類、Fake adapter、シナリオ呼び出し元を追跡した。公開側は固定メッセージを持つ標準 Error、復旧段階は戻り値に置き換えるのが最小の変更案。実行・変更は行っていない。

## 変更Path

- なし

## 検証

- 指定された Runner ファイルと要件・Ticket の読み取り、rg による参照追跡: 実施。テスト、ソケット、Git、Native 操作、外部接続は契約に従い未実施。

## Findings

- 報告（未検証）: 観測: tests/fixtures/awop-12-05-runner/macos-network-service-fault.ts:109 の factory は固定 message、code、restoreFailureCode を持つ凍結済み plain object を返し、fail、networksetup の reject、タイムアウト、復旧失敗で投げる。同ファイル:129 の guard はタグと文字列型を確認する。初回 inspect と停止処理の catch は guard を通った例外を再送出し、その他を NETWORK_CONTROL_FAILED に正規化する。経路照会の catch は ROUTE_INSPECTION_FAILED に正規化する。
- 報告（未検証）: 観測: 同ファイル:464 の復旧待機は SERVICE_NOT_FOUND と ROUTE_INSPECTION_FAILED だけを一時状態として再試行する。その他の inspect 失敗はそれぞれ INSPECT_SERVICE、INSPECT_ROUTE、対応変更は SERVICE_MAPPING、別経路は ROUTE_MISMATCH、期限超過は TIMEOUT。停止時と復旧時の両方で選択 service/device、復旧時の hardware port と route を検査する。内部の MacosNetworkRestoreStageError はこの段階を restore に伝えるだけである。
- 報告（未検証）: 提案: 公開 factory は固定メッセージを持つ new Error を返し、code と任意の restoreFailureCode を固定値として保持する。guard と型を標準 Error 用に更新し、同 factory を使う Fake adapter と全 assertion を同時に更新する。任意の adapter error を retryable と判定しない。標準 Error の stack にローカルパスが入るため、外部に渡る例外では stack の削除または安全な固定化を検討し、cause、raw output、service 名、path を付けない。従来の ownKeys 完全一致テストは標準 Error のプロパティ構造に合わせ、秘密情報が message、stack、cause、公開プロパティに含まれないことを検査する。
- 報告（未検証）: 提案: waitForRestoredState は成功または固定 RestoreFailureCode を返し、setEnabled の失敗も SET_ENABLED として処理する。restore は結果を NETWORK_RESTORE_FAILED の標準 Error に変換する。予期しない例外の従来の TIMEOUT 正規化、復旧失敗が元の scenario／timeout 失敗より優先される finally の挙動、共有 restoration Promise による重複復旧防止を維持する。timeout Promise の reject も標準 Error に置換し、abort、独立した restore 開始、finally での待機を維持する。
- 報告（未検証）: 観測: tests/fixtures/awop-12-05-runner/scenario-entry.ts:413 は outage を await してから recovery phase を呼び、エラーコードを分岐に使わない。tests/unit/awop-12-05-runner-faults.test.ts:451、:824、:959 ほかの Fake は factory の SERVICE_NOT_FOUND／ROUTE_INSPECTION_FAILED を送出するため、実 adapter と同じ再試行分類を保つ必要がある。同テスト:346 は復旧段階と raw error の非露出、:424 は認可・対象固定・復旧、:821–1005 は一時エラー、別 device、期限、SIGINT を扱う。:296–315 は既知の route 不在応答のみを正規化する。:1347–1552 はシナリオ入力と phase の順序を扱う。
- 報告（未検証）: 未解決: 現在の outage timer は停止・停止確認・経路確認の後に開始し、SIGINT／SIGTERM は abort を通知するが、exercise が signal を無視して保留し続けた場合に即座に終了させる独立 race はない。同ファイル:630–676。既存挙動を勝手に強化・変更せず、これらの時間境界と中断時の期待を別途確認する。adapter が渡された timeout を守らない場合、Promise.allSettled 自体には独立した期限がない点も同様。
- 報告（未検証）: 最終検証: 局所変更後は対象 Fake unit と型検査で上記分類・復旧優先順位・privacy を確認する。実ソケット Integration は TCP/TLS 失敗、新旧 Session、Cancel 整理を確認し、実 macOS 試験は明示的に承認された service/device、代替経路、独立 rollback、終了後の enabled 状態と route を確認する。Ticket には過去の実機成功記録があるが、今回の変更後の証拠ではない。Git、browser、Native を含む実環境確認は依頼どおり最後にまとめ、対象と権限を確認して実施する。

## Follow-up

- 停止操作から timer 開始までの時間、および signal を無視する exercise の中断について、現行挙動の維持でよいかを実装前に確認する。

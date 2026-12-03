# Control Plane C1〜C10 のローカル残作業

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`、`spec`
- Updated At: 2026-11-27T01:40:12Z

## 比較基準と作業順

旧 Control Plane `26d945574c212d03804845a25b5774eaf7e9a23f`、Rust の現行作業ツリー、固定 Protocol `529b0604741e1a0a2aecc2216fad9d601eb772d6` を基準にした。操作カタログは97件で、下表の13件は `partial`。CI、VPS、実 Runner・Web を使う確認は移植後の工程とする。[直近の配布候補と旧版照合](../26/20261126T171920Z-coordinator-rust-control-plane-build-and-parity.md)

| 順序 | 作業 | ローカルでの終了条件 |
| --- | --- | --- |
| 1 | 固定依存を確保し、現行ソースから試験用バイナリを生成する | 固定版の `rustls 0.23.46` を含むローカルキャッシュまたは所持済みの固定依存アーカイブで `cargo fetch --locked --offline` が通る。現状は隔離環境で同コマンドが失敗し、キャッシュにある候補は `0.23.42`。 |
| 2 | C6 の反映済み修正を HTTP と隔離 PostgreSQL で検証する | 正しい入力は設定に従って受理する。Push／Draft PR の未定義フィールドを含む入力は `503 / FINALIZER_SETTINGS_EXECUTION_INPUT_INVALID` となり、新しい指示・監査・状態変更が残らない。自動 Commit が OFF のときは従来どおり `DISABLED` を返す。 |
| 3 | 部分対応の13操作について固定旧版との挙動を照合する | 同じ合成データと入力を使い、HTTP 状態、公開理由、応答形状、保存行を確認する。正式要件と異なる差を修正し、確認できた操作の台帳を更新する。 |
| 4 | C8 の添付保持と Backup／Restore の接続を進める | 参照と時刻を証明できる添付だけに定期処理が作用する。検証済みの Backup から隔離 DB と添付ボリュームを復元し、旧世代の失効を続けて確認する。参照経路の調査は依存復旧と並行できる。 |
| 5 | 最終差分のローカル回帰と Linux amd64 配布候補を検証する | fmt、Clippy、対象 Rust／DB 試験を実行し、同じソースから作った配布候補のマニフェスト、SQL、バイト列と隔離環境での起動・停止を照合する。 |

C6 の入力検査は前回、入力処理を取り出した3試験で通過している。最新の C6 差分を含む全体ビルド、HTTP／DB の再試験、配布候補の再生成は順序1以降に残る。[C6 の修正と検証範囲](../../tickets/09-interface-and-artifacts/AWOP-09-19-C11-D2/20261127T012912Z-coordinator-rust-automatic-finalizer-input.md)

## 部分対応の13操作

`control-plane:crates/awop-control-plane/src/http.rs` の `PARTIAL_OPERATIONS` と操作カタログを照合した。下表は各入口の受入に使う候補ケース。既存の試験で同じ条件と結果が確認できる項目はその記録を使う。

| 操作 | 作業群 | 照合するケース |
| --- | --- | --- |
| `GET /api/projects/{projectId}/dashboard` | C2・C7 | 現行の Map／Impact、複数 Gate、担当者・承認者・未割当の管理者での表示と非開示。欠落と null、一覧順、公開理由を比較する。 |
| `GET /api/projects/{projectId}/tasks/{taskId}` | C2・C5・C7 | 現在の Execution、検証結果、Draft PR、古い Map と Gate の扱い。本人と別 Project で、参照可能なフィールドとエラーを照合する。 |
| `POST /api/projects/{projectId}/tasks/{taskId}/assignment` | C4 | Web の自己受領、担当解除と元の FIFO 位置、古い版からの更新、同一再送。監査失敗時の原子性は既存試験を使い、実 HTTP の指示取得と競合したときの応答と保存状態を照合する。 |
| `POST /api/projects/{projectId}/tasks/{taskId}/finalizer` | C6 | 手動一括開始と旧形式の入力、同一再送、Snapshot が失効した入力、前段未完了、受付停止中の新規要求と再送。指示と監査の件数も照合する。 |
| `POST /api/runner/v1/commands/claim` | C4・C9 | PENDING と送信済み指示の再取得、期限、別 Session／世代の拒否、配信可能な候補の優先順。保存済み結果の再開と同時ポーリングは既存の成功試験を使う。 |
| `POST /api/runner/v1/conversation/approval` | C3 | 本人・別人、権限失効、古い Contract Version、保守受付停止中の同一再送と新規承認の拒否。承認、計画、関連指示が一度だけ保存されるか確認する。 |
| `POST /api/runner/v1/conversation/delivery` | C3 | 通常返信、追加質問・回答、承認や計画の結果、同一／異内容再送、処理中に中断した結果の回収。Runner 交代後の拒否と一時停止中の安全停止結果は既存試験を使う。 |
| `POST /api/runner/v1/conversation/results` | C3 | 上記の契約をこの入口にも適用する。2つの入口をまたいで同一結果を再送し、公開応答と結果行の件数を確認する。 |
| `POST /api/runner/v1/finalizer` | C6 | 順序2を実行する。自動設定と Snapshot を切り替え、Commit／Push／Draft PR が正しい順序でキューに入り、拒否した入力で新規の指示が作られないことを確認する。 |
| `POST /api/runner/v1/finalizer/claim` | C6 | PENDING、期限切れ再取得、別 Runner／Session、Binding 失効、失効した Snapshot。拒否理由に加えて未取得の指示が残ることを確認する。 |
| `POST /api/runner/v1/finalizer/delivery` | C6 | 同一配送と異内容配送、取消しとの到着順、結果不明、再起動後の継続。既存の完了記録を保ち、次の指示が重複しないことを確認する。 |
| `POST /api/runner/v1/messages` | C4・C5・C6・C9 | event／result を中心に、検証と再計画、Human Gate、停止、取消し、正常 DONE、検証後の変更を比較する。旧版の正規入口で受理可能な結果が Rust の未移植応答に到達するか確認する。Heartbeat 等は既存試験を使う。 |
| `POST /api/runner/v1/tasks/claim` | C2・C4 | 受領枠、同時 claim、Change Reservation の重複、待機理由、受領後の再送。現在と旧 Session／世代で応答と有効 Claim・Lease・指示の件数を照合する。 |

担当保存のロールバック、旧形式の Map Gate 承認者、Repository Binding 失効時の Finalizer 応答は検証済み。Finalizer の Snapshot 照合と Map の非開示条件は正式要件を受入の根拠にする。[担当・Gate・Finalizer の検証](../26/20261126T131958Z-coordinator-control-plane-rust-assignment-and-gates.md) [Runner 通信の旧版調査](../26/20261126T130147Z-cp-local-runner-wire-differential-slot-3-attempt-01.md)

## C8 の実装と通し検証

1. **通常添付の自動保持・削除。** Task、Human Gate、Decision、Release Evidence など、参照が有効になる入口と解消する入口を特定する。現行 `ReferenceState` を生成できる根拠を揃え、必要な解除履歴を記録する。Task 終端と最後の参照解除の遅い方が確定した添付を、既存の保持処理に接続する。旧データは証跡で起点を裏付けられるものを候補とし、解除時刻が不明なものは保持する。合成時刻で60日・90日の境界、参照復活、翌日再試行、世代違い、部分失敗後の再開、Metadata／Audit の保持を試験する。[要件 §16.3](../../../../requirements/09-interface-and-artifacts.md#163-artifactの内容) [参照時刻の調査](../26/20261126T164207Z-cp-local-retention-contract-remaining-slot-3-attempt-01.md)
2. **Backup 取得から DB・添付の復元まで。** `CapturePort` には検証済みのテスト用取得元があり、保存世代の照合・読み戻しと、`finish_verified_restore` による旧世代の失効は個別に確認済み。残る実装は、DB と添付本体の取得元、検証済みの復元候補を DB／添付ボリュームへ適用する処理との接続。合成 PostgreSQL と専用ボリュームで同じ整合点から取得し、既存の専用鍵契約、マニフェスト、削除記録、ハッシュを使って別の隔離環境へ復元する。欠落・改変・異なる整合点では切替を拒否し、成功時は削除記録を反映して旧 Cookie／Credential／Session／Execution／Lease を失効させる。12時間と成功5世代の選択は既存の純粋処理を使い、取得失敗時に直近の成功世代が残ることを通し試験で確認する。[取得の検証](../../tickets/10-deployment-and-quality/AWOP-10-03-R1/20261126T013600Z-coordinator-rust-capture-consistency.md) [保存世代の読戻し](../../tickets/10-deployment-and-quality/AWOP-10-03-R2/20261126T031700Z-coordinator-rust-backup-readback.md)

## 最終差分で確認する項目

- **C1・C2・C7。** 操作一覧、旧 DB の型・履歴、Cookie／CSRF、権限と失効、Map／Draft の代表経路は検証済み。最終差分で影響する既存試験を実行し、上表の認可・参照・表示条件を補う。[C1〜C10 のローカル検証](../26/20261126T110206Z-coordinator-control-plane-rust-local-validation.md)
- **C9。** DB CLI の履歴照合、排他、空 DB への再現、途中失敗で停止する試験は既存資産を使う。変更した常駐処理について、受付停止後も受理済みの Liveness／Cancel／Result が消えず、再起動で一度だけ反映されることを確認する。[DB と排出の検証](../26/20261126T124657Z-coordinator-control-plane-rust-db-ci-and-drain.md)
- **C10。** 最新ソースから Linux amd64 版を生成し、生成物と固定依存を記録する。既存の配布試験123件と Rust／旧版の DB 試験の対応を使い、ローカルの起動・配布検査に必要な範囲を再確認する。[中央配布経路の検証](../26/20261126T163323Z-coordinator-rust-control-plane-release-promotion.md)

今回の更新は残作業の棚卸し。現在の依存キャッシュをオフラインで照合し、コード・既存試験・記録の読み取りから受入項目を整理した。

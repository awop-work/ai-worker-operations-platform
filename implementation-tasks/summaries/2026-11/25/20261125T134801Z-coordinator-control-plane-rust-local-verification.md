# Control Plane Rust のローカル移植・検証

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-25T13:48:01Z

## 実行結果

固定 Protocol `529b0604741e1a0a2aecc2216fad9d601eb772d6` が定義する97の HTTP 操作のうち、23を Rust のローカル起動経路に接続した。比較元は Control Plane `26d9455` と着手時に保存済みの Lease 照会差分。既存の Prisma 79 migration を使用した。

| 計画 | 合成データで確認した機能 | 実装が残る主な機能 |
| --- | --- | --- |
| C1 | Axum 起動、固定操作一覧、既存スキーマと履歴検証、未移植操作の HTTP 501、正常終了 | 本番起動設定は C9〜C10 と合わせて確認 |
| C2 | Session 延長・失効、CSRF、OAuth 開始、Project・Role、招待照会・取消、Runner 再接続と Web 受取変更 | OAuth コールバック、招待受諾・確認コード、Runner 登録・受取状態照会 |
| C3 | Request 一覧・詳細、公開／本人限定、状態変更・取り下げ、既存 Contract digest | 会話、作成、承認・計画 |
| C4 | Task 受取状況、Controller lock、実行と Lease の DB 照合 | Claim・予約の書き込み、Lease 照会の HTTP 経路とコマンド照合 |
| C5 | Human Gate 一覧、Verification Snapshot 照合と DONE 判定の規則 | Gate 決定、状態遷移と DONE の永続化 |
| C6 | Cancel・再送の判定規則、Safety Outbox の送信済み操作の再取得・確認 | Finalizer、Remote Cancel と結果の適用 |
| C7 | 公開済み Map と Evidence、リポジトリ別の解析・Draft 状態の読み取り | 初期解析の委譲、Draft 編集・確定 |
| C8 | Artifact Volume v1 の相互互換、復元時の一括失効、Project 削除前確認 | Artifact API、Audit 閲覧、Project 削除の実行と再開 |
| C9 | Migration CLI、Heartbeat・Safety Outbox の永続化、排出の受付規則 | Worker の起動・停止と復旧処理 |
| C10 | Linux x86_64 プレビュー、操作一覧と SHA-256 manifest | 正式 Release、systemd と CI の置換 |

## 検証

- Rust workspace の通常テスト38件成功。fmt、全 target の Clippy、差分チェックも成功。
- 隔離 PostgreSQL で旧スキーマの履歴、空 DB の再現、並行適用の排他と失敗後の再開拒否を確認。
- Request の同じバージョンへの同時更新と招待の同時取消で、反映と監査が1回のみになることを確認。取消済み招待 URL は未知の URL と同じ404を返した。
- 合成 DB を `pg_dump` と `pg_restore` で別 DB に復元。不整合時のロールバックと、正常時の旧 Session・Credential・Execution・Lease・Queue Entry・Command の失効を確認した。
- 既存 TypeScript の暗号化と Volume 実装で Rust の書き出しを復号し、Rust から既存形式も復号した。
- ループバックで実プロセスの Health、アクセス拒否、未移植操作の501、正常終了を確認した。
- ネットワークを無効にした Linux ビルドで x86_64 の二つのバイナリを作成。固定したソースと79 migration の hash、再生成したアーカイブの一致を確認した。

## 受入と残作業

C1〜C10 の全体受入は未完了。実 Web／Runner、外部 OAuth・メール・Git、Staging 配布は今回の単体検証範囲外。表内に残る実装は、外部統合試験を除外しても残る。Audit の委譲結果は、旧 production composition の可視性 resolver を特定できず差し戻した。Request と Map の委譲で受入できた範囲は、Coordinator が実装して隔離 DB で再検証した。

Control Plane の作業ツリーに反映済み。Commit、Push、PR、配布は未実施。

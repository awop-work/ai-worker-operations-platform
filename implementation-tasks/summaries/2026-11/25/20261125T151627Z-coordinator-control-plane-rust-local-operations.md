# Control Plane のローカル移植と配布用ビルド

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-25T15:16:27Z

## 実行結果

Control Plane の既存 Prisma Schema と固定 Protocol の上で、公開契約97操作中47操作を Rust プレビューに接続した。前回の38操作から Draft 編集、Human Gate 判断・再提出、Repository と Runner の関連付け、端末の Repository 設定、Runner 受取状態、監査一覧・詳細を追加した。

## 変更Path

- `crates/awop-control-plane/src/` の Browser、Runner 認証、関連付け、監査、受取状態の各モジュール。
- `crates/awop-control-plane/tests/browser_auth_http.rs` の隔離 PostgreSQL 回帰。
- `README.md` のプレビュー起動と対応操作。

## 検証

- 監査の検索は可視性を適用してから上限を使う。承認前の Request／Contract を他の参加者に表示しないこと、詳細が404を返すこと、承認済み Contract、順序、メタデータの伏字を確認した。
- Repository と Runner の初回許可、同時更新、取消と再許可、端末からの候補一覧と接続情報、別所有者の拒否を確認した。設定済みの許可は同じ ID と Version で返る。
- Runner の初期設定で実効状態が一時停止になること、接続が古い場合の拒否、最新の Cancel の確認が揃った場合だけ受取可になること、手動停止が再設定で解除されないことを確認した。
- `cargo test --workspace --locked --offline` は通常45件成功。隔離 DB を必要とするブラウザー回帰を別に実行して成功した。同じ Snapshot の Clippy と差分の整合も確認した。
- Linux x86_64 でビルドし、同梱ルート一覧に47操作が出ることを確認した。

## Findings

- [端末 Repository 設定の担当報告](../../tickets/05-local-runner/AWOP-05-10-R30/20261125T150501Z-slot-1-attempt-01.md) は読み取り範囲の不足とツールチェーン権限のため実装なしで終了した。Coordinator が既存の権限設定と Runner の利用箇所を確認し、読み取りを補って3経路を隔離 DB で検証した。
- 監査の可視性は AWOP-09-10-C1 と要件03 §6.3 に基づく。公開条件を Requester 本人または同じ Project の承認記録に結び付けた。

## Follow-up

- Request 承認と Task 計画生成、Queue／Claim と予約、Workflow と Finalizer、Draft 確定、常駐処理の接続、正式リリースの置換が残る。
- 実 Web／Runner 、外部 OAuth・メール・Git、Staging／本番を使う検証は今回の範囲外。

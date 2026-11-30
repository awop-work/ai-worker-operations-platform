# Control Plane Rust ローカル移植 実行Summary

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-25T13:29:00Z

## 実行結果

固定 Protocol にある97操作のうち15操作を Rust のローカル起動経路に接続した。本人情報、Session 延長・失効、OAuth 開始、Role 照会、Runner 受取設定と再接続、Task コメントと受取状況、Request の一覧・詳細、公開済み Map を含む。

Heartbeat と Safety Outbox は既存 DB から復元できる。復元後の世代更新と失効処理は、旧 Browser／Runner Session、端末資格情報、Execution、Lease、Queue Entry、Command を単一のトランザクションで更新する。実行中だった Task は状態履歴を残して WAITING に進む。

## 変更Path

- README.md
- Cargo.lock
- crates/awop-control-plane/Cargo.toml
- crates/awop-control-plane/src/
- crates/awop-control-plane/tests/

## 検証

- Rust の fmt、Clippy、workspace テストを実行。通常テスト38件成功。
- 既存79件のマイグレーションを隔離 PostgreSQL で照合。空 DB への再現、競合中の適用拒否、失敗記録を残した再開拒否を確認。
- PostgreSQL で認可、別 Project の拒否、並行コメント・受取設定・セッション接続、OAuth state の再送、Request の公開範囲、Map の Evidence の引継ぎと Draft 表示、Safety Outbox の再読込と再確認を確認。
- 復元世代テストは合成 DB の複製で実行。不整合で更新が取り消され、正常時に旧状態が一括失効することを確認。
- Linux x86_64 の隔離ビルドに成功。アーカイブの内容とハッシュの一致を確認。

## Findings

- Request の保存済み Contract digest は既存 TypeScript の validator と照合した。非公開 Artifact に紐づく Evidence は公開一覧から除外される。
- Map の Evidence は元の版を参照する。循環ノード、異なる Project、存在しない Repository の要求を拒否する。
- Request と Map の委譲レポートは現在の受入条件に達しなかったため差し戻し、Coordinator が実装と検証を継続した。

## Follow-up

- Request の更新・承認・計画、Task の遷移・Claim／Lease 更新・Human Gate、Finalizer／Cancel、Map の書き込み、Audit／削除、常駐 Worker の起動と排出、CI 置換が残る。
- 実 Web／Runner、外部 OAuth、実配布との統合試験は今回の単体検証範囲外。

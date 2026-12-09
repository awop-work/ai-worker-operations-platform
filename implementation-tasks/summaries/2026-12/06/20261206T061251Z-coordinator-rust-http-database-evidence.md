# 配布版Control PlaneのHTTP・DB試験の照合

- Worker: Coordinator
- Attempt: 手動確認
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-06T06:12:51Z

## 実行結果

Staging配布元 `7712161` とPR #177のCI対象 `31f11a0` のGit treeが一致した。PRのマージ先 `81a55d6` はCI対象の祖先であり、CIのマージでこのソースに取り込む追加変更はない。CIのPostgreSQL試験実績を、配布版ソースの試験結果として採用した。

## 検証

- AWOP-04-13-C3の試験 `checkpoint_store_db_preserves_exact_replay_and_rejects_conflicts` が成功。`runner_task_checkpoint_store.rs` 内で、デバイス認証付きの `POST /api/runner/v1/messages` を同期・キュー経由の両方で実行する。受領証のMetadataとEvidenceの保存、Lease解放、同一再送、本文が異なる再送の拒否と重複保存なしを実DBで確認する。保存済みの受領証を使う再開も検査する。
- AWOP-05-10-R42に関連する `runner_session_http.rs` の登録解除試験3件が成功。途中失敗のロールバック、接続登録と解除の競合、資格更新と解除の競合を実DBで確認する。
- 同一ソースのCIログ、対象テストの本体、配布受入記録を照合した。[Control Plane CI](https://github.com/awop-work/awop-control-plane/actions/runs/47595824693/attempts/2)

## Follow-up

署名済みRunnerからStagingの公開経路を通す検証と、移植前のCIを撤去する前に必要な残りの試験照合は継続する。

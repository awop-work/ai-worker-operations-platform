# AWOP-09-19-C27 実行Summary

- Worker: Coordinator
- Attempt: Rust準備通知と初期解析の統合受入
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-06T20:00:20Z

## 実行結果

Control Plane `7712161` に準備通知の受信と初期解析の配送を統合した。初期解析の候補を、有効な準備証拠を持つ対象Grantに絞る。対象の証拠がないPAUSED Runnerは従来どおり受付不可とし、証拠があり配送対象がない場合は空の結果を返す。

## 変更Path

- `crates/awop-control-plane/src/runner_initial_analysis_claim.rs`
- `crates/awop-control-plane/src/runner_request_preparation.rs`

## 検証

- 最初の統合試験で、準備なしの応答が503から200へ変わる問題を検出した。Workerの修正後、Coordinatorが既存の単一候補の取得と、対象Repository・所有者・現行復元世代の照合を確認して整えた。
- 既存ローカルPostgreSQLの隔離DBに81マイグレーションを適用し、`cargo test -p awop-control-plane --test browser_auth_http --locked --offline session_http_matches_cookie_csrf_and_persisted_transition -- --exact --ignored --test-threads=1` が1件成功、失敗・skipなし。試験DBと専用ロールは終了時に削除した。
- 準備なしの拒否、準備済みの空応答と配送、期限切れと別Grantでの拒否、進捗再送、ドラフトの一件保存と競合、結果返送を確認した。既存のAVAILABLE経路も同じ試験で通った。`git diff --check` が成功した。

## Findings

- 認証が照合済みのDevice資格IDを再利用する。一般Taskの受領・実行条件には変更を加えていない。自動開始と手動選択が準備判定を使うことを差分で確認した。準備済みPAUSEDからの開始操作は今回の公開HTTP試験で個別に測っていない。[Worker実行記録](20261206T195511Z-slot-1-attempt-02.md)

## Follow-up

- 依頼会話の配送を同じ準備証拠につなぎ、通常のRunnerとStagingで検証する。[受信側の受入記録](../../05-local-runner/AWOP-05-10-R35/20261206T195139Z-coordinator-rust-preparation-http.md)

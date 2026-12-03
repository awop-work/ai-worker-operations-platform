# review-cancel-terminal-entrypoints-dec03al 実行Summary

- Task: review-cancel-terminal-entrypoints-dec03al
- Worker: slot-1
- Attempt: 06daabd0-d352-480d-926f-ecb87d342df0
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-03T09:29:10.909Z

## 実行結果

固定版 26d9455 と 81a55d6 を読み取り、既存の照合記録と突き合わせた。下表の未検証は、指定された操作について同一入力・保存副作用の比較を確認できなかった範囲を指し、直ちに実装不具合を意味しない。

| 対象と操作 | 旧通常呼出元 | Rust通常入口と実測 | 残る具体的条件 |
|---|---|---|---|
| `src/control-server/task-assignment/cancel-terminal-transaction-input.ts`：取消し理由 | `remote-cancel-handoff-repository.ts:222` → `remote-cancel-handoff-authority.ts:473` → `cancel-terminal-transaction.ts:278–284` の `parseRequest`。通常配送は理由を渡さず、`cancel-terminal-transaction-input.ts:443–448` の既定値 `REMOTE_CONFIRMED` を使う。 | 結果配送入口は `crates/awop-control-plane/src/runner_session.rs:222` → `runner_remote_cancel_result.rs:367`。旧単体試験は理由省略と `/private` を検査するが、`docs/migrations/rust/2026-11-30-parity/remaining-comparison-groups.tsv:20` には対応するRust個別比較が記録されていない。通常配送の同一入力による理由検証は観測できていない。 | 明示した安全な `cancelReason`、別名 `reason`、不正値が終端処理と監査保存に与える影響は、配布Rustとの同一入力比較が未確認。通常配送では旧呼出元自体が明示値を渡さないため、内部入力の比較と通常入口の比較を区別する。 |
| `src/control-server/persistence/cancel-terminal-application-repository.ts`：終端適用の再送 | 同じ旧配送経路が `applyCancelTerminalInTransaction` を呼び、`cancel-terminal-transaction.ts:83` が保存Repositoryを構成する。 | Rustの公開配送入口は `runner_session.rs:222`、保存済み結果の自動復旧入口は `runner_session.rs:55`。`cancel-reservation-results.tsv:5,17` では通常配送記録の旧再実行とRust復旧後に、終端記録・依存先通知・状態履歴・監査が各1件。`同:9,21` では予約が全件解放済みの場合、旧は取消し完了、Rust自動復旧は取消し中のまま。これは公開APIによる再送と自動復旧を同一視できない比較。 | 旧Repositoryの同一性を変える各フィールドと保存副作用の個別比較は `remaining-comparison-groups.tsv:21` に未記録。特に旧は終端記録に復帰確認スナップショットIDを指定可能だが、通常配送とRustはNULLであり、ID指定時の通常入口を通じた比較は未確認（`database-operation-audit.md:35`）。 |
| `src/control-server/workflow/finalizer/cancel-revert-evidence-input.ts`：Revert証跡登録 | `integrated-cancel-revert-readiness.ts:362–369` → `cancel-revert-binding-repository.ts:1195–1200` → `cancel-revert-evidence.ts:273–286` で入力を検証する。 | `runner_session.rs:233–234` → `runner_remote_cancel_post_revert.rs:81`。`cancel-revert-http.tsv:63–64` はRustの標準初回・再送がともに204、Binding `POST_REVERT_READY`、証跡1件。`同:94–95,102–103` は基準コミット不一致時に両版503・Binding `PENDING` だが、旧は証跡1件、Rustは0件という保存差を記録する。 | `post-revert-stored-fields.tsv:5–10` の欠落・別値は保存行の再照合であり、登録APIに各値を渡した場合の保存副作用の比較ではない。例えば異なる `postRevertEvidenceDigest` を初回登録した場合の実測は確認できていない。 |


## 変更Path

- なし

## 検証

- git rev-parse --verify 26d9455^{commit} / 81a55d6^{commit}: 両コミットを確認。Gitは一時キャッシュを作成できない警告を出したが、読み取りは成功した。
- git show / git grep、指定された parity 資料の読み取り: 対象3ソース、通常呼出経路、比較行と未比較条件を確認。テスト実行やファイル変更は行っていない。

## Findings

- 報告（未検証）: 観測された基準コミット不一致時の証跡保存差と、予約解放済み状態でのRust自動復旧の差は、該当条件に限定された実測である。
- 報告（未検証）: 旧テストの維持や旧単体試験の成功だけでは、配布Rustとの同一入力・保存副作用の比較を示さない。

## Follow-up

- なし

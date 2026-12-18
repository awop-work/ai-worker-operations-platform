# R2-W06のレビュー後に確認したこと

- Worker: `coordinator`
- Attempt: 手動記録／R2-W06-review 01
- Outcome: `completed`
- Execution Repository: `spec`
- Updated At: 2026-12-18T09:17:01Z

## 実行結果

6件のPRの指摘を確認した。サーバーがドラフトPR作成のための照会を拒否する不具合、Runnerが検証と評価の結果を照合できない不具合、更新前に受領したチケットから作業を続けられない不具合を修正した。作業中のチケットを取り消さず、担当者本人がWebで当時の提出先を確認して再開する。

## 変更Path

| 対象 | 確認した版 | 主な変更 |
| --- | --- | --- |
| [共通API #34](https://github.com/awop-work/awop-protocol/pull/34) | `d1b5a8a9ba82` | `browser-api/task-finalizer.ts` と `openapi/browser-task.yaml` に旧受領の応答・確認を追加 |
| [サーバー #206](https://github.com/awop-work/awop-control-plane/pull/206) | `6023697c561f` | `crates/awop-control-plane/src/task_submission/` で受領時と操作直前の認可を区別し、`prisma/migrations/20261218050000_legacy_submission_confirmation/` で旧受領を識別。`tests/browser_auth_http.rs` で復旧と再送を検査 |
| [Runner #86](https://github.com/awop-work/awop-runner/pull/86) | `e02b56e90504` | `crates/awop-runner/src/runtime/installed_finalizer/ownership.rs` と `claimed.rs` で検証結果と評価結果を別々に照合 |
| [Web #72](https://github.com/awop-work/awop-web/pull/72) | `16bcb09079cf` | `src/app/task-finalizer/` と `src/app/project-dashboard/` で本人の確認から手動操作・統合確認を再開 |
| [Workflow #9](https://github.com/awop-work/awop-workflow/pull/9) | `35fd951057e7` | `src/integration_confirmation/request.rs` で手動照合の受付時にチケットの版を変えないことを確認。変更なし |
| [資料 #294](https://github.com/awop-work/ai-worker-operations-platform/pull/294) | `c10959e6a10f` への追記 | `requirements/04-workflow.md`、`detailed-design/sequence/README.md`、`operations/recovery/migration-recovery.md` と `implementation-tasks/` の実行順・チケット・確認記録 |

実装の記録は、[発行と照会](../../tickets/17-phase-2/AWOP-17-14-C13/20261218T074828Z-slot-2-attempt-02.md)、[結果IDの照合](../../tickets/17-phase-2/AWOP-17-14-C14/20261218T074802Z-slot-3-attempt-01.md)、[共通API](../../tickets/17-phase-2/AWOP-17-14-C15/20261218T074654Z-slot-1-attempt-02.md)、[旧受領の移行](../../tickets/17-phase-2/AWOP-17-14-C16/20261218T083840Z-slot-2-attempt-02.md)、[Webの再開操作](../../tickets/17-phase-2/AWOP-17-14-C17/20261218T090615Z-slot-1-attempt-05.md)を参照。

## 検証

- 共通APIの生成結果と公開型を照合し、`npm test` で1,003件成功。サーバーとWebは同じ共通APIに固定した。追加はWeb向けのためRunnerの通信形式は変えていない。
- サーバーの `cargo test --offline --locked` でHTTP契約10件、関連する通常試験9件が成功。別の一時PostgreSQL 16で移行2件、新規受領と発行3件、旧受領6件、既存の実行・再送・復旧9件が成功した。担当外、古い版、失効、確認の競合、結果不明と検証記録の欠落を含む。
- Runnerの対象試験34件が成功。専用DBから得たコミット、プッシュ、ドラフトPRの命令と照会結果を、隔離したRunnerの照合処理に渡した。新規と旧受領で手動・自動それぞれ3操作の結果IDが一致し、評価だけの差し替えと古い基準コミットを拒否した。Git操作にはローカルリモートと模擬GitHub CLIを使用した。
- Webは `npm run typecheck`、`npm run test:normal`（92件）、`npm run test:ui`（851件）、対象のESLint、`npm run build`（11ページ）が成功。古い共通APIを参照していたWebpackキャッシュを分け、警告が消えたことを確認した。
- 専用DBで取得した確認前後のチケット詳細、提出先、統合確認の照会・受付応答を画面に渡した。ボードから詳細を開き、本人が提出先を確認してから操作を選べた。統合確認待ちで追跡中のPRがない場合は、手動の照合依頼がサーバーの受理した内容と一致し、Git操作の発行は0件だった。

[認証後の復旧試験](../../tickets/17-phase-2/AWOP-17-14-C18/20261218T091553Z-slot-1-attempt-01.md)では、受領が必要な実行に試験用の記録がなく、自動コミットを予約できなかった。修正前の版 `b289425cdf36` で受領0件、検証結果1件、予約0件を再現した。修正後は同じ実行に本人と提出先を結び付け、受領が欠けた場合は拒否し、復旧時には検証と評価の両方のIDを保存して一度だけ予約することを確認した。

- 専用PostgreSQL 16に移行を適用し、`cargo test --offline --locked -p awop-control-plane --test browser_auth_http -- --ignored --exact session_http_matches_cookie_csrf_and_persisted_transition` が成功した。そのDBの複製を使う `scope_stop_matrix_persists_approval_and_releases_lease` も成功した。製品コード、移行SQL、待ち時間は変更していない。

## Findings

- 以前の結合試験だけではドラフトPRの発行・照会と、2つの結果IDを含む応答を確認できていなかった。今回の試験をもとに [C2](../../../17-phase-2/tickets/AWOP-17-14-C2.md)、[C6](../../../17-phase-2/tickets/AWOP-17-14-C6.md)、[C9](../../../17-phase-2/tickets/AWOP-17-14-C9.md) の完了を再確認した。
- 共通API自体とWorkflowには今回の指摘に該当する不具合がなかった。更新前の受領に対応するため、共通APIのWeb向け定義を追加した。
- 旧受領の確認前は統合の権限が無効で、確認後に有効になる。照合を依頼した直後の応答は同じ版で待機中を示す。統合が確定したときだけ次の完了条件を確認する。

## Follow-up

実際のGitHubアカウントを使った製品試験、既存DBへの移行、配布は行っていない。導入時は[移行手順](../../../../operations/recovery/migration-recovery.md)に従って受領と履歴を照合する。提出先を変更した後の再検証・再評価は [C7](../../../17-phase-2/tickets/AWOP-17-14-C7.md) で確認する。

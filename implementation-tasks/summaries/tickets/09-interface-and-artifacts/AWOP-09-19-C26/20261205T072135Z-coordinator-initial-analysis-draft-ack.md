# AWOP-09-19-C26 初期解析の下書き保存と応答喪失

- Worker: coordinator
- Attempt: ソースと既存テストの照合
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-05T07:21:35Z

## 実行結果

下書きの初回送信に失敗して次の送信で保存された場合、旧Runnerは `SAFE_STOPPED/RESULT_UNCERTAIN` を保存し、Rustは `RECEIVED` を送る。旧Control Planeの失敗処理は `ACTIVE` の紐付けだけを取り消す。Rustも保存後の `CLAIMED` は取り消さず、下書き確認に進める。応答が失われた場合に処理済み結果を再送できるかは別途確認が残る。 [レビュー報告](../../../2026-12/05/20261205T070706Z-review-r7-draft-ack-result-parity-slot-1-attempt-01.md)

## 変更Path

なし。

## 検証

- 旧Runner `84ab9b8` の `src/initial-analysis/runner.ts` と既存試験を確認した。初回の送信が失敗したとき、同じ呼出しの中で保存済み下書きを再送する。
- Rust Runnerの `analysis/transport.rs`（`b0b33436`）、`runtime/initial_analysis.rs`（`8cefe6d7`）、`transport/production.rs`（`d9d4bd69`）を照合した。下書き送信の応答が失われると結果送信の前で止まり、次の受領を待つ。
- Control Planeの既存HTTP試験 `browser_auth_http.rs`（`9102fdef`）は、Runnerから下書きを再送しても下書き、作成履歴、監査が各1件となり、次の受領は `EMPTY`、元の命令に対応する結果通知は204となることを検査する。この試験の再実行と、Runnerをつないだ応答喪失の再現は実施していない。

## Findings

レビューの各判断はJevで `UNRESOLVED` だった。次の確認先は助言として扱った。以下の不足と確認方針はCoordinatorの判断。

| 指摘 | Jevの確信度と次の確認先 | Coordinatorの確認 |
|---|---|---|
| 1. 旧版の不確定結果 | 0.43、要件 | 旧試験は保存結果を確認する。保存に成功した下書きを失敗と表示する要件は見当たらない。 |
| 2. Rustの保存結果 | 0.55、要件 | 同じ下書きを再送する試験は再受領を模擬する。実際の受領結果との照合が必要。 |
| 3. Rustの失敗処理 | 0.65、要件 | `runner_initial_analysis_messages.rs`（`1ebe24a2`）では保存前の失敗で取り消し、保存した下書きは保持する。 |
| 4. 旧版の失敗処理 | 0.72、助言なし | `analysis-binding-repository-store.ts`（`565dca7d`）で保存済みの紐付けを取り消さないことを確認した。 |
| 5. 正式要件 | 0.57、要件の助言は閾値未満 | 要件14.3とC26は重複解析防止、保存済み下書きの表示、完了結果の再送を求める。旧エラー名は受け入れ条件に含まれない。 |
| 6. 保存後の応答喪失 | 0.65、検証の助言は閾値未満 | Rustの再受領経路とControl Planeの既存HTTP試験で、保存後の受領が空となることを確認した。Runnerをつないで結果の再送まで検証する。 |
| 7. 下書きの画面表示 | 0.69、要件の助言は閾値未満 | 既存のDashboard試験は `DRAFT_REVIEW` を確認する。今回の送信経路での表示は未確認。 |
| 8. プロセス停止 | 0.21、要件 | 下書きの送信エラーだけではプロセスの停止を確認できない。プロセス停止の検証は従来の残件に残す。 |

## Follow-up

既存の隔離環境で、下書きを保存する前に失敗した場合と、保存後に応答だけが失われた場合を確認する。下書き・履歴が各1件であること、解析を繰り返さずに結果を照合できることを検証する。

# R2-W05のレビュー後に確認したこと

- Worker: `coordinator`
- Attempt: 手動記録／R2-W05-review 01
- Outcome: `completed`
- Execution Repository: `spec`
- Updated At: 2026-12-18T01:37:44Z

## 実行結果

7件のPRを確認した。下書きの復元、別の相談の承認、追加変更の申請、管理者の閲覧範囲の4件を修正した。実装の3件は先行作業の次の段階に計上した。

## 変更Path

| 対象 | 確認した版 | 主な変更 |
| --- | --- | --- |
| [ai-worker-operations-platform #292](https://github.com/awop-work/ai-worker-operations-platform/pull/292) | 889c7c5506 | `requirements/10-deployment-and-quality.md` §18.1で、受付済みの問い合わせと、管理画面向けに整理したAI提案の閲覧条件を分けた |
| [awop-control-plane #205](https://github.com/awop-work/awop-control-plane/pull/205) | 1c7fef9fd6 | `markdown_candidates.rs`、`markdown_consultations.rs`、`runner_conversation_context.rs` と専用DBの試験 |
| [awop-web #71](https://github.com/awop-work/awop-web/pull/71) | 5aa7b87eb6 | `src/app/request-contract-approval.tsx`、下書きの表示・通信と試験 |
| [awop-runner #85](https://github.com/awop-work/awop-runner/pull/85) | b2ddec1f4b | `runtime/task_change.rs`、`transport/cli_task_read.rs` と通常のCLIの試験 |

- [AWOP-17-04-C10](../../../17-phase-2/tickets/AWOP-17-04-C10.md)　[試行1](../../tickets/17-phase-2/AWOP-17-04-C10/20261217T235937Z-slot-1-attempt-01.md)、[試行2](../../tickets/17-phase-2/AWOP-17-04-C10/20261218T013204Z-slot-2-attempt-02.md)
- [AWOP-17-04-C11](../../../17-phase-2/tickets/AWOP-17-04-C11.md)　[試行1](../../tickets/17-phase-2/AWOP-17-04-C11/20261218T000029Z-slot-2-attempt-01.md)、[試行2](../../tickets/17-phase-2/AWOP-17-04-C11/20261218T012933Z-slot-1-attempt-02.md)
- [AWOP-17-11-C7](../../../17-phase-2/tickets/AWOP-17-11-C7.md)　[試行1](../../tickets/17-phase-2/AWOP-17-11-C7/20261217T235836Z-slot-3-attempt-01.md)

## 検証

- PostgreSQL 16の一時DBを3つ用意し、各93件の移行を適用した。切断中の閲覧、再接続後の選択と訂正、失効した接続の拒否、削除保留、期限、再送、別の相談の承認を実際のHTTP受付処理で確認した。
- 別の相談の開始直後、結果返却前に接続を替えると、正規の引き継ぎでも409となる事象を再現した。修正後はその接続からの結果を保存し、2件目だけを承認できた。元の依頼と別の相談で、承認と計画作成の依頼は各1件だった。
- 別の一時DBで取得したHTTP応答をWebの通信処理に渡した。元の依頼の承認、残りの下書きからの明示開始、新しい相談の直接表示と再読込、候補と契約を指定した承認まで18回の要求を照合した。Webの通常試験92件と画面試験803件に合格した。
- Runnerは保存直後の停止、サーバーへの未到達、受理後の応答消失を模擬した。Unixソケットを含む7件に合格し、受理1件、自動開始0件を確認した。
- 管理者の2種類の閲覧権限を要件02・10・16、AC-33、画面設計書の一覧と詳細、[awop-protocol #33](https://github.com/awop-work/awop-protocol/pull/33)（0b19a17c）の両言語で照合した。TypeScriptの2件とRustの1件に合格した。
- 一括再解析の確定順を入れ替え、両順序で実際のHTTP応答とWebの処理を照合した。各順序で状態3件、変更4件、下書き2件、版別の履歴6件を確認した。

## Findings

- [awop-workflow #8](https://github.com/awop-work/awop-workflow/pull/8)（8fc0e064）の自動修正上限と共通APIへのコメントに、新たな修正を要する指摘はなかった。
- 文書の既存検査では第1フェーズの追跡表、決定 A-25、未決事項 B-09 の不一致が残る。今回の変更前後で結果を比較した。

## Follow-up

実ブラウザーと稼働サーバーの通し試験、追加変更のサーバー側受理と自動修正の再指示は後続の結合確認で扱う。照会の失敗だけでは未登録を証明できないため、Runnerからの再送には本人による同一操作の明示が必要。マージと配布は行っていない。

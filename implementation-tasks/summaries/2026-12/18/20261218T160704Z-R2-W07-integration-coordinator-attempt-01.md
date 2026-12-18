# R2-W07の結合試験と構造レビュー

- Worker: Coordinator
- Attempt: 01
- Outcome: completed
- Execution Repository: spec、control-plane、workflow、runner、web
- Updated At: 2026-12-18T16:07:04Z

## 実行結果

先行して受け入れた8件に7件を加え、R2-W07の15件を確認した。R2-W06の改善解析にも、開始応答が消えた直後に接続を失うケースを追加した。以下のPRはマージ前の版で確認した。

| 対象 | コミット | 確認した経路 |
| --- | --- | --- |
| [Control Plane #207](https://github.com/awop-work/awop-control-plane/pull/207) | `8dd92c25fa26` | [受領と結果照会](../../tickets/17-phase-2/AWOP-17-09-C4/20261218T143145Z-slot-2-attempt-02.md)、[改善解析の予約と停止](../../tickets/17-phase-2/AWOP-17-18-C4/20261218T151122Z-slot-1-attempt-01.md)、[管理者の認証と権限](../../tickets/17-phase-2/AWOP-17-19-C14/20261218T133958Z-slot-2-attempt-01.md) |
| [Workflow #10](https://github.com/awop-work/awop-workflow/pull/10) | `2b7727dd5067` | [再承認後の計画と再開](../../tickets/17-phase-2/AWOP-17-11-C3/20261218T133229Z-slot-1-attempt-01.md) |
| [Web #73](https://github.com/awop-work/awop-web/pull/73) | `836a9258c96e` | [追加修正の判断と再開の照会](../../tickets/17-phase-2/AWOP-17-11-C6/20261218T142629Z-slot-1-attempt-02.md) |
| [Runner #87](https://github.com/awop-work/awop-runner/pull/87) | `cf44ac05d0d8` | [コンテナの起動・更新・解除](../../tickets/17-phase-2/AWOP-17-08-C5/20261218T152849Z-slot-1-attempt-03.md)、[PRの統合確認](../../tickets/17-phase-2/AWOP-17-14-C3/20261218T151211Z-slot-2-attempt-01.md)、[改善解析の停止と再送](../../tickets/17-phase-2/AWOP-17-18-C5/20261218T154605Z-slot-1-attempt-04.md) |

## 変更Path

実装と試験は上記のPRを参照。資料は `implementation-tasks/EXECUTION_ORDER.md`、`implementation-tasks/17-phase-2/tickets/` の対象9件と `implementation-tasks/summaries/` の実行記録。PR作成後に実装4件の作業ツリーを確認し、ステージ済み、未ステージ、未追跡の差分はいずれもなかった。

## 検証

- サーバーは専用PostgreSQLで移行、HTTPの受領・照会、管理者の失効、改善解析を計7件確認した。候補照会では割り当てず、同時受領や通信断でも確定した結果を取り出せた。仮想認証器で通常用と管理用の接続先を分け、権限を解除した後はAI提案を取得できなかった。
- 改善解析では、Runnerの模擬HTTPとサーバーの専用DB試験で同じ遷移を別々に確認した。開始を保存した後で応答が消えると、古い版の停止報告は409になった。同じ解析ID、版、再開位置を指定し、接続を失った対象を示すと、新しい仕事は返らず、Webの照会結果は対象と理由を伴う `STOPPED` に変わった。
- Workflowは `cargo test` と専用DBの停止・再開試験2件に合格。同じ停止記録に再開を二重に要求しても新しい実行は1件だった。Control Plane `582c31c0081e` の検証用コピーに今回のWorkflowを組み合わせ、認証付きの承認、予約の解放、再開時の提出先照合の3件も合格した。Webは型検査、lint、模擬APIを使った画面試験を含む864件が合格した。開始結果が不明で再照会にも失敗すると再開ボタンは出ない。
- MacのRunnerは通常試験528件が合格し、隔離環境などを要する19件を除外した。最終の再送修正後に改善解析7件が合格した。ローカルのGitリモートと模擬GitHub CLI・HTTPを使い、選択した提出先、手動指定、取り消し、再接続と再送など34件を確認した。
- Linux ARM64のGNU版では `cargo check`、コンテナ関連12件、導入2件が合格。読み取り専用のソース配下に一時出力を作れなかった既存試験は、出力先だけを専用ユーザーの一時領域にして改善解析関連2件が合格した。
- 合成署名を使い、外部通信を遮断した3コンテナで個人導入と共通イメージを試した。各方式の `service` と `start` で未登録、停止、隔離不成立、明示受領、再起動時の一致と不一致の計24件が合格した。本人の受領後にだけ実行し、再開時は再受領しなかった。停止中の更新で登録と許可を維持し、解除応答消失時は再起動を拒否した。同一操作を再試行して失効を確認した後に専用ファイルと実行ファイルが消えた。
- 模擬CodexとClaudeの調査、実装・評価・検証の4件が合格した。別試験と並行した1回は `tests/stages/receipt.rs` で工程の解放を確認できなかった。同じバイナリで単独実行すると合格。並行実行との因果関係は未確認。

## Findings

- 対象25ファイルの参照978件と、全201件の状態・依存・見積もり・着手順を照合し、不一致はなかった。awop-opsの `npm run check:traceability`、`npm run check:decision-mapping`、`npm run check:open-decisions` はいずれも失敗した。基準版 `50aa54a769a9` と照合し、工数とチケット数、判断記録と対応表、未決事項B-09に関する既存の指摘と同じであることを確認した。
- 構造レビューではサーバーの `task_receipt.rs` が受領を確定し、Workflowの `contract_reapproval/readiness.rs` が同じ停止・計画と解放済みの予約を照合し、Webの `task-changes.tsx` は返された再開可否を使うことを確認した。管理権限は `admin_auth` で照合し、`admin_ai_proposals.rs` は公開できる項目に限って返す。Runnerの登録と外部操作の記録は別に保持する。今回の差分に、切り出す必要のある重複処理や不要な依存は見つからなかった。
- Web・サーバーのProtocolは `d1b5a8a9ba82`、Runnerは `e815b0e7627c`。この間でRunnerの受領・改善解析の定義に差はなく、Runnerの提出先判定は関数の可視性だけが変わった。
- Runnerは指定先の履歴と検証済みの差分を照合し、取り消された変更を除外する。親が1つでSHAが変わった場合、履歴だけでRebaseとSquashは区別できない。記録上はPR経由を `SQUASH`、本人が指定したSHAを `CHERRY_PICK` に分類する。

## Follow-up

サーバーのWorkflow固定版は今回のPRでは変更していない。取り込み後の固定版更新と再開の画面からの通し試験はAWOP-17-11-C4、PRの結果受理と完了判定はAWOP-17-14-C4・C5、提案の集約はAWOP-17-18-C6で確認する。翌日の実機起動とWeb表示はAWOP-17-08-C7に残した。管理画面の結合試験、DNS、実アカウント、正式署名と配布は今回の対象外。

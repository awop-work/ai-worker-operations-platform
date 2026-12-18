# R2-W07のレビュー対応

- Worker: Coordinator
- Attempt: 01
- Outcome: completed
- Execution Repository: control-plane、runner、spec、workflow、web
- Updated At: 2026-12-18T16:54:41Z

## 実行結果

5件のPRの指摘を[前回の結合試験](./20261218T160704Z-R2-W07-integration-coordinator-attempt-01.md)と各リポジトリの差分に照らした。

| 対象 | 比較元 → レビュー時点 | 対応 |
| --- | --- | --- |
| [Control Plane #207](https://github.com/awop-work/awop-control-plane/pull/207) | `582c31c0081e` → `8dd92c25fa26` | `5eda054d2994` で、連携失効後に停止報告が届かない解析もサーバーで停止するよう修正 |
| [Runner #87](https://github.com/awop-work/awop-runner/pull/87) | `af0f5624c253` → `cf44ac05d0d8` | 取り込み確認の自動照会が認証で拒否されることをPR本文に追記。専用の照会とRunnerの接続を後続に明記 |
| [資料 #295](https://github.com/awop-work/ai-worker-operations-platform/pull/295) | `50aa54a769a9` → `a4e765ea95bf` | 通常作業の小計と全体を訂正。模擬試験と実際のサーバーでの受け入れを区別 |
| [Workflow #10](https://github.com/awop-work/awop-workflow/pull/10) | `4b633250ca51` → `2b7727dd5067` | 現在の再開処理に修正指摘なし。新しい実行への引き継ぎを後続で確認 |
| [Web #73](https://github.com/awop-work/awop-web/pull/73) | `80231a5e5057` → `836a9258c96e` | 模擬APIでの画面に修正指摘なし。サーバーへの接続後に別タブでの照会を確認 |

## 変更Path

- Control Planeの `crates/awop-control-plane/src/` の改善解析、起動、通常命令の取得と、`tests/improvement_analysis.rs` および同名ディレクトリの回帰試験。公開APIとDBスキーマは変更していない。
- [着手順](../../../EXECUTION_ORDER.md)、[改善解析の停止](../../../17-phase-2/tickets/AWOP-17-18-C4.md)と[Runnerの報告](../../../17-phase-2/tickets/AWOP-17-18-C5.md)、[PR取り込みの親チケット](../../../17-phase-2/tickets/AWOP-17-14.md)と子3件、[再承認後の再開](../../../17-phase-2/tickets/AWOP-17-11-C4.md)。

## 検証

- [最初の修正](../../tickets/17-phase-2/AWOP-17-18-C4/20261218T164305Z-slot-1-attempt-02.md)では、隔離コピーで起動時と同じ定期処理を実行。GETで停止が表示されてもDBはまだ実行中で、旧連携からの送信なしに定期処理で停止を確定した。終了通知で監視も止まった。
- [再起動時の修正](../../tickets/17-phase-2/AWOP-17-18-C4/20261218T165236Z-slot-1-attempt-03.md)では、専用PostgreSQLで旧連携の解除・再作成、所属・登録の失効、同時検査でも停止記録が1件であること、共有記録の破棄、別の復元世代の保持を確認。別プロジェクトの解析と通常命令が順に進んだ。再開位置の有無を分け、進捗の応答消失も別の空のDBで試した。
- 書式と全ターゲットの型検査、関連する単体試験2件とHTTP契約試験11件、ワークスペースのClippy、差分の空白検査に合格。
- 実行単位201件、16グループ、638人日。通常作業は186件中150件完了、残り36件。実機検証15件を含めた全体の残りは51件。各行と進捗率、小計、合計、依存、参照先を照合。文書検査3件の指摘はレビュー前と同じ。

## Findings

- [改善解析の要件](../../../../requirements/15-improvement-proposals.md)に照らすと、以前の連携から報告できない場合でも中央で停止を確定する必要がある。サーバーでの停止後も通常命令を保留し、既存Runnerがローカルの重い処理を排他制御して行う新規照会で、本人と有効な連携を確認してから次へ進む。
- 最初の修正では、Runnerが再開位置を失って起動した場合に以前の解析が残った。保留中の解析があるRunnerは最初から再開位置を送るため、正常な再接続と続行できない再起動を分けた。

## Follow-up

- [取り込み確認の模擬試験](../../../17-phase-2/tickets/AWOP-17-14-C3.md)だけでは、実際のPRの自動確認はできない。[専用照会と結果保存](../../../17-phase-2/tickets/AWOP-17-14-C5.md)から[完了判定](../../../17-phase-2/tickets/AWOP-17-14-C4.md)まで、対話用CLIの認証を緩めずに実HTTPで確認する。
- [再承認後の再開](../../../17-phase-2/tickets/AWOP-17-11-C4.md)ではWorkflowの固定版を更新し、新しい実行での本人確認、提出先、選択版と古い結果の拒否を照合する。別タブや再読み込み後にも同じ停止記録を引き直す。
- コンテナの並行試験中に工程の解放を確認できなかった1件の原因と、[翌日の実機再起動](../../../17-phase-2/tickets/AWOP-17-08-C7.md)は引き続き未確認。今回の対応にマージと配布は含まない。

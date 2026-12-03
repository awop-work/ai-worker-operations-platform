# review-workflow-execution-lifecycle-dec02 実行Summary

- Task: review-workflow-execution-lifecycle-dec02
- Worker: slot-3
- Attempt: 327c56de-b3a6-4cfe-af3e-6c6b81822adf
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-02T08:35:35.256Z

## 実行結果

指定された旧Execution管理・有効性判定の製品操作を列挙し、Rustの呼出先と既存比較を照合した。既存証拠は個別条件での部分一致を示すが、全分岐、トランザクション失敗時の効果、復元時の失効を網羅的には証明しない。対応を確認するための残作業を以下に記す。

## 変更Path

- なし

## 検証

- 固定原典のSHA-256照合: execution-management.tsは7a08707eae44e6cdfb2a5996d12944320405e0fdf39f89f93b02d6372dab902c、execution-validity.tsは8ae518f8933f5cd9084c565302192a770035bfa00d6874d2295162239b83b436。いずれもsource-behavior-index.tsvの固定原典と一致した。
- 固定版と既存比較記録の確認: runner-state-lock-and-list.mdは旧Control Plane 26d9455、Rust Control Plane 81a55d6を記載する。現在の作業ツリーのHEADは3dc0c73で、Rust側の固定版との完全一致は確認していない。以下の既存比較結果は各記録に記された版と条件に限る。
- 受領・現在Executionの照会と有効性: 旧execution-management.ts:82はSerializable transactionで現在Executionを解決し、execution-validity.ts:324はTask・Claim・Execution・Leaseの識別子、状態、世代、期限を検査する。Rustの候補はrunner_task_receipt.rs:294、runner_session.rs:214から呼ばれるrunner_lease_check.rs:55。lifecycle-comparisons.tsv:12は開始済みタスクの受領拒否と件数一致のみを示す。runner-state-lock-and-list.mdの依存版比較は通常の受領成功・拒否と保存件数を示すが、全有効性理由やSerializable競合・ロールバックの同等性は示さない。
- WAITING停止状態の有効性と再開条件: 旧execution-validity.ts:494はWAITING情報、Claim・Execution・Leaseの一致、安全停止証明とLease解放状態を検査し、:652は依存、競合、baseline、Runner、空き枠、binding、世代、contractを再確認する。旧claim-reservation-waiting-resume.ts:149,517が条件を利用する。Rust runner_task_receipt.rs:355からrunner_task_resume.rs:58に進み、同ファイル:10-52,120以降で保存状態、権限、依存、Lease、競合と空き枠を確認する。既存の説明は受領・再開の成功、再送、拒否および一部の保存状態差を示すが、各条件の組合せや停止証明の全分岐の同等性は証明しない。
- 再開時の旧・新Execution引継ぎ: 旧execution-validity.ts:928,935は旧待機または復元失効済み試行と新Execution・Leaseの識別、試行番号、Runner・Session・世代を検査する。旧claim-reservation-waiting-resume.ts:613が通常または復元前の読取りを呼ぶ。Rust runner_task_resume.rs:38-41,96-109,160-187は旧試行を選択し、復元時のClaim再結合と新Lease・Execution作成を行う。runner-state-lock-and-list.mdは再開可能な保存状態に既知の差があると記録するが、参照先の詳細な比較表は指定read scope外のため独立確認していない。
- 復元世代変更による失効: 旧execution-management-read.ts:793は新世代と異なるSTARTING・RUNNINGをINVALIDATEDにし、終了時刻と版を更新する。Rust restore.rs:153,190付近にも対象Executionの失効処理がある。指定された比較行から、この操作の対象集合、WAITINGの扱い、件数、原子性と失敗時ロールバックの一致は確認できない。
- 結果の認可と再送: 旧execution-validity.ts:21-40は結果認可用にSTARTING・RUNNINGに加えWAITINGを認識し、command-result-authorization.ts:8が参照する。workflow-result-replay-http.tsv:2-16は初回、同一再送、異なる結果、引継ぎ、現在Lease期限超過などのHTTPと保存8項目を比較して一致する。一方、同表:17-23には元命令の状態、旧Claimの終了済み試行、後続命令・操作ID衝突条件で既知のHTTP差がある。結果認可の全状態・全識別子条件を証明するものではない。
- heartbeat-lease-traces.tsvの範囲確認: 開始時刻・期限やSession変更、遅着応答の指定ケースで時点ごとの結果は一致している。これは記録された生存通知・Lease更新のトレースであり、Control PlaneのDB更新・失効トランザクション全体の比較としては扱えない。
- 試験・変更: 契約に従い既存試験は再実行せず、ファイル変更・外部接続も行っていない。source-behavior-index.tsv:586-587は双方を部分照合とし、全トランザクションと失敗効果は未立証と記録している。

## Findings

- なし

## Follow-up

- 固定Rust版81a55d6の該当ソースを固定原典と照合し、現在Executionの不一致・期限境界・世代不一致ごとに、HTTP応答とDB変化を確認する。
- WAITINGの安全停止証明、Lease保持・解放、再開条件、旧新Session・試行番号と復元再結合の分岐について、既存比較で未確認の条件を特定して比較する。
- 復元世代変更時にSTARTING・RUNNING・WAITINGと新旧世代を組み合わせ、失効対象、終了時刻、版、関連行および失敗時の原子性を比較する。
- Serializable競合や後続行の挿入失敗時に、受領・再開・結果取込みの全関連DB行がどのように確定またはロールバックされるかを比較する。

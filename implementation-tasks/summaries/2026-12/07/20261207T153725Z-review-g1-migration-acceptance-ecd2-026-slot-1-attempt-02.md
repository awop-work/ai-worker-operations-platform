# review-g1-migration-acceptance-ecd2-026 実行Summary

- Task: review-g1-migration-acceptance-ecd2-026
- Worker: slot-1
- Attempt: 4492a958-4d5e-4169-8adf-e369e2c1bb03
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-07T15:37:25.429Z

## 実行結果

既存記録を照合した結果、現行の実機検証3件は主要な未完了項目を表しているが、通常Checkpointの停止から保存・再開までをどの項目で受け入れるかが明示されていない。統合確認APIにもStagingでの追加証拠が記録上残るが、それが独立した実機受入条件かは提示された根拠では不明。現行配布版ソースの実DB CIと、Stagingで実際にデータを変更した証拠は区別した。

## 変更Path

- なし

## 検証

- 指定された移植資料、Ticket、過去レビューおよびSummaryの読取照合: 完了。外部接続、試験の再実行、ファイル変更は実施していない。

## Findings

- 報告（未検証）: 基準: Control Plane ecd2b5c7とWeb 68adf446のStaging稼働は implementation-tasks/summaries/tickets/11-release-plan/AWOP-11-02-R2/20261207T151834Z-coordinator-control-plane-merge-staging.md に記録されている。署名・公証済みRunner 0.2.6の実機導入とStaging接続は implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-21-C12-D1/20261207T145900Z-coordinator-staging-cli-availability-026.md に記録されているが、その実測時のControl Planeは80a6048である。ecd2b5c7との組合せで同じ操作を実施した証拠とは扱えない。
- 報告（未検証）: 受領・再開: docs/migrations/rust/compatibility-matrix.md:82 のローカル混在試験は受領と重複排除を示し、implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-22-C2/20261205T060311Z-coordinator-retained-execution-cli-acceptance.md はCLI受領・再開時に既存ExecutionとJournalを確認する局所試験を示す。一般Taskの実機での受領、Lease照会、結果、取消し、処理後の再接続は、現行一覧の一般Task限定実行に残る。過去の0.2.4レビューは実機受入未成立と判定しており、0.2.6の初期解析予約の受領を一般Taskの成功に読み替えられない。
- 報告（未検証）: 判断への回答: implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-22-C5-D3/20261203T140444Z-slot-1-attempt-01.md はSession・登録等の制約を維持した明示回答、拒否、操作ID再送の局所試験を示す。回答後も判断待ちで自動再開しない。実サービスへの接続は行っておらず、現行配布版の実機回答の証拠は指定範囲では不明。
- 報告（未検証）: Finalizer開始・割当: docs/migrations/rust/compatibility-matrix.md:191 は隔離DBの公開APIで旧操作を照合した後に手動開始し、同じExecutionに残る命令をRunner受領APIが返すことを示す。implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-19-C11-D1-R1/20261207T064444Z-coordinator-runner-finalizer-db-reconciliation.md は通常起動の修正後、ローカルHTTPSと実DBで復旧通知の再送・重複防止を示す。署名済みRunnerとStagingの切断後復旧は現行一覧に残る。
- 報告（未検証）: 判断待ち通知: implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-22-C3/20261203T224049Z-coordinator-rust-summary-correction.md は通常サービスの保存済み通知配送と不明時の同一ID再送を局所試験で示す。署名済みRunnerから実Control Planeへの配送は同記録のFollow-upであり、現行配布版での成功証拠は指定範囲では不明。一般Task限定実行の中で判断待ち通知を確認する予定かも明示されていない。
- 報告（未検証）: CHECKPOINT命令: implementation-tasks/summaries/tickets/04-workflow/AWOP-04-13-R3/20261203T152824Z-coordinator-rust-active-checkpoint.md は実ゲストを起動しない局所試験で停止結果と受領証・再送を確認し、implementation-tasks/summaries/tickets/04-workflow/AWOP-04-13-C1/20261203T154248Z-coordinator-rust-checkpoint-result-http.md は実DBと公開HTTPルーターで同期・キュー両経路の保存、Lease解放、重複・競合を確認した。両記録は正規配布Runnerによる実行中命令の停止からDB保存、指定Checkpointでの再開・新Executionへの移行を残している。現行3件のどれがこの受入条件を包含するか不明であり、一般Task限定実行の内訳として明記する必要がある。追加シナリオが必ず独立に必要とまでは断定できない。
- 報告（未検証）: Worktreeの紐付け: implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-07-C0/20261203T135029Z-slot-1-attempt-01.md は既存Bindingと同意を使う認可読取、識別情報・root・remote・基準Branchの不一致や破損の拒否を局所fixtureで確認した。現行配布版の一般Task実行に伴う実機の紐付けは指定範囲では確認できない。一般Task限定実行でこの経路を通るかは不明。
- 報告（未検証）: 取下げ済み依頼の本人向け詳細: implementation-tasks/summaries/tickets/03-request-contract/AWOP-03-01-D1/20261203T114018Z-coordinator-rust-withdrawn-request-verification.md は4状態からの取下げ後の詳細、一覧除外、本人・Project境界と終端性をローカル実DBで確認したが、当時の統合試験全体には別の失敗があった。今回の契約で指定された同一Git treeのCI成功と session_http_matches_cookie_csrf_and_persisted_transition からの check_request_mutations 呼出しを、ecd2b5c7配布ソースに対する実DB CI証拠として採用する。Stagingで取下げを実行した証拠ではない。
- 報告（未検証）: 元の9件の整理: 指定された10.3の集計説明ではRunner 7件・Control Plane 2件であり、Workflow命令は正式な試験入口へ移された。旧通常入口で対象外だったことと、正式入口での試験対象であることは別で、成功した正式入口の実機試験を示す証拠は指定範囲では不明。タスク付き初期解析は旧版通常入口でも拒否されるため、通常入口で成功させる移植漏れとして数えない。取下げ詳細は後日追加された項目であり、元集計と現在の7項目を単純に同じ母数として比較しない。
- 報告（未検証）: 統合確認API: implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-05-C1-I2/20261203T234416Z-coordinator-rust-integration-confirmation-http.md は候補取得、拒否、正常確定とDB履歴をローカルの認証付きHTTP・実DBで確認し、Staging配布版で候補取得から保存までをFollow-upとしている。今回の契約にある同一treeのCI成功と check_integration_confirmation 呼出しは現行配布版ソースの実DB CI証拠であり、Stagingでの書込み証拠ではない。現行3件にこのStaging確認は明記されていないが、独立した実機受入条件か、追加の配布環境証拠かは提示された計画転記と記録だけでは判定できない。
- 報告（未検証）: 初期解析の停止・再接続: 0.2.6の実機では既存予約の受領と安全停止結果の反映を確認したが、対象Demoに未解決呼出し19件があり、Codexの意味提案は起動していない。Codex実行中の停止・再接続は現行一覧に残る。

## Follow-up

- 一般Task限定実行の受入内訳に、通常Checkpointの停止・DB保存・再開と新Executionへの移行が含まれるか明記する。判断待ち通知とWorktree紐付けも同じ実行で確認するか、証拠の対応先を明確にする。
- 統合確認APIのStagingでの候補取得から保存までを、必須の実機受入条件として扱うか、現行配布ソースのCIに対する追加証拠として扱うかを、元計画の判断根拠に照らして確認する。

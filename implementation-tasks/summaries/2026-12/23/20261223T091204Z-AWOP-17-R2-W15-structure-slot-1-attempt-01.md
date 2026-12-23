# AWOP-17-R2-W15-structure 実行Summary

- Task: AWOP-17-R2-W15-structure
- Worker: slot-1
- Attempt: 44db7aaf-95d1-4568-90db-8b76b601b82d
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-12-23T09:12:04.506Z

## 実行結果

指定範囲の構造レビューを完了しました。改善解析の4指標、期間・集計時点、権限確認はWebとControl Planeで整合しています。Task詳細では、再送前の一時的な照会失敗で未確定の操作IDを失う退行を1件確認しました。不要な依存追加や循環依存は確認されませんでした。

## 変更Path

- なし

## 検証

- git rev-parse HEAD develop、git log、git diff --stat、git diff --name-only、git ls-files --others を指定パスに限定して確認: Webは51f336758537..f242c2d495d1の2件、Control Planeは8cf8bc487fad..f451105c10a1の1件。各HEADは指定終点と一致し、対象パスに追加差分・未追跡ファイルなし。ローカルdevelopはそれぞれ3354c46d651d、3236c9c1d589で指定終点とは異なる。
- 正式Ticket AWOP-17-18-C18、AWOP-17-18-C17、AWOP-17-10-C18、requirements/04-workflow.md、15-improvement-proposals.md、12-acceptance-scenarios.md、detailed-design/api/README.md、wave-review.mdを照合: AC-26の条件別判定と再指示、AC-32の6件、取消し後の件数、本人・管理権限、照会時点の要件を確認。
- WebのProposals.tsx、use-proposals.ts、api.ts、対象page.tsx、tests/improvement-proposals/interaction.test.tsx:400-535を静的確認: 完了時のみ4指標を表示し、分母0と分子0を区別。再照会はGETで、完了応答後に権限を再確認する。Project切替、失効、応答逆転、取消し、訂正、照会失敗、予約応答消失の操作試験を確認。
- Webのproject-dashboard.tsx、task-repairs.tsx、task-changes.tsx、task-work-api.tsとtests/project-dashboard/render.integration.test.tsx:2922-3106,3151-3184,3234-3260を静的確認し、git show 51f336758537:src/app/project-dashboard/task-repairs.tsxと比較: 未達・未確認の混在、再評価、契約変更、旧履歴、待機理由、失効、遅延応答の処理を確認。変更前は再送前の照会失敗でもpendingを保持していたが、変更後はfailureだけの状態に置換する。既存の応答消失試験は再送前の照会が成功する場合を扱う。
- Control Planeのcrates/awop-control-plane/src/browser_improvement_analysis.rs:36-93,207-248、src/improvement_analysis/records.rs:11-65、tests/improvement_analysis.rs:469-600、tests/improvement_analysis/verification.rs:253-465を静的確認: 予約者、Project、復元世代、現在の管理権限を照合する。元の評価日時を指定タイムゾーンの期間で絞り、同一トランザクションの集計時点で根拠の有効性を判定する。権限変更との競合、取消し前後の件数、分母0、再予約・元記録変更の防止を検査する試験を確認。
- Web package.json:23とgit show 1f73654db440:browser-api/improvement.ts:17-47、Web src/app/improvement-proposals/api.ts:264-275を照合: Web固定版のProtocolは完了応答の集計有無、割合と件数の整合を検証する。WebはProject、操作、Runner、期間、解析ID、版を照合する。ローカルProtocolの対象ファイルは固定版と同一。

### 受け入れ条件ごとの報告（最終判断前）

- 条件 1  met  検証 [1,2,3,4]  改善解析とTask詳細の実装・操作試験を追跡し、依存関係、責務、失効・遅延応答、失敗処理を確認した。再送前の照会失敗に関する退行を1件報告した。
- 条件 2  met  検証 [1,2,3,5,6]  指定版のControl Plane、Web、固定Protocol間で期間、集計時点、権限境界の整合を確認し、対象版と未実施の検証を明示した。

## Findings

- 報告（未検証）: 【要修正・中】Web src/app/project-dashboard/task-repairs.tsx:162-180,219-222,265-278。修正指示のPOST応答を失い「同じ内容で再送」を選んだ際、事前の履歴GETが一時的に失敗すると、sentがfalseのためpendingを含まないfailure状態に置き換わる。詳細の再読み込みでも元の操作IDと入力は復元されない。変更前の同ファイル:169-172ではpendingを保持していた。再入力すると新しい操作IDになるため、同じ指示として照合する経路を失う。requirements/04-workflow.md:269-271、detailed-design/api/README.md:105-106,329-330の再送条件に関係する。サーバー側で実際に二重実行されることまでは確認していない。
- 報告（未検証）: 【整合確認】Web src/app/improvement-proposals/Proposals.tsx:23-76とuse-proposals.ts:47-65,92-145、Control Plane crates/awop-control-plane/src/browser_improvement_analysis.rs:207-248、src/improvement_analysis/records.rs:11-65で、集計責務と表示責務は分離されている。Webが表示する予約時の期間はAPI応答との一致を確認済みで、集計時点は応答値を使用する。
- 報告（未検証）: 【整合確認】Web src/app/project-dashboard/task-repairs.tsx:35-86,140-155,228-251は、最新評価と後続の検証、再承認前の履歴を区別する。task-changesへの追加依存は型参照のみで、実行時の循環依存や新規パッケージ追加は確認されなかった。
- 報告（未検証）: 【未確認】依頼に従い実装、操作試験、DB試験は実行していない。W14の未着手実機確認は対象外。W15の専用DB・Runner・実画面を使った件数照合の成否は、この静的レビューでは判定していない。

## Follow-up

- Coordinatorに修正要否の判断を依頼する。Task詳細の再送前に履歴照会だけが一時失敗した場合も、旧評価を非表示にしたまま未確定操作を保持し、同一利用者・Task・権限・対象結果の再確認後に同じ操作IDで照合できるようにする。権限失効時は破棄する。既存の応答消失試験に、再送前の一時失敗と復旧を加えて確認する。

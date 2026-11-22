# test-audit-runner-batch-045 実行Summary

- Task: test-audit-runner-batch-045
- Worker: slot-1
- Attempt: c08f8227-6a9e-4a97-85bd-f60dfd98a8f9
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T19:43:06.002Z

## 実行結果

静的監査: test宣言14箇所、実行時に登録されるケース21件。主分類はA 20、B 1、C/D/E/F/U 0。テストは実行していない。Aは調査した関連テストとの比較に基づく保持推奨であり、リポジトリ全体に同一の検出が存在しないことの証明ではない。

## 変更Path

- なし

## 検証

- 静的読取: 対象テスト、package.json、tsconfig.test.json、.github/workflows/ci.yml、関連finalizer・integration testおよび正式Ticket: 実行経路、登録数、assertion、関連代替を確認。テスト・コマンドの実行は契約により行っていない。

## Findings

- 報告（未検証）: 基準: Runner対象はすべて tests/unit/awop-07-12-r6-remote-cancel-finalizer.test.ts。以下の行番号は同ファイル。仕様根拠は spec/implementation-tasks/07-conflict-and-gates/tickets/AWOP-07-12-R6-production-remote-cancel-transport.md:63-69,82-90（remote照合、旧Session／attempt拒否、通知喪失時の再照合）。
- 報告（未検証）: CI: tsconfig.test.json:3-8 が対象をコンパイルし、package.json:21-23 のunit globが対象生成物を拾う。.github/workflows/ci.yml:72-76 はcompile後にunitを実行する。先行ステップの成功などを前提とする静的な実行経路であり、この監査ではCI結果も実行成功も確認していない。実行状態とテスト価値は別軸で重なり得る。Dと判定する根拠は見当たらない。
- 報告（未検証）: 静的14宣言の内訳: 12件は各1登録、:427が3登録、:506が6登録で合計21。:64のfailure/forged、:156のbefore/after×headRefName/baseRefName/headRefOid、:366のremote-state/dispatch-attemptは各test内部の反復であり、別々の登録ではない。いずれも先行iterationの失敗で後続iterationが実行されない。
- 報告（未検証）: :64 A — Journal failures and forged thrown codes do not start remote cancel operations: failure（戻り値の失敗）とforged（同じcodeを持つ例外）の両方でnull、外部process 0を検証し、Journal障害時の誤実行を防ぐ。
- 報告（未検証）:  :85 A — failed Journal Result persistence reconciles a remote close without repeating it: 保存失敗後STARTED、再試行でSUCCEEDED、closeは1回、Journal結果保存を確認。副作用成功後の永続化障害からの回復境界。
- 報告（未検証）:  :120 A — already closed and already absent are confirmed without a mutation: CloseとDeleteの2 actionそれぞれのSUCCEEDED観測CLOSED/ABSENTとmutationなしを同一ケースで確認。
- 報告（未検証）:  :156 A — a changed pull request identity never confirms a close: before/after×headRefName/baseRefName/headRefOidの6反復。beforeはREJECTED/REMOTE_IDENTITY_CHANGED/close 0、afterはUNKNOWN/REMOTE_STATE_UNKNOWN/close 1を確認。3種類のtarget identityと実行前後の異なる安全境界。
- 報告（未検証）:  :188 A — a changed remote branch identity is rejected without deleting it: 異なるOIDのbranchをREJECTED/REMOTE_IDENTITY_CHANGEDとし、delete 0。:156のPR identityとは異なるbranch boundary。
- 報告（未検証）:  :216 A — creates one Revert Request and reports only after its integration is confirmed: 未統合でnull、後にMERGEDならREVERT_INTEGRATED・SQUASH、revert 1回、通知前後の状態を確認。Revertの実際の統合待ちと冪等性。
- 報告（未検証）:  :297 A — binding failure cannot replace a saved result or mark it notified: 成功保存後にbinding解決が失敗してもnull、保存Resultそのまま、NOT_NOTIFIED。再送時の結果・通知保全。
- 報告（未検証）:  :321 A — a binding rejection is saved before it can be sent: binding失敗でREJECTED/REPOSITORY_BINDING_UNAVAILABLE、process 0、保存ResultとNOT_NOTIFIEDを確認し、明示送信後NOTIFIED。
- 報告（未検証）:  :341 A — replay rechecks the remote state and returns the exact stored result: 時刻変更後も保存済みResultと厳密一致、観測2回、送信前後の通知状態を確認。:85の保存失敗回復とは保存済み結果の正常replayという入力が異なる。
- 報告（未検証）:  :366 A — replay does not replace the stored result when the remote state or attempt changes: remote-stateとdispatch-attemptの2反復でnull、既存ResultとNOT_NOTIFIED維持、mutation 0。変更された観測／attemptによる不正な再確定を検出。
- 報告（未検証）:  :396 B — a later merged Revert observation cannot replace or acknowledge a stored UNKNOWN Result: 初回UNKNOWN、後にMERGEDかつfresh attemptでもnull、旧ResultとNOT_NOTIFIED維持、mutation 0。代替 tests/integration/awop-07-12-r6-remote-cancel-loop.test.ts:1074-1129 は同じUNKNOWN→MERGED・fresh attemptを同じfinalizerで実行し、同じnull、保存Result、通知状態、mutationを検証する。代替は実Journalとloopも使用するため境界が広いが、当該入力・fault・観測を含む。重複と判断しても実行可否とは別。
- 報告（未検証）:  :427 A — invalidated Session stops after receipt without losing Journal state: receipt後の無効化でnull、STARTED、binding 0、process 0。
- 報告（未検証）:  :427 A — invalidated Session stops after binding without losing Journal state: binding中に無効化、null、STARTED、binding 1、process 0。
- 報告（未検証）:  :427 A — invalidated Session stops after result-save without losing Journal state: 保存後に無効化しnull、SUCCEEDEDとNOT_NOTIFIED維持、Session復帰後に保存済みResultを再生。receipt/bindingとは異なる保存後境界。
- 報告（未検証）:  :471 A — a fresh claim after an interrupted intent can replay its saved Result: binding中の中断後、fresh dispatch attemptで結果保存、pendingCommandsにfresh command、同一Result再生、送信後pending空、mutation 0。旧intentと新attemptの再接続契約。
- 報告（未検証）:  :506 A — CLOSE_PULL_REQUEST / observation: 最初の観測中にSession無効化、null・STARTED・mutation 0。
- 報告（未検証）:  :506 A — CLOSE_PULL_REQUEST / mutation: close中に無効化、null・STARTED・mutation 1、回復で再観測しSUCCEEDED、close再実行なし。
- 報告（未検証）:  :506 A — DELETE_REMOTE_BRANCH / observation: 最初の観測中にSession無効化、null・STARTED・mutation 0。
- 報告（未検証）:  :506 A — DELETE_REMOTE_BRANCH / mutation: delete中に無効化、null・STARTED・mutation 1、回復で再観測しSUCCEEDED、delete再実行なし。
- 報告（未検証）:  :506 A — CREATE_REVERT_REQUEST / observation: 最初の観測中にSession無効化、null・STARTED・mutation 0。
- 報告（未検証）:  :506 A — CREATE_REVERT_REQUEST / mutation: revert中に無効化、null・STARTED・mutation 1、回復で再観測し未統合のためnull、revert再実行なし。:506の生成パラメータはaction=[CLOSE_PULL_REQUEST, DELETE_REMOTE_BRANCH, CREATE_REVERT_REQUEST]×phase=[observation, mutation]。
- 報告（未検証）: 全ケースはmock processを使用し、実GitHub接続を検証しない。Eは実境界の反復を要求するため適用していない。C/Fを示す十分な根拠もない。基準commit ceec19caf5a86c11c8bd5c9709473338aa5586aeは依頼側から提示され、開始時git statusにも同じ短縮HEADがあるが、現在の実ツリーと基準との差分は独立検証していない。

## Follow-up

- なし

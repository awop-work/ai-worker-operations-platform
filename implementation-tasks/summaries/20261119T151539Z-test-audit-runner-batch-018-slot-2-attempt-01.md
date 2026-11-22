# test-audit-runner-batch-018 実行Summary

- Task: test-audit-runner-batch-018
- Worker: slot-2
- Attempt: c14c8394-9af8-431b-84ee-5c33789a0090
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-19T15:15:39.704Z

## 実行結果

静的監査。対象は36個のtest宣言、ループ展開後74ケース。暫定分類はA 68、U 6、B/C/D/E/F 0。全リポジトリ中の代替テストとの境界・障害の同一性を網羅的には証明できていないため、Aの一意性は暫定で、監査全体はpartial。実行・編集・外部接続はしていない。

## 変更Path

- なし

## 検証

- 静的閲覧: 対象テスト、package.json、tsconfig.test.json、CI workflow、該当要件と関連テスト名: 完了。テスト実行は禁止されているため未実施。

## Findings

- 報告（未検証）: 基準: tests/unit/awop-04-13-runner-workflow.test.ts の行番号を以下では短く L と表記。対象の静的宣言は36、登録ケースは74。各ケースの価値とCI実行状態は別軸で重なり得る。Aは重要境界として残す暫定判断であり、他テストの完全な不存在証明ではない。B/Eは同一の入力境界・結果・障害を持つ具体的な代替を確認できず付与しない。
- 報告（未検証）: CI: .github/workflows/ci.yml:3-7,72-76 はPR/main pushでコンパイル後unit実行。tsconfig.test.json:3-8 がtestsを収集し、package.json:21-23 のunit globは対象のコンパイル済みファイルに一致。対象にskip条件は見当たらないが、依存取得等の先行ステップ失敗なら実行されず、実際のCI結果は未確認。Dと価値分類は本来重複可能で、今回はDと断定できない。
- 報告（未検証）: L36 A（1）: liveとdurableの保持資源について順序差、空・重複・未知・非文字列・null・アクセス失敗、および不正statusを拒否する複合境界。
- 報告（未検証）: L62 A（1）: workflow evidenceのdurable JSON往復とcontract version不一致のreplay拒否。
- 報告（未検証）: L71 A（3）: phase=before-execution、after-execution、after-result。各段階のSTALE_SESSION拒否とprocess開始回数・result読取回数を検証。
- 報告（未検証）: L102 A（5）: stage=EXPLORE、IMPLEMENTATION、VALIDATION、EVALUATION、SUPERVISION。stageとdomain FAILを保持しつつprocess COMPLETEDを維持。実際の隔離OS境界はモックなので証明しない。
- 報告（未検証）: L117 A（1）: host出力能力欠落時にDISABLED、process未開始。
- 報告（未検証）: L132 A（5）: output=undefined、外側traceの異なるexecutionId、内部executionId不一致、秘密らしい出力、ローカル絶対パス出力。いずれもexit 0からFAILEDとなりworkflowを返さない。同名5登録。
- 報告（未検証）: L144 A（1）: 現行結果のread例外をFAILEDかつworkflowなしにする。
- 報告（未検証）: L158 A（9）: field=projectId、repositoryId、taskId、executionId、runnerId、runnerSessionId、commandId、operationId、restoreGeneration。accepted envelopeとworkflow traceの各不一致をdispatch前に拒否。
- 報告（未検証）: L169 A（1）: 現行envelopeと一致するworkflow commandがEXECUTEとしてparseされtraceが保持される。テスト名のdispatcher到達そのものは呼び出していない。
- 報告（未検証）: L181 A（1）: hostによるexecutable変更をDISABLEDとしてprocess未開始、さらに実行境界未提供の場合os-boundary-unavailableで停止。2つの異なる防護を同一testに含む。
- 報告（未検証）: L197 U（1）: assertCurrent例外が伝播しprocess未開始は検証するが、human decisionが承認されないこと自体は観測していない。名称より検出範囲が狭く、一意性も未確認。
- 報告（未検証）: L206 A（1）: validation domain失敗をCLI FAILEDに投影し、process COMPLETEDを変更せず、workflowなし入力は同一オブジェクトを返す。
- 報告（未検証）: L213 A（1）: Validation result内のresend operation aliasを維持しつつtraceのwire operation identityを維持。
- 報告（未検証）: L228 A（1）: authenticated workflow sourceとclaim/session/repositoryの一致を正常系と複数不一致で判定。null、owner、claim側project/task/execution/runner/session、session側runner/session/generation、repositoryを検査。
- 報告（未検証）: L273 A（1）: authenticated stage eventをreceipt operationにjournal記録し元traceを保持、再読込後通知配送と継続可能を確認。
- 報告（未検証）: L290 A（8）: change=unknown-operation、raw-receipt、owner、task、execution、runner、session、generation。各改変を拒否しjournal未追加かつdecisionPending不変。
- 報告（未検証）: L307 A（1）: decision request後は継続不可、answer先にはstage operationを渡し、endpoint失敗後も自動再開しない。
- 報告（未検証）: L322 A（1）: journal保存通知をrestore generation変更後に再生すると拒否し配信しない。
- 報告（未検証）: L333 A（1）: Codex implementationのworkspace-write sandbox argvと危険なtask引数拒否。セキュリティ境界の引数検証。
- 報告（未検証）: L341 A（3）: stage=EXPLORE、EVALUATION、SUPERVISION。Claudeのread-only stageはadapterが拒否し、dispatcherでもhost準備・process開始前にDISABLED。
- 報告（未検証）: L351 A（3）: 同じ3 stageでCodexのread-only sandboxと分離された固定result出力先argvを確認。
- 報告（未検証）: L357 A（1）: Claude IMPLEMENTATIONでwritable stage用commandとargvを確認。
- 報告（未検証）: L366 A（2）: stage=VALIDATION、EVALUATION。古いdomain result IDをparseWorkflowResultで拒否。Journal/resendそのものは呼ばない。
- 報告（未検証）: L370 U（2）: stage=VALIDATION、EVALUATION。promptにhost-owned result IDとaccepted validation referenceが含まれることのみ確認。prompt文字列単独の重要性・他テストとの同一性は未確定。
- 報告（未検証）: L376 A（1）: Validationの正しいresultIdと矛盾するroot resendIdの組合せを拒否。
- 報告（未検証）: L382 A（2）: stage=VALIDATION、EVALUATION。hostがroot result identityを設定、nested accepted referencesと元入力を保持、Validation aliasesを正規化、durable replayと旧ID拒否、operation別IDを確認。
- 報告（未検証）: L402 A（1）: Validationの矛盾したprovider resultId/resendIdをhostが修復せず拒否。
- 報告（未検証）: L410 A（3）: stage=VALIDATION、EVALUATION、SUPERVISION。モックfetchを使うHTTP claim-loop経由で初回送信失敗後に同一envelopeを再送し、result IDと入力参照またはSupervisor carrierを確認。実ネットワークではない。
- 報告（未検証）: L458 A（3）: golden=bound、legacy、unicode。移行前のtask/binding token、worktree ID、branch名、runner側pathと公開helperの一致を固定値で検証。
- 報告（未検証）: L468 U（1）: legacy binding IDの省略とundefinedの等価性、内部fingerprintのNUL区切り形式、digest truncationを併記。互換性と内部詳細が混在し、他ケースとの重複と分割要否が未確定。テスト名のroot containmentを直接assertしていない。
- 報告（未検証）: L474 U（1）: task IDのNULを含む入力の拒否とエラーパターンを確認。公開helperへの委譲による検出の独自性は未確定。
- 報告（未検証）: L487 U（1）: IMPACT_REVIEW promptにcarrier keyとaccepted validation/map referenceが含まれる。実際の契約・AI応答の保証や他ケースとの差は未確定。
- 報告（未検証）: L493 A（3）: extra=resultId、verifiedImpact、checkpointProof。SUPERVISION outputのC1 carrier外の各キーを拒否。
- 報告（未検証）: L497 A（1）: server所有mapVersionIdをdraftで拒否し、sourceResultIdとaccepted Evaluationの不一致をcommand parsingで拒否。
- 報告（未検証）: L502 A（1）: 14回のassertion内ループでreplan project/contract/request version、impact repository/task/generation、evaluation project/execution/result kind/validation ID、base map、digest、commit SHA、content identifierを改変し拒否。正常系のcontent referenceも確認。これは14件の追加登録ではない。
- 報告（未検証）: L528 A（1）: dispatcher出力にissued Supervisor carrierのみを保持しdurable round-trip、result ID不混入とcommand input不変を検証。名称のJournal配送自体は呼んでいない。
- 報告（未検証）: 要件との関係: spec/requirements/04-workflow.md:59-61,116 は不合格からSupervisorへの移行と人間の追加許可を規定し、同:156-158 は検証記録と識別子を規定。spec/requirements/08-maps.md:91-110 はPlanned/Verified Impactと照合を規定。runner/AGENTS.md:11-17 はsession/generation、Journal、再実行安全性と漏えい防止を明示。
- 報告（未検証）: 関連する代替候補として tests/integration/awop-04-13-runner-workflow.test.ts:37,355,389,427 にHTTP retry、Claude拒否、旧Worktree、IMPACT_REVIEWの実境界テストがあるが、対象各ケースと入力・結果・故障の完全一致は確認できていないためB/Eにしない。
- 報告（未検証）: 開始時に提示されたgit statusはclean、最新commit短縮IDはceec19cで指定baselineと整合するが、実際のHEAD完全IDと以後の差分は独立に検証していない。後続変更の証拠は観測していない。

## Follow-up

- Aの一意性を確定するには、関連する他のunit/integrationケースをケース単位で比較し、同一の入力境界・観測結果・障害を満たす代替の有無を確認する。
- L197、L468、L474、L487、L370の各Uについて、仕様上の必要性と重複を追加検討する。

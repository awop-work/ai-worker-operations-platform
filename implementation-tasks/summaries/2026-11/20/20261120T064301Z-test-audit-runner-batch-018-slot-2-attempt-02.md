# test-audit-runner-batch-018 実行Summary

- Task: test-audit-runner-batch-018
- Worker: slot-2
- Attempt: 56463387-91a4-4a65-bdd9-2240efd74747
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-20T06:43:01.611Z

## 実行結果

静的監査: 36個のtest宣言から74ケースが登録される。主分類はA 67、U 7、B/C/D/E/F 0。実行状態とテスト価値は別軸であり、CIの収集対象であることは実行成功や価値の証明ではない。テスト実行・リポジトリ変更・外部接続は行っていない。指定baselineからの変更有無は独立検証していない。以下の行番号はすべて tests/unit/awop-04-13-runner-workflow.test.ts を指す。Aは観察した重要な故障検出に基づく暫定的な保持分類であり、リポジトリ全体での絶対的な唯一性の証明ではない。

## 変更Path

- なし

## 検証

- 静的参照: package.json、tsconfig.test.json、.github/workflows/ci.yml、対象testおよび関連requirements: CI収集経路と36宣言・74生成ケースを静的に確認。テスト・CI・baseline一致は実行検証していない。

## Findings

- 報告（未検証）: CI: .github/workflows/ci.yml:72-76 はcompile後にunit suiteを実行し、package.json:21-22 の glob は対象ファイルを含む。tsconfig.test.json:7 は tests/**/*.ts を含む。条件付きskipの宣言は対象ファイルに見られないが、CI前段失敗・runnerの可用性や実際の実行結果は未確認。D判定の根拠はない。
- 報告（未検証）: 要件根拠: requirements/05-local-runner.md:102,119,125 はstale拒否と復旧時の安全確認、同:155はWorktree分離を要求。requirements/10-deployment-and-quality.md:119,134 は復旧時の照合と旧状態失効を要求。これらは関連するA判定の根拠だが、個々の実装詳細すべてを直接規定するものではない。
- 報告（未検証）: L36 A (1): live/durableのheld resourcesについて順序、空・重複・未知・数値・null・アクセス例外、および不正statusを検査する。内部ループは6入力であり、追加のtest登録ではない。
- 報告（未検証）: L62 A (1): workflow evidenceのdurable JSON往復と古いContract versionのreplay拒否。
- 報告（未検証）: L71 A (3): before-execution、after-execution、after-result。各stale sessionを拒否し、開始・結果読取の回数も境界ごとに確認。
- 報告（未検証）: L102 A (5): EXPLORE、IMPLEMENTATION、VALIDATION、EVALUATION、SUPERVISION。各stageでdomain FAILを保持し、process statusをCOMPLETEDのままにする。executeはスタブでOS隔離自体は検証しない。
- 報告（未検証）: L117 A (1): host出力能力がない場合DISABLED、process開始なし。
- 報告（未検証）: L132 A (5、同名): undefined、異なるtrace executionId、output内の異なるexecutionId、秘密らしいsummary、local絶対pathを含むsummary。それぞれFAILEDかつworkflowなし。
- 報告（未検証）: L144 A (1): current resultのread例外はFAILEDでworkflowなし。
- 報告（未検証）: L158 A (9): projectId、repositoryId、taskId、executionId、runnerId、runnerSessionId、commandId、operationId、restoreGenerationの各不一致をaccepted commandのparseで拒否。最後だけ数値2。
- 報告（未検証）: L169 U (1): matching envelopeのparse成功とtrace保持を確認するが、test名と異なりdispatcher呼出しはない。成功経路の固有価値を他のケースと照合しきれていない。
- 報告（未検証）: L181 A (1): hostによるexecutable差替えをDISABLED・開始なしにし、別途OS boundary不在でDISABLEDと理由を確認。
- 報告（未検証）: L197 A (1): 準備時assertCurrent例外で拒否しprocessを開始しない。human decisionの非承認は直接assertしていない。
- 報告（未検証）: L206 A (1): validation domain failureをCLI failureへ投影し、元のprocess completionは維持、workflowなしは同一結果。
- 報告（未検証）: L213 A (1): Verifier resend aliasはoutput側に残り、wire traceのoperationIdを置換しない。
- 報告（未検証）: L228 A (1): authenticated sourceとclaim/session/repositoryの一致・不一致を検査。claimのproject/task/execution/runner/session、sessionのrunner/session/generation、owner、nullとrepository mismatchはtest内ループや個別assertであり追加登録ではない。
- 報告（未検証）: L273 A (1): 認証stage eventのreceipt operationへの対応、journal永続化・再読込、notification配送、継続可能状態を確認。
- 報告（未検証）: L290 A (8): unknown-operation、raw-receipt、owner、task、execution、runner、session、generation。各不正eventを拒否しjournal空・decisionPending不変を確認。
- 報告（未検証）: L307 A (1): later-stage decisionで待機し、回答失敗後も継続せず、回答先operationはstage operation。
- 報告（未検証）: L322 A (1): 保存済みnotificationを異なるrestore generationへreplayできず配送しない。
- 報告（未検証）: L333 A (1): Codex implementationのsandbox引数と、危険な任意Task引数の拒否を確認。
- 報告（未検証）: L341 A (3): EXPLORE、EVALUATION、SUPERVISIONのClaude read-only stageをprepareとdispatchの両方で拒否し、host preparationとprocess開始がない。
- 報告（未検証）: L351 A (3): EXPLORE、EVALUATION、SUPERVISIONのCodex read-only sandboxと別結果channelのargvを確認。
- 報告（未検証）: L357 U (1): Claude IMPLEMENTATIONのcommandとargvを厳密比較。利用者向けwritable flowとの関連はあるが、この引数配列の固有性・必要性は未確認。
- 報告（未検証）: L366 A (2): VALIDATION、EVALUATIONの古いdomain result IDをparseで拒否。journal・resend自体は呼んでいない。
- 報告（未検証）: L370 U (2): VALIDATION、EVALUATIONのpromptにHost result IDと受理済みvalidation referenceが含まれることを確認。AI実行や出力利用までの固有の故障検出は未確認。
- 報告（未検証）: L376 A (1): VALIDATIONの正しいresultIdと矛盾するroot resendIdを拒否。
- 報告（未検証）: L382 A (2): VALIDATION、EVALUATIONのHost側root identity付与、受理済みnested validation reference保持、入力非変更、durable replayと旧ID拒否。VALIDATIONだけ3種のroot aliasも確認。
- 報告（未検証）: L402 A (1): Hostは矛盾するVALIDATION resultId/resendIdを修復せず拒否。
- 報告（未検証）: L410 A (3): VALIDATION、EVALUATION、SUPERVISIONのHTTP client claim-loop構成、durable resultとsend失敗後の同一envelope再送、stage別identityを確認。fetchとsendはスタブであり実ネットワークや実journalからの再送は証明しない。
- 報告（未検証）: L458 A (3): bound、legacy、unicodeの固定goldenでshared/Runnerのworktree・branch identity byte互換とdigestを確認。legacy互換を考慮してFにしない。
- 報告（未検証）: L468 U (1): legacy binding IDの省略とundefinedの同値性、fingerprint、digestを確認。test名にあるroot containmentは直接検査しておらず、他のgoldenとの重複範囲は未確定。
- 報告（未検証）: L474 U (1): NULを含むopaque task IDのRunner helper経由拒否とエラーを確認。public helper側の同一境界検出が別にあるか未確認。
- 報告（未検証）: L487 U (1): IMPACT_REVIEW promptにcarrier名、unconfirmedItems、validation/map referencesが含まれることを確認。文字列包含以外の利用・固有価値は未確認。
- 報告（未検証）: L493 A (3): resultId、verifiedImpact、checkpointProofをSUPERVISIONのC1 carrier外に追加した各outputを拒否。
- 報告（未検証）: L497 A (1): server所有mapVersionIdをdraftに混入した結果、およびsourceResultIdが異なるcommandを拒否。2つの異なる境界を1ケースで検査。
- 報告（未検証）: L502 A (1): IMPACT_REVIEWの14個の不正変更をtest内で反復し拒否、正常なbaseCommitSha/contentIdentifierも検査。変更はreplan project・contract version・request version、impact repository・task contract task・restore generation、evaluation project・execution・resultKind・validation ID、空baseMap ID、不正planned digest・commit SHA・content identifier。14件は独立登録ではない。
- 報告（未検証）: L528 A (1): IMPACT_REVIEW carrierのdispatch、durable round-trip、transport result IDとcarrier内resultId不在、command input維持を検査。
- 報告（未検証）: B/Eは同じ入力境界・観測結果・故障を検出する具体的代替を確認できず採用しない。C/Fも低価値または旧契約・到達不能の十分な根拠がない。Uは削除推奨ではなく追加調査待ち。

## Follow-up

- Uの7ケースについて、同一境界と同一故障を検出する代替テスト、およびprompt/argvやlegacy互換に対する契約を確認する。
- 必要なら指定baseline ceec19caf5a86c11c8bd5c9709473338aa5586ae と実際の監査対象snapshotとの差分を別途検証する。

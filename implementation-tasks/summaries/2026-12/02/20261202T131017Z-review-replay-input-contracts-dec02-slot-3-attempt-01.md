# review-replay-input-contracts-dec02 実行Summary

- Task: review-replay-input-contracts-dec02
- Worker: slot-3
- Attempt: 60d25286-5471-41e9-af08-7e718987da48
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T13:10:17.469Z

## 実行結果

旧26d9455の3ファイルとRust 81a55d6の入口を部分照合した。旧の保存ライブラリのread・listUnnotified・replay、通常配送claimNext、Workflow結果の再受付は別操作であり、同じ名称だけで互換とは判定できない。旧replayは保存行を返す操作で、PENDING/SENTの確認後、同一性、現在のExecution、Session、Restore Generationの順に拒否する。通常配送の既存比較では、Repositoryが1件なら両版CLAIMED／SENT、2件なら両版EMPTY／PENDINGだった。ただし、この試験は保存ライブラリの全入力や拒否順序の互換性を証明しない。3ファイルの全実行時exportと利用先、Rust各入口の網羅的な対応は未完了のため、互換性の結論は保留する。ファイル変更と試験の再実行はしていない。

## 変更Path

- なし

## 検証

- git show 26d9455:src/control-server/persistence/command-outbox/command-replay-contract.ts; git grep 26d9455 -- src tests: 原典12–62、153–182、454–474行。version=1、17種のreplay/resultエラーコード、APPLICABLE、4種のResult status、replay可能status、発行済みErrorの生成・識別を提供し、input・identity・結果正規化・適用判定を再exportする。利用先にはcommand-replay-repository、command-result-repository、task-transport、finalizer、validation-result-acceptanceがある。全定数の個別利用先とRustのエラー表現の対応は未確定。
- git show 26d9455:src/control-server/persistence/command-outbox/command-replay-identity.ts: 原典28–117行。6実行時exportはcommandReplayIdentityPrefixConflict、sameStoredCommandResultReplayFields、commandReplayIdentityConflict、compareCommandReplayIdentity、isSameCommandOperation、isReplayableCommandStatus。比較順はoperationId、payloadDigest、指定済みの識別子等、safeParameters、sequence。保存Result比較は10個の識別・status・sequenceを等値比較する。前者の利用先はreplay repository、保存Result比較はresult repository supportとfinalizer reconcile。read側はprefixの後にsequence、safeParametersの順で比較する（command-replay-repository.ts:119–141）。Rust側に同一の独立比較APIがあるとは確認できていない。
- git show 26d9455:src/control-server/persistence/command-outbox/command-replay-input.ts: 原典50–170、171–474、487–970行。入力フィールド集合・境界値、形状検査、各種parser、JSON比較、command/resultのprepare関数を実行時exportする。readはprojectContextとcommandIdまたはoperationIdを要求し、replayはさらにoperationId、payloadDigest、現在のExecution・Session・Generationを要求する。Result readはresultId・commandId・operationIdのいずれかを要求し、createは識別情報・status・sequenceを要求する。readInputは未知キー、accessor、明示的undefined等を拒否し、JSONは深さ64を超える値や循環を拒否する。Result createは受信時刻を識別子のparseより先に検証する。全helperの個別利用先とRust入口ごとの入力・エラー順序は未照合。
- git show 26d9455:src/control-server/persistence/command-outbox/command-replay-repository.ts; git show 81a55d6:crates/awop-control-plane/src/runner_task_workflow_replay.rs: 独立保存操作: 旧repository:87–95、163–173、300–362行。readはcommandId優先で検索し、両ID指定時は未発見ならoperationIdを試す。listUnnotifiedはPENDING/SENTを対象とし、Executionで絞る場合は絞り込み後にlimitを適用する。replayはstatus→同一性→Execution→Session→Generationの順。Rust Workflow結果再受付はrunner_task_workflow_replay.rs:24–76、120–175で保存結果、2件のEvidence、認可・lease・現在の状態などを照合し、resultSequence省略を0とする。これは旧のcommand replayと異なる入口であり、両者を直接同等とは判定していない。
- Read spec/docs/migrations/rust/2026-11-30-parity/command-claim-scope.tsv and legacy-suite-results.tsv: 既存試験結果を再利用。通常配送について正規受領とWorkflow生成の両経路で、Repository 1件は両版CLAIMED／SENT、2件は両版EMPTY／PENDING。旧C0 unitは6成功、C1 unitは11成功、C0 DB結合は1成功で、いずれも失敗・skipは0と記録されている。旧スイートの成功だけではRustの同一入力・同一境界の一致は証明できない。

## Findings

- 報告（未検証）: 確認済みの操作差: 旧replayは未通知命令の保存行を検査して返し、通常配送は別のclaimNextを使う。RustのWorkflow結果再受付は、保存ResultとEvidenceを含む別の受領境界である。
- 報告（未検証）: 既存資料standalone-capabilities.md:32も、旧read/listUnnotified/replayの全条件とRustの対応を未確定としている。現段階で欠落や不具合と断定する根拠はない。

## Follow-up

- input.tsの全実行時exportを列挙し、それぞれの通常・独立・試験利用先を固定版で確認する。
- Rustの通常配送、結果受付、独立保存操作に対し、旧の入力拒否、検索・比較・失敗順序、Auditを同一入力で照合する。特に複数不正値、明示的undefined相当、JSON深度、sequenceの境界を確認する。
- 既存のResult replay試験結果とRust側の対応ケースを突き合わせ、未実施のケースと確認済みの差をファイル別に記録する。

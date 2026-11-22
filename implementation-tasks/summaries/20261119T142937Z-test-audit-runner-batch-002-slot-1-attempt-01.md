# test-audit-runner-batch-002 実行Summary

- Task: test-audit-runner-batch-002
- Worker: slot-1
- Attempt: 26067318-ca4f-4345-a998-a112da63d86a
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T14:29:37.062Z

## 実行結果

静的に40件のtest宣言を個別分類: A 39、U 1、B/C/D/E/F 0。Aは確認した範囲で重要な独自の故障・境界を検出するという判断であり、全Repositoryに同等テストが存在しないことの証明ではない。ループは別宣言ではなく各宣言内のケース。実行状態と価値は別軸で重なり得る。テスト実行・変更・外部接続なし。開始時提供のHEADはceec19cで指定baselineの短縮形と一致するが、完全なcommit IDやその後の変更は独立確認していない。

## 変更Path

- なし

## 検証

- 静的読取: 対象テスト、package.json、tsconfig.test.json、.github/workflows/ci.yml、spec/requirements/04-workflow.md; tests内関連参照検索: 40宣言を確認。実テストやCIは実行していない。以前のaudit分類は参照していない。

## Findings

- 報告（未検証）: 実行経路: .github/workflows/ci.yml:72-76 はcompile後にunitを実行し、package.json:15-23 のunit globが tests/finalizer/*.test.js を含む。tsconfig.test.json:1-8 は対象をコンパイル対象に含む。CIには前段成功やrunner可用性等の条件があり、実際のCI実行・成功は未確認。skip宣言は対象ファイル内に見当たらない。Dの根拠にはならない。
- 報告（未検証）: 要件根拠: spec/requirements/04-workflow.md:176-194 は検証Snapshot照合、順序、実状態照合、安全停止、force pushと自動merge禁止を規定する。以下のパスはrunner相対。
- 報告（未検証）: tests/finalizer/git-finalizer.test.ts:37 | pull request URLs reject unsafe and noncanonical forms | A | 正規URLとHTTP、認証情報、query、fragment、大文字host、番号・path不正等9入力を比較し、危険・非正規URLの受入回帰を検出。
- 報告（未検証）: tests/finalizer/git-finalizer.test.ts:222 | Finalizer maps Journal outcomes without trusting a forged thrown code | A | identity・storage・偽装throwの3ケースでreason分類とresolver/commit未呼出しを検査。偽装例外を信頼せず副作用前停止。
- 報告（未検証）: tests/finalizer/git-finalizer.test.ts:246 | Finalizer preserves an uncertain Commit when its Journal Result outcome fails | A | recordResultの明示write失敗でSTARTED保持、UNKNOWN相当の安全停止、再試行でもcommit一回。:467はthrowであり異なる入力境界。
- 報告（未検証）: tests/finalizer/git-finalizer.test.ts:265 | explicit operation failures and forged throws preserve classification and never repeat writes | A | COMMIT/PUSH/DRAFT_PR×明示4理由・偽装throwの15ケース。結果・Journal FAILED/UNKNOWN・replay・一回書込み・例外詳細非露出を検査。
- 報告（未検証）: tests/finalizer/git-finalizer.test.ts:312 | process failures are explicit and thrown error metadata is untrusted | A | process境界でauthenticationと偽装throwの2ケース、push/list/createの3操作それぞれの分類を検査。末尾call順は実装詳細も含む。
- 報告（未検証）: tests/finalizer/git-finalizer.test.ts:328 | authentication outcomes and forged observation throws remain distinct | A | PUSH remote readとPR list×明示認証失敗・偽装throwの4ケース。理由・Journal状態・後続書込みなしを検査。
- 報告（未検証）: tests/finalizer/git-finalizer.test.ts:363 | uncertain Commit and PR results reconcile completed effects without repeating them | A | Commit/PRの2ケース、効果適用後にUNKNOWNを返し実状態で成功へ照合、replayと単一書込み・Journal成功を検査。
- 報告（未検証）: tests/finalizer/git-finalizer.test.ts:401 | revoked Worktree capability prevents fake Finalizer operations | A | 発行済みcapabilityを失効後、binding無効・PRECONDITION_UNMET・FAILED記録・Git未実行を検査。
- 報告（未検証）: tests/finalizer/git-finalizer.test.ts:420 | Commit is persisted and replayed without a second Git write | A | 実ファイルJournalに成功・未通知を記録し同一command再送で結果一致・commit一回を検査。
- 報告（未検証）: tests/finalizer/git-finalizer.test.ts:438 | Journal receive failure stops before resolving a worktree or invoking external ports | A | receive throw時の安全停止・秘密詳細非露出・resolver/観測/全外部操作未実行。:222の偽装コード入力とは異なる。
- 報告（未検証）: tests/finalizer/git-finalizer.test.ts:467 | Journal result failure leaves an uncertain Commit that is not repeated on retry | A | 実ファイルJournalへの結果記録throw後、実際にcommit済みのfake状態とSTARTED無結果の永続保持、再送停止・一回書込み・詳細非露出を検査。
- 報告（未検証）: tests/finalizer/git-finalizer.test.ts:500 | invalid bindings and resolver failures are journaled and replayed without external operations | A | 欠落、workflow不正、scope不一致、capability失効、resolver例外2種・偽装例外・明示認証の8ケース。理由、FAILED/postState、replay、観測なしを検査。
- 報告（未検証）: tests/finalizer/git-finalizer.test.ts:542 | Worktree resolver rejects invalid lifecycle and fails closed before Git | A | lifecycle構築時の不正値/例外と、取得なし・拒否・boundary拒否・capability不正・hostileの5解決ケース。安全停止とGit未実行を検査。getter順のassertは詳細依存もある。
- 報告（未検証）: tests/finalizer/git-finalizer.test.ts:585 | an unconfirmed Commit persists UNKNOWN and replays without another write | A | 効果後throwかつ照合不可のCommitでUNKNOWN/result/postState/未通知を記録し、再送時に再書込みしない。:363は照合可能な成功ケース。
- 報告（未検証）: tests/finalizer/git-finalizer.test.ts:621 | snapshot mismatch stops before Commit and remote operations | A | command digestと観測digest不一致をSNAPSHOT_MISMATCHとし、commit・remote read・pushなし。
- 報告（未検証）: tests/finalizer/git-finalizer.test.ts:643 | an invalid terminal Journal result never authorizes a replayed write | A | terminal SUCCEEDEDだがresult nullの記録を注入し、UNKNOWN安全停止・再commitなし。
- 報告（未検証）: tests/finalizer/git-finalizer.test.ts:687 | operations are ordered and an ambiguous Push reconciles without retrying it | A | commit→効果後throwのpush→remote照合→draft PRと各replay、単一書込み・URLを検査。完全なsequence assertには内部順序依存も含む。
- 報告（未検証）: tests/finalizer/git-finalizer.test.ts:731 | an already existing verified Draft PR is returned without creating another PR | A | 既存の一致するopen draftの番号・URLを返し、新規作成しない。
- 報告（未検証）: tests/finalizer/git-finalizer.test.ts:766 | a Draft PR with a mismatched URL safe-stops without delivery success | A | PR番号とURLが異なる既存結果でUNKNOWN安全停止、作成なし。:37はURL関数単体でありFinalizer結果を観測しない。
- 報告（未検証）: tests/finalizer/git-finalizer.test.ts:790 | Push without a journaled Commit cannot reach the fake remote | A | cleanなHEADでも前段JournalなしならPRECONDITION_UNMET、FAILED/result/postState/未通知、remoteアクセスなし。
- 報告（未検証）: tests/finalizer/git-finalizer.test.ts:819 | malformed process observations and authentication failures stop without further calls | A | head/status/index/diff/remote不正と認証失敗の6ケース。UNKNOWNまたは認証停止、後続mutationなしを検査。
- 報告（未検証）: tests/finalizer/git-finalizer.test.ts:848 | deleted and renamed paths use status and index evidence, while hash failures stop | A | auth・malformed・unexpected・unexpected-absent・thrown・deleted・renameの7ケース。hash失敗時の停止/非露出/書込み防止、削除・renameのdigestとclean比較を検査。
- 報告（未検証）: tests/finalizer/git-finalizer.test.ts:912 | workflow content binding supplies the observation without fallback hashing | A | workflow digestを利用してDIRTY観測しfallback hashを使わないことを検査。正確なコマンド列assertは詳細依存。
- 報告（未検証）: tests/finalizer/git-finalizer.test.ts:928 | workflow observation stops repeated Git reads at the first mismatch | A | digest不正と2回目のhead/branch/status変化の4ケースでUNKNOWN。早期停止のcall列も検査。
- 報告（未検証）: tests/finalizer/git-finalizer.test.ts:950 | truncated NUL observations stop before Git mutation | A | deletion/rename/index/diff/workflowの5種類の途中切断でUNKNOWNとFinalizer安全停止・mutationなし。
- 報告（未検証）: tests/finalizer/git-finalizer.test.ts:978 | rename and copy status records must include their source in both observation paths | A | fallback/workflow×不完全rename・copy、完全rename・copy、empty、通常変更の12ケース。status、失敗時mutationなし、workflow digestを検査。
- 報告（未検証）: tests/finalizer/git-finalizer.test.ts:1024 | truncated NUL tree cannot reconcile a commit | A | commit照合時のNUL終端欠落treeをnullとして不成立にする。
- 報告（未検証）: tests/finalizer/git-finalizer.test.ts:1038 | fallback observes staged deletion, reappearance, copy and changing status | A | staged削除・再出現・copy・観測中status変化の4ケース。DIRTY/UNKNOWNとhash対象を検査。
- 報告（未検証）: tests/finalizer/git-finalizer.test.ts:1063 | malformed PR output safely stops the Finalizer without creating a PR | A | 不正head SHAを含むGH list outputをprocess adapterからFinalizerへ通しUNKNOWN、listのみを検査。
- 報告（未検証）: tests/finalizer/git-finalizer.test.ts:1083 | malformed commit tree cannot reconcile an uncertain Commit | U | 不正tree文字列が照合結果nullになることを検査。:1024も同じadapter/結果の不正tree拒否を検査するが、NUL切断と汎用malformedは別入力であり同じ故障を検出する安定代替かは未確認。Bと断定しない。
- 報告（未検証）: tests/finalizer/git-finalizer.test.ts:1096 | process ports keep Git/GH writes behind the fake process boundary | A | fake process境界でobserve/commit/push/remote/list/createの成功、push refspec、draft指定、force/merge不使用を検査。引数assertの一部は詳細依存。
- 報告（未検証）: tests/finalizer/git-finalizer.test.ts:1171 | process Commit proves the staged and committed trees match the validated snapshot | A | 通常ファイルの観測→stage→commitでtree整合成功を検査。厳密な全コマンド列assertは実装詳細への依存もある。
- 報告（未検証）: tests/finalizer/git-finalizer.test.ts:1246 | deletion and rename snapshots match staged and committed v3 trees | A | deletion/rename×不一致なし・staged・committedの6ケース。固定digest、成功時clean一致、異常時停止・stage/commit回数を検査。
- 報告（未検証）: tests/finalizer/git-finalizer.test.ts:1294 | process Commit stops before staging when the validated parent has drifted | A | 親HEAD driftでREPOSITORY_STATE_CHANGED、stageとcommitなし。
- 報告（未検証）: tests/finalizer/git-finalizer.test.ts:1330 | process Commit stops after staging when the worktree content has drifted | A | stage後worktree blob変化でREPOSITORY_STATE_CHANGED、stage済みだがcommitなし。
- 報告（未検証）: tests/finalizer/git-finalizer.test.ts:1383 | process Commit stops before Commit when only the staged index drifts | A | worktree blob一定のままstage index blobのみ変化し、commit前停止。
- 報告（未検証）: tests/finalizer/git-finalizer.test.ts:1437 | process Commit stops before staging when only the worktree mode drifts | A | blob同一でworktree modeのみ変化し、stage前停止。
- 報告（未検証）: tests/finalizer/git-finalizer.test.ts:1489 | process Commit stops before Commit when only the staged index mode drifts | A | blob同一でstaged index modeのみ変化し、commit前停止。
- 報告（未検証）: tests/finalizer/git-finalizer.test.ts:1544 | ambiguous Commit reconciliation rejects a committed tree with a different digest | A | commit失敗後の照合で別digestのtreeを示しREMOTE_STATE_UNKNOWN、成功と誤認しない。
- 報告（未検証）: tests/finalizer/git-finalizer.test.ts:1607 | PR creation reconciliation stops on duplicate or non-draft results without recreating | A | 作成後にduplicate/non-draftとなる2ケースでそれぞれUNKNOWN/REPOSITORY_STATE_CHANGED、再実行時のcreate一回を検査。

## Follow-up

- Uの:1083についてはtree parserの異なるmalformed入力が同一故障クラスを網羅するか、関連するadapter実装と他テストを精査してから統合を判断する。
- Aの独自性は検索・静的読取の範囲に限る。削除判断前に候補ごとに入力境界、期待結果、検出故障およびCI上の代替を照合する。

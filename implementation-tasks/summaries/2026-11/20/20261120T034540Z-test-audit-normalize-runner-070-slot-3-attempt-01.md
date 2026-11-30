# test-audit-normalize-runner-070 実行Summary

- Task: test-audit-normalize-runner-070
- Worker: slot-3
- Attempt: 2e2ec743-359f-4390-82a6-ee688091509e
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-20T03:45:40.323Z

## 実行結果

Runner batch 070の受理済み分類を読み取り専用で照合した。17宣言、静的に登録され得る27ケースで、宣言はA=14/U=3、ケースはA=24/U=3、その他は0。元報告の分類に変更を要することは確認できなかったが、登録数は実行実績ではなく、例外の理由やテスト間の完全な代替可能性には未確認事項が残る。

## 変更Path

- なし

## 検証

- 静的読取のみ: 対象17宣言、11要素の生成登録、関連fixture・代替テスト・CI構成・要件を照合。テスト、コマンド実行、外部接続は行っていない。

## Findings

- 報告（未検証）: 対象と基準: specのimplementation-tasks/summaries/2026-11/19/20261119T204035Z-test-audit-runner-batch-070-slot-1-attempt-01.md:12,26-54を原分類とした。以下のパスはrunner相対。A/Uは元報告の分類であり、価値の判定は実行の有無とは別。
- 報告（未検証）: 宣言数: tests/unit/request-intake-scope-assessment.test.tsに14、tests/unit/runner-ai-agent-ui.test.tsに1、tests/unit/runner-app-removal.test.tsに2、合計17。内訳A=14、U=3、B/C/D/E/F=0。scope-assessmentの:125-128の1宣言は11要素から11ケースを登録するため、潜在登録は27、A=24、U=3、B/C/D/E/F=0。:92-98の2入力、:148-159の2バージョン、削除テストの内部ループは追加登録ではない。
- 報告（未検証）: tests/unit/request-intake-scope-assessment.test.ts:62 A: Aのみを対象とする正常draftでdecision全体を保持しcontextを返さない。tests/unit/request-intake-conversation.test.ts:238-268は両provider経由の送達・再実行も扱うが、直接parser入力・出力と完全同一の代替とは断定できない。
- 報告（未検証）: tests/unit/request-intake-scope-assessment.test.ts:69 A: 両repositoryの変更対象、各pathとcriterionを含むdecisionを保持。:84 A: BをNO_CHANGEとしAのみのimpactを保持。:92 A: 欠落Mapとtruncated Mapそれぞれでclarifying出力を保持しassessmentを出さない。:101 A: directory nodeから新規子pathを受け入れ、decisionを保持。
- 報告（未検証）: tests/unit/request-intake-scope-assessment.test.ts:112-123,125-128 A各11件: reference-only Bをtargetに追加、候補assessment欠落、UNCERTAIN、架空node、古いMap、nodeと無関係なpath、scope不一致、counterfactual欠落、未達criterion欠落、存在しないcriterion、reference-onlyの変更主張をそれぞれ投入しthrowを確認。assert.throwsは例外の原因・種類を指定しないため、個別の意図した検証分岐が原因だったことまでは証明しない。
- 報告（未検証）: tests/unit/request-intake-scope-assessment.test.ts:131 A: target Map欠落時のdraftを拒否。:136 A: Claude構造化成功応答のdecision保持、異なるoperation identity、および文字列result中の古いMapの拒否を同一ケースで確認。:148 A: 旧context 1/2のdraftをassessmentを追加せず読めることを一ケース内で確認。
- 報告（未検証）: tests/unit/request-intake-scope-assessment.test.ts:162 U: 旧context、最小性、不確実性、走査・架空参照禁止に関する6つの文字列表現を照合。:171 U: 承認範囲、調査、Explore、CONTINUEの4表現を照合。:214 U: 同一応答でのimpact、上限、scope維持、別AI呼出禁止の4表現を照合。いずれも指示文の存在を示すがproviderの行動を証明しない。正確な文言が維持すべき契約かは未確定。
- 報告（未検証）: tests/unit/request-intake-scope-assessment.test.ts:178 A: truncated Mapに基づくdraftで未知のstorageをriskとして保持し、scopeを明示比較。架空data fileの不採用は合成出力の保持に関する検査であり、AIが自律的にそう判断する証明ではない。:203 A: 公開legacy resultをprotocol parserが受理する一方、新producer parserはimpact欠落のdraftとfull resultを拒否。
- 報告（未検証）: tests/unit/runner-ai-agent-ui.test.ts:44 A: Darwin条件下でAppKitをコンパイルし、sheet、保存中の操作抑止、状態表示、閉鎖、status→Claude設定コマンド順を確認。tests/fixtures/runner-ai-agent-settings.ts:1-9は応答・呼出記録を合成しており実際のprovider CLIや認証は検証しない。
- 報告（未検証）: tests/unit/runner-app-removal.test.ts:177 A: Darwin条件下で取消、署名拒否、ローカル削除失敗、部分移動失敗とretry、再実行、保存対象、symlink・plist・bundle・inode・署名再確認を検査。移動と大部分の署名判定は合成だが、:140-142で実Securityによる未署名拒否も検査。tests/unit/runner-onboarding-uninstall.test.ts:28-79,94は実actionの取消・失敗・retryに重複するが候補が空であり、ファイル境界や部分Trash失敗の代替とはいえない。
- 報告（未検証）: tests/unit/runner-app-removal.test.ts:208 A: Darwinかつ環境変数指定時、署名済み入力の一時コピーで実署名検証、改変拒否、実Trash、別コピー保持と再実行を確認。:177の合成moveは実Trashや有効な配布署名の代替にはならない。実際にfixtureが供給されるかは不明で、未使用と断定できない。
- 報告（未検証）: 直接importと代替: scope-assessmentはnode:test/assert、固定protocolのrunner-api、src/runtime/request-intake-conversation.tsを使用（tests/unit/request-intake-scope-assessment.test.ts:1-4、package.json:25-27）。tests/unit/request-impact-analysis.test.ts:15-33,36-41の別専用parserはREQUEST_IMPACT_ANALYSIS入力でありdraft producerの代替ではない。native UIはtests/fixtures/runner-ai-agent-settings.tsを実行し、削除ケースはnative/runner-onboarding.swiftとnative/runner-ai-agent.swiftをSwift harnessへ取り込む（各テスト:44-52、tests/unit/runner-app-removal.test.ts:164-174）。
- 報告（未検証）: CI選択: tsconfig.test.json:3-8がtests/**/*.tsを含み、package.json:21-23のコンパイル後unit globが3対象ファイルを選択する。.github/workflows/ci.yml:17-19,72-76はself-hosted macOS ARM64でunitを実行する構成だが、その実行結果や継承環境は未確認。同workflow:78-95のskipゼロ検査はintegrationのみに適用され、unitのsigned fixture skipを禁止しない。
- 報告（未検証）: 要件との照合: specのrequirements/03-request-contract.md:86-90は許可・現行Map・完全Snapshotの検証、requirements/05-local-runner.md:66-70は導入と削除、利用者資産保護および失敗時retryを規定する。現在の完全なGit identity・元監査時と現snapshotの同一性、実行された件数、全テスト間の等価性は検証していない。

## Follow-up

- Uの3件について、維持対象が逐語的なinstructionなのか行動要件なのかを決め、同一の入力・結果・故障を検出する代替があるか別途評価する。
- 署名・実TrashのCI実行が必要なら、承認された範囲でself-hosted runnerのfixture供給と実際のunit結果を確認する。

# test-audit-control-plane-batch-085 実行Summary

- Task: test-audit-control-plane-batch-085
- Worker: slot-3
- Attempt: 49279f48-9737-431d-a458-ddfd502c5d62
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T20:23:38.214Z

## 実行結果

静的監査: test宣言16件、実行時登録16件。暫定主分類 A 11件、U 5件、B/C/D/E/F 0件。ループはすべて個々のtest本体内にあり、追加のtest登録はない。Aは要件上重要な境界の直接検出を根拠とする暫定判断であり、全Repositoryに同一故障を検出する代替がないことまで証明できていないため、厳密な一意性確認は未完了。テスト実行・変更・外部接続は行っていない。

## 変更Path

- なし

## 検証

- 静的閲覧: 対象テスト、package.json、CI workflow、test runner、tsconfig、要件と正式Ticket: 16宣言・16登録を確認。テスト実行なし。
- 同じEvaluator境界の関連テスト検索: 部分的な関連テストは確認したが、全ケースの完全な重複・一意性の証明には不十分。

## Findings

- 報告（未検証）: 根拠: spec側 implementation-tasks/04-workflow/tickets/AWOP-04-07-D0-evaluator-input-result-contract.md:31-46 はversion固定、AC別評価、INCONCLUSIVE・不要変更をPASSにしないこと、古いExecution/Contract拒否を要求。requirements/04-workflow.md:150-160 は評価と変更後の再実行を要求する。
- 報告（未検証）: 以下の行番号はすべて tests/unit/awop-04-07-d0-evaluator-input-result-contract.test.ts。各項目は1登録。
- 報告（未検証）: 322 A: binds the versioned Contract, ACs, Implementation Result, and Validation Result。正常入力のversion、Contract ID、AC、実装・検証の結合とcontent IDを検査し、旧名の不在とfreezeも併せて検査する。必須のversion・入力結合の検出が主価値。
- 報告（未検証）: 336 U: Worker and Evaluator input agree on unconfirmed categories。SCOPE、VALIDATION、BEHAVIOR、ENVIRONMENT、OTHERの5値を生・正規化済み入力で往復、UNKNOWNを双方で拒否。1登録中の反復であり6登録ではない。互換境界の重要性と同一故障を捉える代替の有無は未確定。
- 報告（未検証）: 351 U: Worker and Evaluator agree on changed-file operations and classifications。ADDED/MODIFIED/DELETED × IMPLEMENTATION/TESTの6組を生・正規化済みで確認し、RENAMEDおよびOTHERを各2経路で拒否。1登録。全ケースの独自性は未確認。
- 報告（未検証）: 373 A: normalized Evaluator input rejects unsafe changed-file paths。空文字、先頭空白付き絶対path、絶対path、Windows絶対path、親/カレントディレクトリ要素、改行の7値を正規化済み入力で拒否。1登録。安全な変更対象という入力境界を直接検出。
- 報告（未検証）: 383 A: rejects an old Execution or Contract Version from the Evaluator input。Execution ID、Contract Version ID、正規化済み実装結果中のContract Versionをそれぞれ古い値にし、TRACE_MISMATCHを検査。要求されたstale拒否。
- 報告（未検証）: 418 A: derives a PASS result only from complete AC and evaluation records。正常時PASS、AC 2件、評価4件、Execution結合、旧別名の不在、freezeを検査。AC追跡と評価結果の契約が主価値。
- 報告（未検証）: 433 A: keeps INCONCLUSIVE and unnecessary-change failures out of PASS。全評価INCONCLUSIVEはINCONCLUSIVE、不要変更評価FAILはFAILとなることを検査。明示ACに対応。
- 報告（未検証）: 453 A: rejects a normalized Implementation Result with an out-of-scope change。digestを再計算した範囲外pathを正規化済み入力に差し込み、TRACE_MISMATCHを検査。scope拒否を直接検出。
- 報告（未検証）: 473 A: rejects incomplete results, conflicting gate status, privacy leaks, and bad input versions。AC不足、PASSとINCONCLUSIVEの矛盾、raw logを含むsummary、不正version、旧別名4種などのそれぞれの拒否codeを検査。完全性、ゲート、privacyをまとめた1登録。
- 報告（未検証）: 516 U: preserves the first invalid field and maps an invalid embedded input。version/入力種別、Execution/Contract、完全性/privacy、privacy/gateが同時に不正な場合の優先field、embedded inputのcode変換、例外の型・message・own propertyを検査。優先順位や例外形状が安定契約かは未確定で、混在するassertionを一律Cにはできない。
- 報告（未検証）: 556 A: rejects a PASS whose embedded implementation result differs from the issued input。発行済みinputとdigest再計算済みの別ファイルを含む結果を照合し、RESULT_MISMATCHを検査。結果差し替え防止の境界。
- 報告（未検証）: 591 A: does not issue an Evaluator Input when Validation content differs from its accepted receipt。Validation summaryを差し替えたinputをVALIDATION_NOT_ACCEPTEDで拒否し、runner未呼出しを確認。specifically tests/unit/awop-04-08-evaluator-validation-contract-binding.test.ts:148 はContract本文の差し替えであり、同じ入力故障ではないためB根拠にはしない。
- 報告（未検証）: 621 A: does not issue an Evaluator Input from a caller-built Validation receipt。callerが組み立てた見かけ上ACCEPTEDなreceiptをVALIDATION_NOT_ACCEPTEDで拒否。信頼境界の検出。
- 報告（未検証）: 636 A: rejects a caller-built Evaluator Input receipt before running the evaluator。偽造receiptをINPUT_NOT_ACCEPTEDで拒否しrunner未呼出しを確認。信頼境界の検出。
- 報告（未検証）: 649 U: accepts 256 distinct Evaluator evidence records and rejects 257。256件のevidence成功と257件のthrowを検査。境界値は明確だが、この上限の仕様上の重要性と代替は未確認。配列生成はtest登録ではない。
- 報告（未検証）: 660 U: accepts 256 in-scope changed files in Evaluator input and rejects 257。scope内256ファイルの成功と257件のthrowを検査。上限の仕様上の重要性と代替は未確認。配列生成はtest登録ではない。
- 報告（未検証）: CIの静的経路: .github/workflows/ci.yml:18-39 のcheckがnpm run checkを実行し、package.json:51-53がコンパイル済みregular testを実行。tsconfig.control-plane-tests.json:69が対象をincludeし、scripts/quality/run-compiled-tests.ts:44-60,71-85,98-125が.test.jsを発見・実行する。scripts/quality/database-gate-test-paths.ts:11-13,126-151の除外はintegration pathだけなので対象unitは除外されない。実際のCI成功や到達は未確認。実行状態とテスト価値は独立して重なりうるため、実行予定であることをAの証拠にはせず、Dとも判定しない。
- 報告（未検証）: 基準commit 926772ffe2e8b13644de942190671860012db6c7は依頼記載の前提。現在のHEADは検証できておらず、後続変更の有無は未確認。過去の監査分類は参照していない。

## Follow-up

- A候補とU候補について、同一入力境界・観測結果・故障を検出する代替テストの網羅照合と、256件上限およびエラー優先順位の正式な契約根拠を確認する。
- 可能なら対象checkoutのHEADが指定baselineと一致するか、読み取り専用のgit確認を行う。

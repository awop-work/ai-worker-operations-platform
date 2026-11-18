# native-error-workflow-finalizer-review-20261102 実行Summary

- Task: native-error-workflow-finalizer-review-20261102
- Worker: slot-3
- Attempt: 2b52798d-d2ae-4340-b52f-7f8f403fe05e
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T20:25:48.577Z

## 実行結果

4対象ファイルのハッシュ一致と主要な生成・捕捉・利用箇所を確認した。Commit Commandのautomatic-disabled codeは本番の分岐に必要。ほかの3 familyは直接Errorへの置換候補だが、汎用エラー処理と診断経路の全追跡を完了していないため、安全な置換とは確定できない。

## 変更Path

- なし

## 検証

- shasum -a 256 on the four assigned files: すべて契約で指定されたSHA-256と一致。
- rg searches in src and tests: family名、code、export利用箇所、および汎用エラーmetadata参照を調査。テスト実行は禁止されているため未実行。

## Findings

- 報告（未検証）: 共通の事実: src/shared/error-family.ts:2 は生成したErrorのnameを設定し、WeakSetで発行identityを保持する。4 familyはいずれもnative Errorを生成しており、causeは設定しない。guardの未使用だけでは、汎用codeや診断の利用がない根拠にならない。
- 報告（未検証）: Commit Command: src/control-server/workflow/finalizer/finalizer-commit-command-contract.ts:80,190,466 はcodeとfieldを持つErrorを発行し、messageにもfieldを含める。src/control-server/workflow/finalizer/finalizer-settings-execution.ts:337,450 から生成され、src/control-server/workflow/finalizer/finalizer-production-composition.ts:995 は汎用Reflect.getでAUTOMATIC_DISABLED codeを読み、transaction失敗をDISABLEDに変換する。このcodeを除いた直接Errorへの置換は本番挙動を変える。snapshot guard自身の別Errorも維持する必要がある。同familyのidentityとcodeを検査するtests/unit/awop-04-09-d0-finalizer-commit-command.test.ts:105、無効設定を確認するtests/integration/awop-09-19-c11-finalizer-settings-execution.test.ts:808は、metadataのassertionと業務上の無効化の検証を分けて評価する必要がある。
- 報告（未検証）: Settings Read: src/control-server/workflow/finalizer/finalizer-project-settings-read.ts:97,117,176 は不正な入力、project不一致、source失敗を固定messageとcodeのErrorへ正規化し、元の例外をcauseに残さない。src/control-server/workflow/finalizer/finalizer-settings-execution.ts:456 は種類を問わず捕捉して別のsettings failureに変換する。src/auth/server-bootstrap.ts:1456,1592 に本番組み込みがある。tests/unit/awop-09-19-c5-automation-settings-api.test.ts:426 はcodeを、tests/unit/runner-availability-module-boundary.test.ts:71,106 はname・identity・codeを直接検査する。これらはmetadata互換性の検査であり、本番code分岐の証拠ではない。固定messageの直接Errorは候補だが、直接port利用から上位診断まで未完了のため確定できない。sourceが不正な場合の別のTypeErrorも維持対象。
- 報告（未検証）: Remote Cancel Result Reconcile: src/control-server/workflow/finalizer/remote-cancel-result-reconcile.ts:62,212 は入力不正をcode・field付きErrorに変換し、fieldをmessageにも含める。公開関数は同ファイル:675,737で、検索上の直接呼出しはtests/integration/awop-07-12-c2-remote-stale-fault-tests.test.ts:133,195などのテストにあり、src内の実呼出しは見つからなかった。src/control-server/workflow/finalizer/remote-cancel-close-delete-contract.ts:13 のNOTIFICATION_LOSTは返却decisionのcodeであり、このError familyのINPUT_INVALID codeとは別物。固定messageまたは現行messageを保つ直接Errorが候補だが、公開関数の間接呼出しや汎用診断を完全には排除できていない。
- 報告（未検証）: Remote Close/Delete Orchestration: src/control-server/workflow/finalizer/remote-close-delete-orchestration.ts:49,435 は入力、snapshot、状態競合、dispatch失敗をcode・field付きErrorにし、issue失敗や不正receiptを:565で捕捉してdispatch失敗へ正規化する。関数名とaliasの検索ではsrc内の実呼出しは見つからず、tests/integration/awop-07-12-c0-remote-close-delete-orchestration.test.ts:156,175とtests/integration/awop-07-12-local-git-fixture.test.ts:286はidentityとcodeを直接検査する。直接Errorは候補だが、これらのassertionを変更せずには互換でない。close先行、失敗時停止、snapshot検証の条件は維持する必要がある。
- 報告（未検証）: 未追跡: Commit Commandのvalidate/digestはrunner transport、safety audit、result reconcile、push/PR sequencingにも渡る。各呼出しから上位のgeneric code/name/message/cause診断までの全経路、およびsettings portの全間接呼出しは未完了。src全体にgeneric code/cause参照が存在するため、他のcode・field・name・identityが不要とは断定しない。要件正本の関連箇所との照合も未完了。

## Follow-up

- 残るCommit CommandとSettings Readの間接呼出しを上位のcatch・ログ・API応答まで追跡し、関連要件と照合してから置換範囲を確定する。
- 置換を実施する場合は、既存のmetadata assertionと、拒否・transaction・順序・失効を検証する業務テストを区別して確認する。

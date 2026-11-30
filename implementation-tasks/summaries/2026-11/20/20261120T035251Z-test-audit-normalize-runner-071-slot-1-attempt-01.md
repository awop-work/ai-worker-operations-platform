# test-audit-normalize-runner-071 実行Summary

- Task: test-audit-normalize-runner-071
- Worker: slot-1
- Attempt: cb10ba93-7175-47ff-8c17-e3ea6ab0cc92
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-20T03:52:51.597Z

## 実行結果

独立静的照合: 元の対象は runner/tests/unit/runner-app-uninstall.test.ts の13宣言、静的に32登録可能。元分類は宣言数 A 12・U 1、潜在登録数 A 31・U 1、その他0。各分類は確認した範囲では維持するが、実行結果や他の全テストとの完全な非重複は未証明。元Summaryの「32実行時登録」は静的潜在数として扱う。

## 変更Path

- なし

## 検証

- 静的読取・検索のみ: 対象32潜在登録、関連実装・直接import・比較対象・要件・CI選択を照合。テストは契約により未実行。

## Findings

- 報告（未検証）: 元記録: spec/implementation-tasks/summaries/2026-11/19/20261119T204558Z-test-audit-runner-batch-071-slot-3-attempt-01.md:12,26-59。以下の行番号は特記なき限り runner/tests/unit/runner-app-uninstall.test.ts。A/Uは元記録の分類であり、分類基準自体の再定義ではない。
- 報告（未検証）: 80 [A]: 成功JSON、所有ファイル・plist削除、利用者データ保持、credential identity、bootout、再実行時の非再削除を直接検査。fixtureのfetchとcredentialは実サービスではない。
- 報告（未検証）: 102 stop [A]: bootout失敗で1・成功出力なし・registrationとpayload保持・credential未削除、その後再試行。
- 報告（未検証）: 102 plist [A]: hostのplist削除例外で同様の保持と再試行。実際のファイルシステム削除例外ではなくport例外。
- 報告（未検証）: 102 credential [A]: credential削除失敗後のreceipt・payload保持、plist消失、再試行。
- 報告（未検証）: 122 [A]: credential削除NOT_FOUNDと登録欠落時BINDING_UNAVAILABLEを区別し、後者は削除呼び出しなし・payload削除を検査。
- 報告（未検証）: 140 corrupt [A]: registrationの不正JSON。失敗出力、launchctl追加なし、credential deleteなし、外部keep保持を検査。
- 報告（未検証）: 140 http-binding [A]: 非HTTPS registration。140の共通副作用境界を検査。
- 報告（未検証）: 140 unknown-binding [A]: 非対応versionのregistration。140の共通副作用境界を検査。
- 報告（未検証）: 140 pending-corrupt [A]: pending JSON破損。140の共通副作用境界を検査。
- 報告（未検証）: 140 receipt-corrupt [A]: receipt JSON破損。140の共通副作用境界を検査。
- 報告（未検証）: 140 receipt-binding [A]: 異なるrunnerのreceipt。140の共通副作用境界を検査。
- 報告（未検証）: 140 pending-link [A]: pendingを外部ファイルへのsymlinkに置換。140の共通副作用境界を検査。
- 報告（未検証）: 140 registration-link [A]: registrationを外部へのsymlinkに置換。140の共通副作用境界を検査。
- 報告（未検証）: 140 state-link [A]: state directoryを外部へのsymlinkに置換。140の共通副作用境界を検査。
- 報告（未検証）: 140 versions-link [A]: versions directoryを外部へのsymlinkに置換。140の共通副作用境界を検査。
- 報告（未検証）: 140 version-link [A]: 個別versionを外部へのsymlinkに置換。140の共通副作用境界を検査。
- 報告（未検証）: 140 root-link [A]: install rootを外部へのsymlinkに置換。140の共通副作用境界を検査。
- 報告（未検証）: 140 current-link [A]: currentを外部へのsymlinkに置換。140の共通副作用境界を検査。13ケースともcredentialのdeleteは観測するが、getや外部通信の未実行を直接assertしていないため、一般的な全Keychain操作・全外部副作用の未実行までは証明しない。
- 報告（未検証）: 180 [A]: childがコピーしたコンパイル済みpayloadからshellをloadし、削除後もstatus uninstalledで終了、loadedRoot消失を検査。childはmock host・credential・fetchを使用。
- 報告（未検証）: 203 [A]: unregister中にbinding変更を注入し、失敗・新bindingとpayload保持・credential deleteなしを確認。
- 報告（未検証）: 225 [A]: 停止済みでversions/stateがなくcurrentがdanglingの入力から完了・再実行、credential deleteなしを確認。
- 報告（未検証）: 240 [U]: 任意path付きchildが非0、対象keep保持、成功表示なし、stderrにpathなし。ただしspawn失敗はstatus nullでもnotEqual(null, 0)を満たし、moduleロード失敗等でも通り得る。mainの引数分岐は runner/src/runtime/main.ts:1548-1554,1570-1577 だが、このテストの成功だけではその到達を証明しない。
- 報告（未検証）: 254 [A]: lifecycleにserverPort falseを注入しreject、credential未削除、versionとregistration保持を検査。shellのHTTP mockとは入力・結果境界が異なる。
- 報告（未検証）: 272 status=200 [A]: 非204で1、pendingに元binding、registration除去、payload保持、credential未削除、再試行成功。
- 報告（未検証）: 272 status=202 [A]: 非同期受理を未確認として200と同じ不変条件・再試行を検査。
- 報告（未検証）: 272 status=301 [A]: mock Responseのredirect statusを未確認として同条件を検査。実fetchによるredirect挙動は検証していない。
- 報告（未検証）: 272 status=401 [A]: 認証失敗statusで同条件・再試行を検査。
- 報告（未検証）: 272 status=403 [A]: 認可失敗statusで同条件・再試行を検査。
- 報告（未検証）: 272 status=500 [A]: server障害statusで同条件・再試行を検査。6値の観測結果は同一だが、各種HTTP分類について別実装の可能性があり、他ケースで完全代替可能とは断定できない。
- 報告（未検証）: 287 [A]: lost response後に同bindingで再送、次にcredential削除失敗、receiptによる復旧時に3回目の送信なし。request body、bootout後、redirect errorも確認。
- 報告（未検証）: 313 [A]: chmodによるpayload削除失敗後のcredential削除・receipt保持と、再試行時のcredential再読込・再送なしを検査。権限により失敗注入が成立しない可能性。
- 報告（未検証）: 341 [A]: credential get NOT_FOUNDで送信・deleteなし、payloadとpending binding保持を検査。122のdelete NOT_FOUNDとは故障段階が異なる。
- 報告（未検証）: 登録数: 10の単独test宣言と3ループ内test宣言。102は3、140は13、272は6に静的展開され、合計10+3+13+6=32。skip、conditional test登録、nested testは対象ファイルに見当たらない。fixture内のkeptループや122の2 fixtureは別test登録ではない。実行数は未観測。
- 報告（未検証）: 代替比較: runner/tests/unit/awop-05-08-runner-installation-lifecycle.test.ts:416-503 はcomposition成功とidentityを検査するが、80のshell出力・ユーザーデータ保持・実plist・再実行とは同一でない。同:505-545 はcredential portのNOT_FOUND・アクセス拒否・例外の単体検査であり、102/122のshell・実ファイル・retryとは境界が異なる。
- 報告（未検証）: 直接import: 対象はnode:test、nodeのassert/fs/child process等、および runner/src/runtime/runner-app-uninstall.ts、runner/src/installation/launch-agent.ts、型としてinstallation-lifecycleをimportし、254でlifecycleを動的importする。180のchildはコピーしたcompiled shellをimportする。runner/tests配下の対象testファイルへの直接import検索は一致なし。間接的な全依存や外部パッケージ内部の完全調査ではない。
- 報告（未検証）: native系の runner/tests/unit/runner-onboarding-uninstall.test.ts:94-106 と runner/tests/unit/runner-app-removal.test.ts:177-187 はApp経由の別境界で、shell commandはfixture scriptに置換される。後者の署名fixture事例は同:207-209で条件付きskip。これらは対象のshell内部故障・状態検査と同等ではない。
- 報告（未検証）: CI選択: runner/tsconfig.test.json:4-8 はtests/**/*.tsを含み、runner/package.json:15,21-22 のunit globは対象のcompiled出力を含む。runner/.github/workflows/ci.yml:16-19,72-76 はself-hosted macOS ARM64でcompile後unitを実行する設定。設定による選択であり、ジョブ到達・実行成功・実行環境の権限は未確認。
- 報告（未検証）: 要件根拠: spec/requirements/05-local-runner.md:66-70 と spec/requirements/12-acceptance-scenarios.md:317-319 はuser scope、停止、解除確認、失敗後保持・再試行、ユーザーデータ保護を要求。失敗時はregistration.json自体の保持ではなく pendingへのbinding保存を対象テストが検査している点は区別が必要。
- 報告（未検証）: 制約: テスト未実行、外部接続なし、リポジトリ変更なし。元記録の基準commitと現在のHEADや差分の独立検証は行っておらず、現在の静的ファイルに対する照合である。

## Follow-up

- 240のchild.error・signal・明確な拒否出力または終了codeを検査できるか確認する。
- 313のchmod失敗注入がCI実行ユーザー権限で成立するか確認する。

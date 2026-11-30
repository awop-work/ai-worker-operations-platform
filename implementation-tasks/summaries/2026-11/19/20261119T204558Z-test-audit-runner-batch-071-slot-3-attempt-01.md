# test-audit-runner-batch-071 実行Summary

- Task: test-audit-runner-batch-071
- Worker: slot-3
- Attempt: 41e72f7f-4819-4aee-9cb9-0ceab55fdc68
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T20:45:58.531Z

## 実行結果

独立した静的監査: 13個のtest宣言から32ケースを登録。主分類はA 31、U 1、B/C/D/E/F 0。ファイル変更・テスト実行なし。

## 変更Path

- なし

## 検証

- 静的参照: package.json、tsconfig.test.json、.github/workflows/ci.yml、対象テストおよび関連要件: 確認済み。テスト実行・変更・外部接続は行っていない。

## Findings

- 報告（未検証）: 根拠: spec/requirements/05-local-runner.md:70 は停止・対象確認・自己登録解除確認・利用者データ保護・失敗後の再試行を要求し、spec/requirements/12-acceptance-scenarios.md:319 はユーザースコープと失敗時の安全停止を要求する。以下は宣言とアサーションに基づく判定であり、実行成功や全Repositoryにおける一意性の証明ではない。
- 報告（未検証）: CI: runner/.github/workflows/ci.yml:16-18,72-76 はself-hosted macOS ARM64でtest:compile後にtest:unit:compiledを実行し、runner/package.json:21-22とrunner/tsconfig.test.json:4-8により対象ファイルは収集対象。前段失敗やrunner利用状況で到達しない可能性はあるが、常に実行不能である証拠はない。実行状況と価値分類は重なり得る。runner/tests/unit/runner-app-uninstall.test.ts:313 のchmod失敗注入は実行ユーザーの権限に依存し、特権ユーザーでは期待どおり失敗しない可能性がある。
- 報告（未検証）: runner/tests/unit/runner-app-uninstall.test.ts:80 [A] 成功時の結果JSON、実ファイル・plistの削除、利用者データの保持、削除対象credential identity、bootout、再実行時のbinding不明とcredential非再削除を併せて検査。fetch・credential・launchctlはfixtureであり実サービスの保証ではない。
- 報告（未検証）: runner/tests/unit/runner-app-uninstall.test.ts:102 [A, stop] bootout失敗時に失敗表示、registrationとpayload保持、credential未削除を確認し、復旧後に再試行成功。
- 報告（未検証）: runner/tests/unit/runner-app-uninstall.test.ts:102 [A, plist] plist削除例外時に失敗表示、registrationとpayload保持、credential未削除を確認し、復旧後に再試行成功。
- 報告（未検証）: runner/tests/unit/runner-app-uninstall.test.ts:102 [A, credential] credential削除失敗時に失敗表示、revocation receiptとpayload保持、plist削除を確認し、復旧後に再試行成功。
- 報告（未検証）: runner/tests/unit/runner-app-uninstall.test.ts:122 [A] credential削除時のNOT_FOUNDと、未登録時のBINDING_UNAVAILABLE・credential未削除・payload削除を同じケース内で区別。
- 報告（未検証）: runner/tests/unit/runner-app-uninstall.test.ts:140 [A, corrupt] 不正registration JSONをlaunchctl・credential削除前に拒否し外部ファイルを保護。
- 報告（未検証）: runner/tests/unit/runner-app-uninstall.test.ts:140 [A, http-binding] 非HTTPS registration originを同じ副作用境界で拒否。
- 報告（未検証）: runner/tests/unit/runner-app-uninstall.test.ts:140 [A, unknown-binding] 未対応registration versionを同じ副作用境界で拒否。
- 報告（未検証）: runner/tests/unit/runner-app-uninstall.test.ts:140 [A, pending-corrupt] 不正pending JSONを同じ副作用境界で拒否。
- 報告（未検証）: runner/tests/unit/runner-app-uninstall.test.ts:140 [A, receipt-corrupt] 不正revocation receipt JSONを同じ副作用境界で拒否。
- 報告（未検証）: runner/tests/unit/runner-app-uninstall.test.ts:140 [A, receipt-binding] registrationと異なるrunnerのrevocation receiptを同じ副作用境界で拒否。
- 報告（未検証）: runner/tests/unit/runner-app-uninstall.test.ts:140 [A, pending-link] 外部ファイルを指すpending symlinkを同じ副作用境界で拒否し外部ファイルを保護。
- 報告（未検証）: runner/tests/unit/runner-app-uninstall.test.ts:140 [A, registration-link] 外部を指すregistration symlinkを同じ副作用境界で拒否。
- 報告（未検証）: runner/tests/unit/runner-app-uninstall.test.ts:140 [A, state-link] 外部を指すstate directory symlinkを同じ副作用境界で拒否。
- 報告（未検証）: runner/tests/unit/runner-app-uninstall.test.ts:140 [A, versions-link] 外部を指すversions directory symlinkを同じ副作用境界で拒否。
- 報告（未検証）: runner/tests/unit/runner-app-uninstall.test.ts:140 [A, version-link] 外部を指すversion directory symlinkを同じ副作用境界で拒否。
- 報告（未検証）: runner/tests/unit/runner-app-uninstall.test.ts:140 [A, root-link] 外部を指すinstall root symlinkを同じ副作用境界で拒否。
- 報告（未検証）: runner/tests/unit/runner-app-uninstall.test.ts:140 [A, current-link] 外部を指すcurrent symlinkを同じ副作用境界で拒否。これら13件はそれぞれ異なる不正入力位置で、共通して失敗code、stdout空、定型stderr、launchctl・credential削除なし、外部keep保持を検査する。
- 報告（未検証）: runner/tests/unit/runner-app-uninstall.test.ts:180 [A] 実child processでロード元payloadを削除した後も処理完了し、成功JSONを出す実ファイル境界。
- 報告（未検証）: runner/tests/unit/runner-app-uninstall.test.ts:203 [A] 停止中にregistrationが別bindingへ変わったとき、処理失敗・新bindingとpayload保持・credential未削除を検査するstale rejection。
- 報告（未検証）: runner/tests/unit/runner-app-uninstall.test.ts:225 [A] 停止済みでversions/stateが消えcurrentがdanglingな部分uninstallからの完了と再実行、credential非削除を検査。
- 報告（未検証）: runner/tests/unit/runner-app-uninstall.test.ts:240 [U] CLIへの任意path引数で非ゼロ終了、対象保持、成功表示なし、stderrへの対象path非露出を検査する意図。ただしchild起動失敗やmain module欠落でも非ゼロ・対象保持・成功表示なしとなり得て、拒否理由を確認しないため正常な拒否経路の検出力は不確実。全ての意味ある失敗を検出不能とまでは断定せずU。
- 報告（未検証）: runner/tests/unit/runner-app-uninstall.test.ts:254 [A] lifecycleのserverPortがfalseを返す未確認解除でcredential削除せず、versionとregistrationを保持する境界。shellを通るHTTP status試験とは入力層が異なる。
- 報告（未検証）: runner/tests/unit/runner-app-uninstall.test.ts:272 [A, 200] 204以外の200を未確認として失敗、pending bindingとpayload保持・credential未削除、再試行成功を検査。
- 報告（未検証）: runner/tests/unit/runner-app-uninstall.test.ts:272 [A, 202] 非同期受理を確認済みと誤認せず同じ保持・再試行を検査。
- 報告（未検証）: runner/tests/unit/runner-app-uninstall.test.ts:272 [A, 301] redirect statusを確認済みと誤認せず同じ保持・再試行を検査。fetchはmockなので実ネットワークリダイレクト動作の証明ではない。
- 報告（未検証）: runner/tests/unit/runner-app-uninstall.test.ts:272 [A, 401] 認証エラーで同じ保持・再試行を検査。
- 報告（未検証）: runner/tests/unit/runner-app-uninstall.test.ts:272 [A, 403] 認可エラーで同じ保持・再試行を検査。
- 報告（未検証）: runner/tests/unit/runner-app-uninstall.test.ts:272 [A, 500] server障害で同じ保持・再試行を検査。6件ともpendingに元bindingを保存しregistrationを除去することも確認。異なるstatus値を一律に同等とみなす具体的な代替テストは確認していない。
- 報告（未検証）: runner/tests/unit/runner-app-uninstall.test.ts:287 [A] 応答紛失後に同一bindingを再送し、その後credential削除失敗から復旧する際に再度失効要求しないこと、送信body、bootout後送信、redirect errorを検査。
- 報告（未検証）: runner/tests/unit/runner-app-uninstall.test.ts:313 [A] payload削除失敗後、credential削除済みとrevocation receiptを保持し、再試行時にcredential再読込・再送せず完了することを検査。chmodの権限前提はCI execution上の別の不確実性。
- 報告（未検証）: runner/tests/unit/runner-app-uninstall.test.ts:341 [A] credential取得がNOT_FOUNDならserver送信・credential削除をせず、payloadとpending registrationを保持。
- 報告（未検証）: 展開パラメータ: failure=[stop, plist, credential]、boundary=[corrupt, http-binding, unknown-binding, pending-corrupt, receipt-corrupt, receipt-binding, pending-link, registration-link, state-link, versions-link, version-link, root-link, current-link]、status=[200,202,301,401,403,500]。10個の非ループ宣言と3個のループ内宣言、合計13宣言・32実行時登録ケース。
- 報告（未検証）: B/E候補の比較: runner/tests/unit/awop-05-08-runner-installation-lifecycle.test.ts:505 はcredential port単体の欠落／アクセス拒否を検査するが、本対象:102,122のshell出力、実ファイル状態、再試行までは一致せず、B/Eの根拠には不十分。D/Fは実行不能・陳腐化・到達不能の十分な証拠なし。Cは対象ケースを丸ごと低価値な私的詳細とみなす根拠なし。
- 報告（未検証）: 基準commit ceec19caf5a86c11c8bd5c9709473338aa5586ae は指定されたもの。提示された開始時git情報は短縮hash ceec19cで一致するが、現在のHEADや以降の変更を独立には確認していない。

## Follow-up

- UのCLI試験は、想定拒否メッセージや明確な終了codeを検証できるか、失敗経路の実装と併せて確認する。
- chmod故障注入のCI実行ユーザー権限を確認する。

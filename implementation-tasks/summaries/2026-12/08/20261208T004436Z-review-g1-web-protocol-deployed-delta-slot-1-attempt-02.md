# review-g1-web-protocol-deployed-delta 実行Summary

- Task: review-g1-web-protocol-deployed-delta
- Worker: slot-1
- Attempt: edd302f5-97c5-49da-905c-c7a32c2290bc
- Outcome: partial
- Execution Repository: web
- Updated At: 2026-12-08T00:44:36.124Z

## 実行結果

既存記録からWeb PR #58のStaging配布と、Protocol #23・#24に関連する局所、CI、Stagingの証拠を照合した。#24そのもののPR CI結果と、現行Stagingでの代表的な成功経路は指定範囲の記録では確認できない。

## 変更Path

- なし

## 検証

- 指定されたSummaryとdocs/migrations/rustの既存記録を読み取り照合: 実施。外部接続、再試験、ファイル変更は行っていない。

## Findings

- 報告（未検証）: 【前回の比較結論】前回報告ではWeb M0 08b9f11→68adf446の実ファイル差分はpackage.json、package-lock.json、.github/workflows/notify-staging-deploy.ymlの3ファイルで、src差分はない。Protocol 11c5bc6→c0fc610ではbrowser-apiとcommonの実ファイル差分はなく、両公開入口は維持される。これは前回の固定コミット比較結果の引継ぎであり、今回再比較していない。根拠: implementation-tasks/summaries/2026-12/08/20261208T004144Z-review-g1-web-protocol-deployed-delta-slot-1-attempt-01.md。
- 報告（未検証）: 【Webの配布】PR #58の通常CIでnpm run checkが成功し、検証時と同じGit treeが68adf446に取り込まれた。20261207T135529Zの記録は、同コミットのStaging配布、WebとControl PlaneのHealth、および配布済み依存固定先c0fc610を記録する。自動配布はRunner不足で取り消され、既存SSHによる配布だった。後の配布物棚卸しでは公開入口14件の定義がProtocol c0fc610と一致し、参照先27ファイルの存在を確認している。Healthと入口の存在は業務操作の成功を単独では証明しない。根拠: implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-02/20261207T134055Z-coordinator-web-protocol-staging-preflight.md、20261207T135529Z-coordinator-web-protocol-staging-release.md、20261207T223344Z-coordinator-current-release-inventory.md。
- 報告（未検証）: 【#23 Finalizer】Protocol #23の記録はRustライブラリ42件、TypeScript型検査、契約CIの成功を示す。別の局所PostgreSQL試験では手動再開時の証拠欠落・不一致・失効の拒否と、有効な証拠による再開・再送を確認した。Control Plane PR #179のCIにもFinalizer復旧試験が含まれ、配布物棚卸しでは復旧操作1件の追加を確認した。これらは署名済みRunnerと現行Stagingを通したFinalizer復旧・確定通知の成功とは別の証拠である。根拠: implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-02/20261206T001533Z-coordinator-g1-release-acceptance.md、implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-19-C11-D2/20261205T232759Z-coordinator-finalizer-resume-proof.md、docs/migrations/rust/compatibility-matrix.md。
- 報告（未検証）: 【#24 RECONCILE_PREPARATION】局所HTTPS試験では通常起動からCOMPLETE_SETUPとRECONCILE_PREPARATIONが順に2巡届き、古い復旧世代を資格情報読取前に拒否した。Control Plane PR #180の通常CIでは固定Runnerを使う合成初期解析1件、Rust DB契約、必須checkが成功したが、これは#24自体のPR CI結果や、通知だけを独立に実機検証した結果ではない。Stagingでのc0fc610の配布・接続と現セッションのCodex AVAILABLE保存は確認されているが、当該通知の送信から正式受信・DB反映までの一連の成功は確認できない。根拠: implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-10-R36/20261206T161146Z-coordinator-rust-installed-preparation-https.md、implementation-tasks/summaries/tickets/11-release-plan/AWOP-11-02-R2/20261207T140205Z-coordinator-rust-synthetic-pr-acceptance.md、implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-21-C12-D1/20261208T002003Z-coordinator-current-staging-cli-notification.md。
- 報告（未検証）: 【現行Stagingの未確認条件】一般Taskの受領から結果返送までの成功、署名済みRunnerによるFinalizer再接続・確定通知、Codex実行中の停止と再接続は未確認。20261208T002003Zの読み取りでは一般TaskとFinalizer命令が各0件で、既存初期解析はREVOKED／ANALYSIS_FAILEDだった。実機試験にはそれぞれ実行可能なTask、有効なFinalizer復旧対象、意味提案を開始できる解析対象が必要。
- 報告（未検証）: 【旧画面差分の追跡提案】旧Staging Web 4c61fc2とM0 08b9f11は別系統で、前回報告は多数の画面・API差分を認めている。この既知の差分を変更追跡に残し、今回の復帰条件は旧Stagingで必要だった対象画面・操作が現行構成で利用できることを、対象となる業務操作と失敗状態の証拠で確認することとする。全件の業務対応は未照合であり、今回の配布HealthやM0以降のsrc無差分から復帰済みとは判定できない。広範な旧画面の追加調査は行っていない。根拠: 前回Summary、docs/migrations/rust/compatibility-matrix.md、docs/migrations/rust/baseline.json。

## Follow-up

- Protocol #24自体のPR CIと、現行配布版に対応するRECONCILE_PREPARATIONの正式受信・DB反映の記録が必要。
- 旧StagingからM0までの画面差分について、復帰判定に必要な対象操作と既存の対応記録を変更追跡に結び付ける必要がある。

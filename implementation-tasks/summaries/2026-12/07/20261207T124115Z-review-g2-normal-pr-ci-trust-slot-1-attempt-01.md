# review-g2-normal-pr-ci-trust 実行Summary

- Task: review-g2-normal-pr-ci-trust
- Worker: slot-1
- Attempt: ca4080df-0e67-479a-b2d3-c975ed44a71e
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-07T12:41:15.993Z

## 実行結果

確認できた定義では、現在の権限設定だけで通常PRにRust合成DEMO回帰を必須化できる経路は確認できない。a9773e6のworkflow定義と実行結果、実際のブランチ保護・権限設定は確認できていない。

## 変更Path

- なし

## 検証

- 指定されたworkflow、action、Ticket、互換性記録の読み取り: 完了。外部接続、試験起動、ファイル変更は行っていない。
- git show a9773e6:.github/workflows/ci.yml: ローカルに対象Git objectがなく失敗。検証ブランチの定義と登録作業ツリーの一致は未確認。

## Findings

- 報告（未検証）: 観測: control-planeの .github/workflows/ci.yml:3-10、36-53、154-174 は、合成回帰のRunner取得・専用DB・実行を workflow_dispatch かつ rust_synthetic_demo=true に限定する。通常pull_requestでは実行されない。check は rust_contract の成功を確認するが、合成回帰が実行されたかは確認しない（同ファイル:23-32）。
- 報告（未検証）: 観測: 同workflow:363-418の通常PR用 Critical database gates は旧合成回帰を含む。手動用の request_intake_database_gate もRunner読取鍵を使うが、通常PRでの利用権限の根拠にはならない（同ファイル:434-459）。
- 報告（未検証）: 観測: 登録作業ツリーの定義は固定Runner b22b78b3fa9f15e1587889fa5b3768497d59e700、macOS ARM64、移行済みの専用 awop_demo DB を使う（.github/workflows/ci.yml:36-70、105-134、149-174）。.github/actions/run-rust-synthetic-demo/action.yml:15-40 は実Runnerの試験実行体と同梱物を要求し、親テスト1件の成功を検査する。これは固定Demo受入とは別の合成回帰である（specの implementation-tasks/11-release-plan/tickets/AWOP-11-02-R2-demo-creation-and-acceptance.md）。
- 報告（未検証）: 観測: specの実行Summaryは52dbf82の手動CI成功とa9773e6の手動CI実行中を記録する。docs/migrations/rust/compatibility-matrix.md:241-249には以前のRunner固定先 ac3e22e8 の記録もあり、手動実行の実際の固定先やa9773e6の成否を登録作業ツリーから断定できない。
- 報告（未検証）: 未確認: GitHubの実際のdefault branchとそのworkflow配置、branch protection／rulesetの必須check・対象SHA、Actionsとsecretの利用範囲、Runner groupの利用権限・稼働状態、手動実行者の権限は、指定範囲のローカル定義から確認できない。workflow_dispatchはdefault branchにworkflowが存在する必要があり、ブランチ指定の手動実行成功だけではPRの必須check成立を示せない。
- 報告（未検証）: 提案: 信頼済みとして人が承認した対象だけを扱う運用が認められる場合、default branchに置く信頼済みworkflowから、承認済みPRの対象SHAを明示して手動回帰相当の固定Runner・専用DB・テストを実行し、その結果をPRの実際の必須対象SHAに結び付ける仕組みを検討できる。対象はCI workflowと必要な結果連携、Runner取得権限、branch protection／rulesetの必須check設定。現行定義にはその自動連携やSHA照合がなく、権限も未確認のため、成立済みの案ではない。PR head SHAとGitHubが検査するmerge SHAを混同せず、新しいpushやbase更新時は再検証が必要。
- 報告（未検証）: 判断が必要: どのPR・コードを信頼済みとし、誰がいつ承認するか、Runner読取鍵または同等の既存アクセスをその実行に使用してよいか、self-hosted MacでのPRコード実行を許容するか、headとmergeのどちらを受入SHAとするか、必須checkと権限設定を変更するか。これらは実装許可や外部サービス接続許可とは別の判断である。通常PRで同等の必須回帰が確認されるまで旧回帰の撤去は判断できない。

## Follow-up

- 判定を完了するには、a9773e6のworkflow定義と手動実行結果、および対象リポジトリのdefault branch、ruleset、Actions・Runner・secretの利用範囲の確認が必要。GitHubへの接続には、対象と読み取り範囲を明示した別途の許可が必要。

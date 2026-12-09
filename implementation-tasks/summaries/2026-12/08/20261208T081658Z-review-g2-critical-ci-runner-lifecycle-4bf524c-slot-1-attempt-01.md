# review-g2-critical-ci-runner-lifecycle-4bf524c 実行Summary

- Task: review-g2-critical-ci-runner-lifecycle-4bf524c
- Worker: slot-1
- Attempt: 1b177418-f1bc-498e-aee3-c419ad1196f6
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T08:16:58.084Z

## 実行結果

固定コピーのHEADが指定の4bf524c5ffe7cbabf1740651a5e7f7500be38760であることを確認した。5ファイルの旧テスト名と一部のRustアサーション、CI選択箇所を照合したが、全アサーションの対応付けと不足の確定には至っていない。挙動差は確定していない。

## 変更Path

- なし

## 検証

- git -C [local path omitted] rev-parse HEAD: 4bf524c5ffe7cbabf1740651a5e7f7500be38760
- 指定範囲の静的照合: テスト再実行、DB接続、外部サービスへの接続は行っていない。CI定義の選択を確認したもので、実行成功を確認したものではない。

## Findings

- 報告（未検証）: CI選択: 固定コピーの .github/workflows/ci.yml:405-417 は指定の旧5ファイルをCritical database gatesに残している。同:309-317はRustのbrowser_auth_httpとrunner_session_httpのignored DBテストを選択する。旧ゲートの削除可否を判断するには個々の証拠の照合が必要。
- 報告（未検証）: runner-availability.test.ts: 一部移植済み。旧:115、:543のsetup後PAUSED・再送・Cancel cleanup待ちに対し、crates/awop-control-plane/tests/browser_auth_http.rs:5662以降はDBのreceipt_intent/status/setup_completed_at、setup再送、stale session拒否、未確認cleanup時のPAUSEDを検証する。旧:139-268、:508、:566-575の認可失効、手動停止とClaimの競合、並行読み取り、heartbeat競合などは個別対応未確認。
- 報告（未検証）: awop-07-12-r6-runner-authentication.test.ts: 未確認。旧:86以降は登録Credentialのdigest保存と平文不保存、pairing再送拒否、Restore Generation変更後の同一Runner再認証と旧Credential失効を検証する。Rustのrunner_session_http.rs:36は接続・再接続を対象とするが、これらすべての保存事実を対応付けていない。
- 報告（未検証）: runner-repository-setup.test.ts: 一部移植済み。旧:83、:175、:211に対し、browser_auth_http.rs:5555以降はcatalogの可視性、別Runner拒否、Project範囲拒否、AUTHORIZEと同一応答の再送、TASK_READ_CONTEXT、失効後の同一binding IDでの再認可を検証する。旧:105-153、:191の失効・権限拒否、書込み失敗時rollback、削除やmembership exitとの競合、Credential失効との競合は対応未確認。browser_auth_http.rs:5357以降のBrowser側binding競合試験は、Device側setup競合の代替と断定できない。
- 報告（未検証）: runner-registration-removal.test.ts: 未確認。旧:114-213はCookie/CSRFと他人のRunnerの拒否、全Project失効、rollback、Credential発行・Session接続・pairing再認証との競合を対象とする。runner_session_http.rs:590以降で確認したrollbackと競合は自己失効入口の試験であり、Browserによる登録解除の同等性を証明しない。
- 報告（未検証）: runner-self-revocation.test.ts: 一部移植済み。旧:193、:203、:218に対し、runner_session_http.rs:590、:630、:655は自己失効の途中失敗時のsnapshot一致、接続競合後に利用可能Sessionが残らないこと、Credential更新との競合を検証する。同:175以降にも失効と再送確認の試験があるが、旧:122-191の履歴・他Runner維持、各live edgeが残る場合の無修復再送拒否、全Credential条件との完全対応は未確認。
- 報告（未検証）: 要件上の根拠: requirements/05-local-runner.md:70は自己登録解除時の全Project／Repository連携・Credential・Session失効、履歴維持、応答紛失後の安全な確認を要求する。同:141、:147は最新権限の確認とRepositoryの明示許可を要求する。requirements/10-deployment-and-quality.md:91は移植後も公開APIと既存永続形式の維持を要求する。

## Follow-up

- 指定5ファイルの全テスト本文とRustの選択済みテストを、各認可条件、保存行、rollback、再送、競合順序ごとに最後まで対照する。特にBrowser登録解除とpairing再認証の実DBアサーションの有無を確認する。
- 不足が確定した場合は、最小候補であるcrates/awop-control-plane/tests/browser_auth_http.rsまたはcrates/awop-control-plane/tests/runner_session_http.rsへの対象試験追加と、既存CI選択で実行されることを確認する。実装の挙動差が確認された場合のみ対応するsrcファイルを特定する。

# review-g2-browser-required-ci-remaining-coverage 実行Summary

- Task: review-g2-browser-required-ci-remaining-coverage
- Worker: slot-1
- Attempt: 69375517-acb1-4e25-ac57-8fe50afda9b7
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T00:32:32.167Z

## 実行結果

現行treeの通常Rust CIはBrowser実DB aggregateを実行する。指定条件には、Gate認可・保存結果、対象TaskのOPEN Gateによる統合確定拒否、探索後3分岐の不足がある。再利用候補を特定したが、統合確定の成功済み候補blobは指定比較checkoutから取得できず、Summary以上の行単位照合は未完了。

## 変更Path

- なし

## 検証

- 指定された2ファイルの現行treeと7712161上の候補差分を静的に比較: 完了。テスト、外部接続、ファイル変更は行っていない。
- 指定された3件のcoordinator Summaryを確認: 完了。各候補の過去のローカル実DB成功報告を確認したが、現行treeでの成功やCI成功を示すものではない。
- git show 69518bf2: 比較checkoutに候補blobがなく取得できなかった。

## Findings

- 報告（未検証）: 【観察】.github/workflows/ci.yml:198-310 は隔離PostgreSQLを用意し、browser_auth_httpを --ignored --test-threads=1 で実行する。crates/awop-control-plane/tests/browser_auth_http.rs:56-57 のsession_http_matches_cookie_csrf_and_persisted_transitionがaggregateであり、同:199、205、208から各対象関数に到達する。これはCI定義上の確認であり、今回CIを実行した結果ではない。
- 報告（未検証）: 【観察】同:4155のcheck_gate_decisionsは同時承認についてHTTP成功1件・409が1件、DecisionのRETURN／RESUBMIT／APPROVE各1件とAudit計3件を確認する。一方、OPEN状態での旧版送信、承認後GateのDB上のstatus・version・closed_at・reason内履歴、承認Auditの主体と前後versionは確認していない。また、担当承認者の権限低下・退出・PROJECT_VIEW失効後の拒否と保存結果も確認していない。
- 報告（未検証）: 【提案】7712161上の候補差分のcheck_gate_decisionsから、RESUBMIT直後の旧版APPROVE拒否、同時承認後のGate行と承認Audit照合、およびESCALATE後の担当者による権限低下・退出・閲覧権限失効の拒否ブロックをそれぞれ再利用できる。候補は最後の正常REJECT後にDecision／Auditが各2件であることも照合する。C2 Summaryはその候補の実DB成功を報告している。
- 報告（未検証）: 【観察】同:579のcheck_integration_confirmationは実行中や必須成果物不足での409と保存不変、その後のDONEを確認するが、対象TaskのOPEN Gateを作って統合確定を拒否する検証はない。同:6278付近のOPEN Gate拒否はSupervisor結果の経路であり、統合確定APIの代替にはならない。
- 報告（未検証）: 【提案】C10 Summaryの成功済み候補はcheck_integration_confirmationに追加した41行で、対象TaskのOPEN Gateによる409とTaskの版・完了条件・履歴・監査の不変を確認し、同Gate承認後は別TaskのOPEN Gateが残っていてもDONEになることを確認している。現行関数のstored／confirmクロージャと正常確定直前のブロックを利用するのが最小範囲。ただし候補blob 69518bf2を取得できず、正確なコードと現行fixtureへの適合は未確認。
- 報告（未検証）: 【観察】同:5686のcheck_command_poll_continues_saved_resultは探索結果後のSupervisorについてNO_ACTIONの受理・再送を検証する。IMPLEMENTATIONの不正入力拒否やHUMAN_GATEへの変更再送拒否は、3分岐の正常受理ではない。
- 報告（未検証）: 【提案】7712161上の候補差分のcheck_explore_followupsと、既存check_command_poll_continues_saved_result末尾からの呼び出しを再利用する。EXPLORE／HUMAN_GATE／IMPLEMENTATIONごとに、探索受理後IN_PROGRESS、Supervisor受理後DONE、子TaskまたはGate、証拠・履歴・Snapshot、再送と不正な子Task IDの保存不変を確認する。C1 Summaryはこの候補の実DB成功を報告している。
- 報告（未検証）: 【fixture上の注意】現行aggregateは合成Browser sessionをDBに挿入しCookie・CSRFを使う一方、探索後の結果は合成Runner credentialによるBearer HTTP経路である。候補のSupervisor結果はproviderExecutionにcliAuthenticated=trueを含み、現行NO_ACTIONも同じ形を使う。候補の探索コマンドは既存workflowのscopeを流用し、contract digestと識別子を付け替えるため、古い固定値を独立fixtureとして移植しない。共有RunnerのHELD Leaseをケースごとに切り替えて最後に戻す前提も必要。
- 報告（未検証）: 【未確認】C10 Summaryは別Projectに同一Task IDのGateを作れないと報告する。候補本文を取得できていないため、現行の別Projectアクセス拒否と別TaskのGateの組み合わせがそのまま移植可能かは確認できていない。

## Follow-up

- C10の候補blob 69518bf2、または指定2ファイルに限定した該当差分を閲覧可能にし、現行fixtureとの行単位の適合を確認する。

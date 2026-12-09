# review-g2-r54-runner-readiness-coverage 実行Summary

- Task: review-g2-r54-runner-readiness-coverage
- Worker: slot-2
- Attempt: 7c20935d-3dfb-4c05-a82f-57bbd935813c
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-07T12:30:00.836Z

## 実行結果

旧DEMOのRunner受領準備はRustの必須DB試験に機能ごとの対応がある。ただし、RECONCILE後のreason=READYと設定完了の永続状態は明示的にassertされておらず、旧試験と同じ一連の認証・準備経路も単一試験では確認できない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD / git worktree list / git status --short: 登録Worktreeの実ファイルを確認。Control Planeは3dc0c73554354d78095da29ef63d72f339b6bad8、specは1b4d7967a89e55a57ed8a07c58ef19822430d8a9。Control Planeには未コミット差分があり、以下の行番号とCI選択はその実ファイルに基づく。
- 指定された旧試験、Rust試験・実装、要件、Ticket、CI定義の静的照合: 実DB、オンライン接続、テスト実行は行っていない。CIの選択定義を確認したが、現在版のCI実行結果は確認していない。

## Findings

- 報告（未検証）: 旧試験のtests/integration/awop-11-02-c1/demo-initial-analysis-flow.ts:329はPAUSEDでRunnerを作成し、:349で認証サービス内部のissueCredentialを呼ぶ。これはrequirements/05-local-runner.md:40の利用者によるPairing Code登録を実行する試験ではない。
- 報告（未検証）: AUTHORIZE: 旧試験:357-364に対し、crates/awop-control-plane/tests/browser_auth_http.rs:4943-5047はBearer Credentialを使う実HTTP経路でALLOWED、再実行、権限拒否とBindingを確認する。現行実装のrunner_repository_setup.rs:206-220も有効なDevice Credentialを要求する。
- 報告（未検証）: COMPLETE_SETUP: browser_auth_http.rs:5060-5095はUNCONFIGURED・PAUSED・setup_completed_at=NULLから呼び出し、ENABLED・PAUSED・NOT_READYと再実行を確認する。ただし応答だけでsetup_completed_atのDB保存を直接assertしていない。実装runner_availability_device.rs:260-271は設定完了時刻と状態を保存する。
- 報告（未検証）: 認証済みSession: runner_session_http.rs:35-169は有効Credentialと現在Generationによるconnect、誤Credential・誤Generationの拒否、旧SessionのCLOSED、新SessionのCONNECTED、再接続後のPAUSEDを確認する。Credentialはテスト側でDBに用意され、Pairing Codeによる登録の証拠ではない。旧試験:377-396はconnect後にverifyRequestも行う。
- 報告（未検証）: RECONCILE: browser_auth_http.rs:5096-5106、:5118-5123、:5202-5236は期限切れHeartbeatの拒否、整理未確認でのPAUSED、現在Session・GenerationでのAVAILABLE、異なるGenerationの拒否を確認する。:5205はAVAILABLEをassertするが、旧試験:413のreason=READYは直接assertしない。browser_availability.rs:38はENABLEDかつ設定完了済み・AVAILABLEをREADYへ投影する。
- 報告（未検証）: 準備通知はRECONCILEと別物である。browser_auth_http.rs:5171-5190はRECONCILE_PREPARATIONでCredential、Session、Runner・Binding・Grantの各Versionと確認時刻が記録されることを確認する。runner_availability_device.rs:213-249はこの通知でPAUSEDを返し、:251-259のRECONCILEがAVAILABLEを決める。
- 報告（未検証）: 試験選択: .github/workflows/ci.yml:23-32、:34-36、:181-182、:302-305はPRでも実行されるRust contract jobのDB工程でbrowser_auth_httpとrunner_session_httpのignored試験を明示選択する。前者の対象はbrowser_auth_http.rs:55-57のDB試験から:188、:2301、:2483-2485を経て呼ばれる。現行CIの成功や必須branch protection設定まではローカル定義から断定できない。

## Follow-up

- 最小追加案: browser_auth_http.rsのcheck_runner_availabilityでCOMPLETE_SETUP直後にreceipt_intent、status、setup_completed_atをDBからassertし、RECONCILE後にintent=ENABLEDとreason=READYもassertする。
- 一連の接続を同一Fixtureで保証する必要がある場合は、既存の同試験で認証済みconnectが作成した現在SessionとAUTHORIZEが返したGrantを後続のCOMPLETE_SETUP／RECONCILEへ渡す追加を検討する。現状は機能別試験と直接作成したFixtureの組合せであり、旧DEMOの連続経路と完全に同一とは確認できない。Coordinator担当のC1 Rust合成初期解析統合試験は対象に含めない。

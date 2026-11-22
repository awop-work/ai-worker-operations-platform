# test-case-audit2-runner-immediate-deletion-05 実行Summary

- Task: test-case-audit2-runner-immediate-deletion-05
- Worker: slot-3
- Attempt: 522fda3d-36eb-4304-9155-e3a6689acc2b
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T05:28:44.198Z

## 実行結果

固定コミット 8b19f239580201c5b686fb65d7850c9439cbde6f の指定12宣言を照合し、9件を残す、3件を削除可と判定した。HEADは固定コミットと一致し、作業ツリーに差分はなかった。判定は静的調査に基づき、テストや実機操作は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git status --short: HEADは指定コミットと一致し、作業ツリーはクリーン。
- 前回台帳、指定テスト、実装、近接テスト、package.json、CIの静的照合: 全対象はUnit Testの収集対象。CIはmacOSでUnitとIntegrationを別々に実行する（package.json:15,22-23、.github/workflows/ci.yml:17-18,72-87）。
- CASE|tests/unit/awop-09-22-c2-runner-cli-claim.test.ts|504|削除可|明示的なnullをShellへ注入し、Coordinatorは会話Sessionへfallbackする一方HTTPはnullを維持するテスト。製品Hostは常にtask.lifecycle.transportを渡すため、このnullと注入claimの組合せは製品入口にない。通常のSession選択はtask-read側の既存テストが観測する。|src/runtime/remote-cancel-production-host.ts:2096,2105; src/runtime/main.ts:1044,1051; tests/unit/awop-09-22-c2-runner-cli-task-read.test.ts:401,440; package.json:22: 削除可
- CASE|tests/unit/awop-09-22-c2-runner-cli-task-read.test.ts|484|残す|状態読込が失敗してもstatusが続行すると、安全な失敗を返さず旧Sessionの選択へ進み得る。この宣言は読込例外、失敗終了、安全なstderrを検査する。440行は成功時の選択順であり代替しない。実ファイル欠損は空状態扱いなので、不正データや読込失敗と区別が必要。|src/runtime/main.ts:1026,1035; src/runtime/cli-task-coordinator-state.ts:343,567; tests/unit/awop-09-22-c2-runner-cli-task-read.test.ts:440,484; package.json:22: 残す
- CASE|tests/unit/awop-09-22-c3-runner-cli-coordinator.test.ts|265|残す|ClaimのclientがFinalizerに誤って渡されると別CLIの文脈で処理され得る。この宣言はCODEXがstart入力に渡ることを観測する。Integrationの263行は両CLIを通すがFinalizerの入力clientを検査しない。|src/runtime/cli-task-coordinator.ts:445,462,767,801; tests/integration/awop-09-22-c3-runner-cli-coordinator.test.ts:263,298; .github/workflows/ci.yml:75,78: 残す
- CASE|tests/unit/awop-09-22-c5-d3/task-decision-answer.test.ts|176|残す|通信失敗時のJournal変更は同一操作の安全な再試行や通知状態を壊し得る。RESULTとTHROWの両方でJournal全体の不変と秘密のエラー詳細の非露出を検査する。194行はanswerOperationIdのみを検査するため全体の代替ではない。|src/runtime/cli-task-coordinator.ts:879,895; tests/unit/awop-09-22-c5-d3/task-decision-answer.test.ts:176,194; package.json:22: 残す
- CASE|tests/unit/initial-analysis/runner.test.ts|474|削除可|2反復とも、変化するProxyに不正なremoteまたはbranchを注入したresolver専用の観測。製品のファイルStoreは両値の空白等を検証し、sourceは検証済み値を固定オブジェクトへコピーするため、この不正値と状態変化はRunnerの当該入口に届かない。通常の不正値の別テスト新設を削除条件にはしない。|tests/unit/initial-analysis/runner.test.ts:473,485,487; src/cancel/remote-cancel-repository-binding-state.ts:151,167,186,329; src/initial-analysis/repository-binding.ts:153,179; src/initial-analysis/runner.ts:280,287; package.json:22: 削除可
- CASE|tests/unit/local-repository-identity.test.ts|246|残す|Git検査失敗を例外APIから返す際、固定メッセージへの変換やローカルPathの秘匿が壊れると情報漏えいにつながる。276行は結果APIの観測であり、例外への変換を検査しない。|src/repository/repository-identity.ts:552,563,696,714; tests/unit/local-repository-identity.test.ts:246,276; package.json:22: 残す
- CASE|tests/unit/local-repository-identity.test.ts|276|削除可|偽のcodeを持つ例外は注入されたrunGitが作るもので、製品のdefaultGitCommandはspawn例外や失敗を固定の失敗結果に変換し、外部例外メタデータを渡さない。この宣言固有の偽装例外の分類は製品入力で発生しない。246行は別候補だが、この判断はその存続に依存しない。|tests/unit/local-repository-identity.test.ts:276,280; src/repository/repository-identity.ts:304,313,317,552; package.json:22: 削除可
- CASE|tests/unit/local-repository-identity.test.ts|287|残す|拒否されたBindingでGit検査まで進む回帰を、Git呼出しがないこととBindingエラーで検出する。153行は正常系、186行は不一致の例外を検査するがGit未実行を観測しない。Repositoryも不正な場合の表示優先順位だけを根拠にはしない。|src/repository/repository-identity.ts:532,538,609,613; tests/unit/local-repository-identity.test.ts:153,186,287; package.json:22: 残す
- CASE|tests/unit/request-impact-analysis.test.ts|83|残す|Map未解析、未確定Draft、確定Map取得不能、理由不明を取り違える指示は不要な再解析の案内につながる。対象の手動Impact用指示は現在も該当Commandのadapter入力に使われ、会話用指示は別の文字列であるため後者の検査は代替しない。新しい独立開始を設けない要件と、既存Commandの実装経路を区別した。|src/runtime/request-impact-analysis.ts:9,15; src/runtime/cli-adapters/local-cli-adapter.ts:659; src/runtime/runner-conversation-production-host.ts:290; src/runtime/request-intake-conversation.ts:29; spec/requirements/03-request-contract.md:90,179,181; package.json:22: 残す
- CASE|tests/unit/runner-repository-setup.test.ts|183|残す|Project配列とRepository配列の長さ1001を拒否する観測は、通常JSONでも到達する件数上限の回帰を拾う。テスト入力は長さを返すProxyだが検査される上限分岐は同じ。1000件の観測は疎配列なので通常JSONの正常境界を検証したとは言えない。167行に件数境界の代替はない。|tests/unit/runner-repository-setup.test.ts:167,192,203,223; src/runtime/runner-repository-setup.ts:143,158,224; package.json:22: 残す
- CASE|tests/unit/runner-repository-setup.test.ts|233|残す|複数Project・Repositoryの順序とremote正規化が壊れると、利用者に誤った候補や識別子を提示する。配列に独自メソッドを付けたfixtureだが、通常JSONでも同じ複数候補と正規化結果を通る。167行は空や不正候補のみで代替しない。|tests/unit/runner-repository-setup.test.ts:167,233,247; src/runtime/runner-repository-setup.ts:150,166,176; package.json:22: 残す
- CASE|tests/unit/runner-system-certificate-trust.test.ts|11|残す|Native HostがNodeのsystem CA指定や引数の境界を壊すと通信またはCLI起動が失敗する。この宣言は空白を含む引数を独立した一引数として捕捉する。IntegrationのPATH・symlinkテストはechoの結合文字列と--helpだけを確認し、引数境界の代替にならない。実証明書の信頼判定はどちらも検査しない。|native/runner-host.swift:50,59; tests/unit/runner-system-certificate-trust.test.ts:59,68; tests/integration/runner-native-cli-path.test.ts:21,26; .github/workflows/ci.yml:17,75,78: 残す

## Findings

- 報告（未検証）: 前回台帳の移設条件を確認したうえで、製品入口に到達しない注入条件については新規テストの追加を削除条件にしなかった。
- 報告（未検証）: 183行の1000件は疎配列、1001件はProxyであり、通常JSONの1000件正常境界を検証済みとは判断していない。

## Follow-up

- なし

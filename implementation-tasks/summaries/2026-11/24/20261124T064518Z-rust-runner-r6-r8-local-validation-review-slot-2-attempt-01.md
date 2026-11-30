# rust-runner-r6-r8-local-validation-review 実行Summary

- Task: rust-runner-r6-r8-local-validation-review
- Worker: slot-2
- Attempt: 4814c4e5-7d8d-4cff-bf39-c2c8893d9d74
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-24T06:45:18.295Z

## 実行結果

R6〜R8の主要な旧実装、現在のRust接続点、既存の局所検証と実環境の境界を読み取りで照合した。テストは実行していない。指定された読み取り範囲外のR7統合テストの内容と、対象テスト全体にわたる有害な副作用の網羅性は未確認。

## 変更Path

- なし

## 検証

- ローカルソースの読み取り: 指定範囲の要件、移植台帳、Runnerソース、関連テストを照合。実装、テスト実行、外部接続は行っていない。

## Findings

- 報告（未検証）: 共通の観測: spec/docs/migrations/rust/feature-inventory.md:214-216がR6〜R8の旧実装を割り当てる。runner/crates/awop-runner/src/lib.rsにはArtifact、解析、導入・配布専用モジュールは見当たらない。runner/crates/awop-runner/src/runtime.rs:225,404の現行serviceは軽量heartbeat経路で、Task ingressは設置されていない。main.rs:260-270はTask関連モードを閉じ、それ以外の未移植モードを同梱Nodeの旧入口に委譲する。R3や各実装タスクの依存変更は提案しない。
- 報告（未検証）: R6旧入力と境界: runner/src/artifacts/artifact-secret-scanner.tsは選択されたArtifactのbody・content・metadataを検査し、秘密検出や検査失敗を隔離する。artifact-secret-redaction.ts、artifact-preview-share.ts、artifact-secret-composition.ts、artifact-secret-send-retry.tsは編集後の再検査、送信証明、scope認可、再送を扱う。runner/src/runtime/conversation-failure-diagnostics.tsは会話失敗の診断経路。Rustの既存security/vm_host_protocol.rsの限定されたVM診断は接点候補だが、これをR6 Artifactまたは会話診断の移植完了とは判断できない。
- 報告（未検証）: R6合成検証の候補: runner/tests/unit/awop-09-09-secret-scan-quarantine.test.tsは秘密検出、detector・queue・隔離失敗時の送信禁止、発行元と元データに束縛された証明を検証する。secret-redaction-preview.test.tsは編集後の再検査を要求し、secret-scanner-retry.test.tsは送達不明時の無条件再送禁止とscope・generation変更を扱う。automatic-artifact-snapshot.test.tsはscan・送信・digestの同一snapshotと不一致時の停止を扱う。conversation-failure-diagnostics.test.tsは非公開情報を含めない観測、無効設定や危険なファイルの拒否を扱う。実通信や実際の秘密情報なしでこれらの判定を比較できるが、実サービスとの接続受入の証拠にはならない。
- 報告（未検証）: R7旧入力と境界: runner/src/initial-analysis/generic-git-analyzer.tsはGitの基準commitとツリー、static-code-graph.tsはTS／JSを入力にCodeGraphSnapshot v1を生成し、解析不能や上限超過を明示する。src/analysis/analysis-draft-{input,parser,message,transport}.tsとinitial-analysis/{runner,command,result-transport}.ts、runtime/initial-analysis-production-loop.tsがDraft、認可、Journal、Sessionと送信をつなぐ。Rust identity/repository_binding.rsには初期解析用bindingの保存・照合があるが、解析器と本番送信ループの実装を確認できない。
- 報告（未検証）: R7合成検証の候補: runner/tests/unit/initial-analysis/static-code-graph.test.tsとstatic-code-graph-worker.test.tsは解決可能な参照、未解決の動的・optional呼出し、parse failure、上限、worker終了を扱う。runner.test.tsは古いSession・restore generation、binding・digest不一致を解析前に拒否し、Journalや送信結果が不明な場合に解析を重複実行しないことを扱う。awop-09-19-c26-initial-analysis-production-loop.test.tsはSession切替後のclaim破棄とprogress送信を扱う。実Gitの入力と本番経路の受入は別途必要。spec/docs/migrations/rust/compatibility-matrix.mdが挙げるrunner/tests/integration/awop-09-19-c26-initial-analysis-git.test.tsは今回のread_scope外のため内容やCI実行を確認していない。
- 報告（未検証）: R8旧入力とRust接続点: runner/src/installation/{installation-lifecycle,launch-agent,launch-agent-plist,runner-command-registration}.ts、src/runtime/{installation-composition,runner-app-uninstall}.ts、native/runner-{host,onboarding,ai-agent}.swift、native/keychain-bridge.swift、packaging/release.tsと.github/workflows/runner-release.ymlが導入・配布経路。Rust main.rs:65-88は署名済みApp内CA bundleとNode旧入口を参照し、main.rs:214-241はRust登録後の起動を旧入口に委譲する。runtime/app.rsとidentityの登録・credential・repository bindingは部分的な接点であり、導入・配布全体の移植を示すものではない。
- 報告（未検証）: R8合成検証の候補: runner/tests/unit/awop-05-08-runner-installation-lifecycle.test.tsは不正な製品・platform・署名metadataの拒否、atomic current切替、起動不確定時の停止、更新失敗時の復旧を扱う。runner-app-uninstall.test.tsは解除確認後の所有データ削除、失敗時の保持、応答紛失後の再試行、ユーザーデータ保護を扱う。awop-05-10-c0-distribution-signing.test.tsはmanifest、profile期限・identity、署名とentitlementの判定、awop-05-10-r7-dmg-distribution.test.tsはDMG内容、detach失敗とmount保持を扱う。これらのfixture成功は正式な署名・notarizationの証拠ではない。
- 報告（未検証）: 実環境の判断: spec/requirements/05-local-runner.md:34-70,167はApple Silicon macOS 26.x、署名・notarization済みVersion付きDMG、User LaunchAgent、Keychain、手動更新と解除確認を要求し、未署名・未notarize・checksum不一致・非対応環境・migration失敗を成功扱いにしない。実機でHost／Keychain／LaunchAgent、配布物の署名・notarization・checksum、導入更新とuninstallを確認する必要がある。旧Node runtimeを含む現行要件とRust配布物の最終構成は、移植作業で正式要件に照らして判断する必要がある。
- 報告（未検証）: 確認できたテスト副作用: runner/tests/unit/initial-analysis/runner.test.ts:562-573は一時Git repositoryを作成し、local config、branch、remoteおよびcommitを変更する。runner/tests/unit/runner-app-uninstall.test.ts:34-43,72はlaunchctlをmockする一方、一時home配下の実ファイル・symlinkを作成・削除する。runner/tests/unit/awop-05-10-r7-dmg-distribution.test.ts:163-175,207-238はprocess全体のspawnSyncを一時差し替え、生成したmount親directoryを再帰削除する。runner/tests/unit/awop-05-10-c0-distribution-signing.test.ts:667-697は署名関連のprocess環境変数を一時変更して復元する。runner/package.jsonのtest:compileは.test-distを再帰削除し、buildはdistを再帰削除する。これらは実行時の副作用であり、今回実行していない。確認した範囲では実Keychain削除や実launchctl実行を示す証拠は得ていない。

## Follow-up

- R7の統合テストとCIでの実行有無、および関連テスト全体の副作用を網羅するには、runner/tests/integrationを含む追加の読み取り範囲が必要。
- 実機・正式配布受入の実施時には、対象macOS、署名済み成果物、必要な認証境界と検証手順を担当作業で確定する。

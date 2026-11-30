# rust-m0-runner 実行Summary

- Task: rust-m0-runner
- Worker: slot-1
- Attempt: 792ec768-fe6b-40ca-afab-3253836e5cc5
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-22T16:47:33.440Z

## 実行結果

Runner main の対象 Commit 84ab9b88b281af2aac237c1239f0b1e0951f273a を読み取りで調査した。実装、保存形式、配布経路、再利用可能なテストを確認したが、R1〜R8 の定義が提示された参照範囲にないため、正式な割当は未確定。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git rev-parse --verify 84ab9b8^{commit}; git status --short: HEAD は指定 Commit と一致し、作業ツリーの未コミット差分は表示されなかった。テストやサービスは実行していない。

## Findings

- 報告（未検証）: 【確認事実】エントリポイントは runner/src/runtime/main.ts。引数 service はインストール済みサービスを起動し、App 内部用の設定・登録・導入などは別分岐を通る。その他の引数は CLI、引数なしは main に渡る。runner/package.json の start はコンパイル済み main.js を起動する。
- 報告（未検証）: 【確認事実】CLI のパーサーは register、reauthenticate、status、install、unregister、conversation、task と task list／finalize／answer を扱う。App 内部用オプションと service は main.ts 側の別境界である。根拠: runner/src/runtime/cli.ts、runner/src/runtime/main.ts。
- 報告（未検証）: 【確認事実】常駐処理は接続後に再接続照合と保留 Finalizer Result の再送を行い、Remote Cancel と会話 transport を起動する。終了時には Abort と ingress の解放を行う。解析 claim は現在の Session と restore generation を照合する polling loop を持つ。User LaunchAgent は RunAtLoad と KeepAlive を設定する。根拠: runner/src/runtime/main.ts、runner/src/runtime/initial-analysis-production-loop.ts、runner/src/installation/launch-agent-plist.ts。
- 報告（未検証）: 【確認事実】macOS 境界は Swift の App Host／onboarding、Security.framework の Keychain bridge、Virtualization.framework の VM host に分かれる。Keychain 操作は TypeScript adapter から固定 bridge へ stdin で渡される。VM host は Virtio socket を使う。静的 Code Graph は Node worker thread、意味解析 supervisor は別 process を使い、解析結果の transport は runner/src/initial-analysis/runner.ts と runner/src/analysis/ が担う。根拠: runner/package.json、runner/native/keychain-bridge.ts、runner/native/keychain-bridge.swift、runner/native/vm-task-host.swift、runner/src/initial-analysis/static-code-graph-worker.ts、runner/src/initial-analysis/semantic-supervisor.ts。
- 報告（未検証）: 【確認事実】Operation Journal は schemaVersion 1 の JSON document で records を保持し、異なる version を拒否する。Checkpoint は schemaVersion 2 で identity、restore generation、Git 状態、完了・保留・未確認操作、要約等と SHA-256 checksum を保持し、異なる version または checksum 不一致を拒否する。両者は一時ファイルから rename して保存する。根拠: runner/src/journal/operation-journal.ts、runner/src/journal/operation-journal-storage.ts、runner/src/recovery/checkpoint.ts。
- 報告（未検証）: 【確認事実】更新時は旧サービス停止、state snapshot、migration、current 切替、停止状態で新サービス起動の順に進む。途中で失敗すると、切替済みなら旧 current への復帰を試み、snapshot があれば state 復元を試みる。復帰処理の例外は抑制されるため、コードだけから復元成功を保証できない。異なる製品 version 間では migrator がなければ失敗する。Journal v1／Checkpoint v2 を旧版が読めるか、また成功済み更新後の切戻し条件は未確認。根拠: runner/src/installation/installation-lifecycle.ts。
- 報告（未検証）: 【確認事実】配布 target は macOS 26.x、Apple Silicon／darwin-arm64。Version 付き DMG に App と固定 Node.js 24.22.3 を含む。runner/package.json の Protocol は 11c5bc6ea5aac5b6b335536417daa01259e966be に固定されている。根拠: spec/requirements/05-local-runner.md、runner/src/installation/installation-lifecycle.ts、runner/packaging/release.ts、runner/package.json。
- 報告（未検証）: 【確認事実】Release workflow は手動起動し、self-hosted macOS ARM64 上で bundle、署名・notarization、署名必須の検証を行い、DMG と SHA-256 sidecar を workflow artifact として引き渡す。実際の公開や正式署名の成功実績は確認していない。根拠: runner/.github/workflows/runner-release.yml、runner/packaging/release.ts。
- 報告（未検証）: 【確認事実】互換性確認に使える既存資産として、Journal・Checkpoint・installation migration の unit test、CLI・Keychain・LaunchAgent・VM boundary・配布署名のテスト、macOS／VM fixture が存在する。例: runner/tests/unit/awop-05-06-operation-journal.test.ts、runner/tests/unit/awop-05-09-checkpoint-state.test.ts、runner/tests/unit/awop-05-08-runner-installation-lifecycle.test.ts、runner/tests/integration/awop-05-11-c6-vm-task-boundary.test.ts、runner/tests/fixtures/awop-05-11-c6-vm-task-boundary/。runner/.github/workflows/ci.yml は unit と integration の実行を記述する。今回は実行していない。
- 報告（未検証）: 【暫定案】定義確認前の整理単位として、R1: エントリポイントと CLI、R2: 常駐・接続、R3: Task／process 実行、R4: Git／Worktree、R5: Journal／Checkpoint・復旧、R6: macOS／Keychain／VM、R7: 解析 bridge、R8: 配布・導入を提案する。これは今回の便宜的な分類であり、正式な R1〜R8 の意味を示す根拠ではない。

## Follow-up

- Coordinator は正式な R1〜R8 の定義と、その参照先を提示し、暫定分類を照合して最終割当を確定してください。
- 旧版による Journal／Checkpoint の読取互換性と、更新成功後の切戻し条件を確定するには、対象の旧版と migration 方針を指定してください。

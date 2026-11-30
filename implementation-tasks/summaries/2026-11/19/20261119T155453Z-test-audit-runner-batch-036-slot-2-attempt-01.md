# test-audit-runner-batch-036 実行Summary

- Task: test-audit-runner-batch-036
- Worker: slot-2
- Attempt: 833d563b-139c-4c91-bbb1-475011d1e28d
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T15:54:53.690Z

## 実行結果

静的監査: 2ファイルに18個のtest宣言、実行時19ケース。主分類はA=18、U=1、B/C/D/E/F=0。実行・CI結果は確認していない。Aは確認した境界と振る舞いに基づく保持推奨であり、全テスト群について重複不存在を証明したものではない。

## 変更Path

- なし

## 検証

- 静的読取: 対象2ファイル、package.json、tsconfig.test.json、.github/workflows/ci.yml、関連requirements・候補テスト: 宣言・ループとCI収集条件を確認。テスト実行、外部接続、ファイル変更なし。

## Findings

- 報告（未検証）: 実行条件: package.json:15-23とtsconfig.test.json:3-8から、両ファイルはコンパイル後unit globに入る。.github/workflows/ci.yml:16-19,72-76はself-hosted macOS ARM64でcompile後unitを実行する。宣言にskipやOS条件はないが、先行ステップ失敗などでCI到達は保証されない。静的に実行対象であることと、実際の実行・成功・価値は別であり、実行状態とA–F分類は重なりうる。
- 報告（未検証）: 展開: entrypointは8宣言8ケース。installation-lifecycleは10宣言11ケース。tests/unit/awop-05-08-runner-installation-lifecycle.test.ts:193-194はcleanupFails=[false,true]の2登録。:123-150のinvalidManifestsループは8入力を1ケース内で逐次検査し、8ケース登録ではない。最初の失敗で後続入力は検査されない。
- 報告（未検証）: tests/unit/awop-05-08-runner-entrypoint.test.ts:191 — A: production entrypoint constructs one lifecycle composition and safely disables missing OS capability。受理済みcommandをrunRunnerMainから処理し、OS境界欠如時のDISABLED結果全フィールドとconnect/disconnect、dispatch、resolver、reconcile、runの回数を確認。複数の配線・安全結果を含む。tests/integration/awop-07-12-r6-production-entrypoint.test.ts:112-136もDISABLED理由を確認するが、全結果と回数の同等性は未確認なのでBにしない。
- 報告（未検証）: tests/unit/awop-05-08-runner-entrypoint.test.ts:244 — U: explicit production entrypoint accepts the normalized adapter and keeps lifecycle callbacks on it。明示生成adapter経由でDISABLEDを受け、connect/disconnectを確認。:191に近いが渡す入力形式が異なり、同じ境界と故障を検出する安定した代替が確認できないためBとはしない。独立した公開契約としての必要性も未確定。
- 報告（未検証）: tests/unit/awop-05-08-runner-entrypoint.test.ts:260 — A: does not start the Task host when initial reconnect reconciliation is not resumed。WAITINGを注入し、安全状態未到達エラー、run不実行、接続と切断を確認。再接続時の安全条件はrequirements/05-local-runner.md:119-125。別のtests/unit/awop-07-12-r6-production-host.test.ts:405-409は別構成・異なる入力なので同一境界のBとは判断しない。
- 報告（未検証）: tests/unit/awop-05-08-runner-entrypoint.test.ts:291 — A: production entrypoint opens an idle Runner with the actual Reconciler when no Checkpoint exists。空checkpoint・空journal・EMPTY状態から実reconcilerを組み、run、DISABLED結果、接続・切断を確認する初回起動経路。
- 報告（未検証）: tests/unit/awop-05-08-runner-entrypoint.test.ts:331 — A: rejects a production Task host that omits the Repository Binding publisher。publisher欠落時にエラーを返し、接続前に拒否する境界を確認。
- 報告（未検証）: tests/unit/awop-05-08-runner-entrypoint.test.ts:358 — A: does not invoke the lifecycle callback when transport is not connected。必要なtransport操作が欠けた場合に依存エラーを返し、host callbackを実行しないことを確認。
- 報告（未検証）: tests/unit/awop-05-08-runner-entrypoint.test.ts:385 — A: declares direct startup disabled until the concrete production wire exists。DISABLED、taskReceipt、RELEASE_BLOCKERと理由を検査。src/runtime/main.ts:657-664,814-816,1495-1507,1570-1573で直接起動時に使われるため、実コード上の到達可能性を無視してFとしない。requirements/05-local-runner.md:167の安全側に関連。
- 報告（未検証）: tests/unit/awop-05-08-runner-entrypoint.test.ts:396 — A: availability refresh retries cached reports without overlap and stops with the host。fake timerで初回、失敗後retry、未完了報告の重複防止、解放後再開、終了後停止、disconnectおよび引数を確認。
- 報告（未検証）: tests/unit/awop-05-08-runner-installation-lifecycle.test.ts:123 — A: install rejects invalid product, platform, version and signing metadata before changes。8入力はschemaVersion=2、product=other、version=../invalid、platform=linux、architecture=x64、launchAgentExecutable=bin/other、signed=false、notarized=false。各拒否、登録/解除なし、install rootなしを検査。検証器自体はstubであり実署名・公証検証の証拠ではない。requirements/05-local-runner.md:66,167。
- 報告（未検証）: tests/unit/awop-05-08-runner-installation-lifecycle.test.ts:152 — A: install stages a signed distribution and atomically selects it。installed/PAUSED、CLI link、shell設定、登録version・実行パス、currentの実体を確認。完了後の選択状態を検査するが切替中の原子性そのものや実署名は証明しない。
- 報告（未検証）: tests/unit/awop-05-08-runner-installation-lifecycle.test.ts:194 [cleanupFails=false] — A: initial CLI install stops an uncertain startup before deleting files (cleanup fails: false)。bootstrap応答不明を再現し、current/versionが存在する間の停止、停止成功後の両ファイル削除を検査。
- 報告（未検証）: tests/unit/awop-05-08-runner-installation-lifecycle.test.ts:194 [cleanupFails=true] — A: initial CLI install stops an uncertain startup before deleting files (cleanup fails: true)。停止失敗時に動作中の可能性とcurrent/versionを保持し、その後の停止・再登録による復旧を検査。falseとは異なる故障結果。
- 報告（未検証）: tests/unit/awop-05-08-runner-installation-lifecycle.test.ts:241 — A: App installation defers service startup until registration。AFTER_REGISTRATIONで初期登録せず、明示startで登録し、停止待ちを要求するApp導入経路。requirements/05-local-runner.md:42,66。
- 報告（未検証）: tests/unit/awop-05-08-runner-installation-lifecycle.test.ts:256 — A: App restart never bootstraps when shutdown cannot be confirmed。停止確認失敗ではbootstrapせずcurrentを維持し、後の正常startで復旧することを検査。
- 報告（未検証）: tests/unit/awop-05-08-runner-installation-lifecycle.test.ts:282 — A: install preserves relative distribution symlinks at the installed version。実ファイルと相対symlinkを配布物に作り、導入後のlink文字列と解決先を確認。配布CLIが参照先を維持する利用経路。
- 報告（未検証）: tests/unit/awop-05-08-runner-installation-lifecycle.test.ts:345 — A: update restores old current and state when new LaunchAgent startup fails。migration後の新version起動失敗で旧state/current復元、新version削除、登録解除の記録と実行パスを確認。requirements/05-local-runner.md:68。
- 報告（未検証）: tests/unit/awop-05-08-runner-installation-lifecycle.test.ts:416 — A: installation composition wires migration, target credential deletion, and server revocation。install/update/uninstallの結果、移行引数と永続ファイル、対象credential identity、server revoke回数、host操作を確認。外部serverとcredential storeはstubであり実失効・Keychain操作の証拠ではない。requirements/05-local-runner.md:68-70。
- 報告（未検証）: tests/unit/awop-05-08-runner-installation-lifecycle.test.ts:505 — A: credential removal accepts an already missing target but rejects Keychain access failure。不存在は成功、アクセス拒否と例外は拒否、例外詳細を一般的エラーへ置換することを確認。冪等性と情報漏えい抑制に関係する。
- 報告（未検証）: tests/unit/awop-05-08-runner-installation-lifecycle.test.ts:549 — A: update waits for the Runner socket to close before preserving its configuration。実Unix socketを含む状態で、waitForExit要求時にsocketを閉じ、update成功・設定保持・socket消滅を確認。実LaunchAgentではなくhost stub、実OS socketの境界を含む。待機の順序はstubの動作を通じて検査され、実LaunchAgentの停止保証までは証明しない。
- 報告（未検証）: B/Eは同一入力境界・観測結果・故障を満たす具体的代替を確定できず、DはCI条件が成立しない証拠または無意味なassertionを確認できず、Fは互換性・動的参照を含む廃止の証拠がないため付与しない。Aの一部にもmock回数等のC的assertionが混在するが、ケース全体の主価値で分類。
- 報告（未検証）: 提示された開始時git情報はHEAD短縮形ceec19cで指定baselineと整合するが、完全なcommit IDや監査中の変更は独立確認していない。対象外の既存監査分類は参照していない。

## Follow-up

- Uのadapter入力ケースは、同一入力形式と同じ故障を検出する代替テストを確認してから保持・統合を判断する。
- 原子切替、実署名・公証、実LaunchAgent/Keychainは本テストのstubや完了後assertionでは検証できないため、別途対応する実境界の証拠を確認する。

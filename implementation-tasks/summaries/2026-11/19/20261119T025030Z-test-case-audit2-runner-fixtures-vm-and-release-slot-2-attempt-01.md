# test-case-audit2-runner-fixtures-vm-and-release 実行Summary

- Task: test-case-audit2-runner-fixtures-vm-and-release
- Worker: slot-2
- Attempt: b1ec374e-a483-48ef-9ed9-74a218b3bb99
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-19T02:50:30.786Z

## 実行結果

指定された30宣言をそれぞれ記録した。実行経路と近いテストを照合できたものは判定し、fixtureの異常系とスコープ外の実装に依存するケースは未判定とした。固定コミットのHEADとクリーンな作業ツリーを確認した。実機操作、テスト実行、ファイル変更は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git status --short: HEADは8b19f239580201c5b686fb65d7850c9439cbde6f。未コミット差分なし。
- CASE|tests/integration/awop-12-02-runner-fixture.test.ts|20|残す|明示的なtest-only有効化や状態検証が壊れるとfixtureを誤用し、入力例外を外へ出す可能性がある。fixtureの安全な利用を検査する。|tests/fixtures/awop-12-02-runner/index.ts:760、tests/integration/awop-12-02-runner-fixture.test.ts:20: 静的照合
- CASE|tests/integration/awop-12-02-runner-fixture.test.ts|43|未判定|上書きされたprobeやcleanupの例外を安全に分類する試験。通常の利用経路ではメソッドを差し替える必要性を確認できず、この防御を維持すべきfixture契約も不足している。|tests/fixtures/awop-12-02-runner/index.ts:971、tests/integration/awop-12-02-runner-fixture.test.ts:43: 静的照合
- CASE|tests/integration/awop-12-02-runner-fixture.test.ts|80|未判定|初期化直後にadapterを外部からdisposeした状態での分類を検査する。通常利用でこの順序が起きる根拠と、削除時に必要な代替の有無が不足している。|tests/fixtures/awop-12-02-runner/index.ts:864、tests/integration/awop-12-02-runner-fixture.test.ts:80: 静的照合
- CASE|tests/integration/awop-12-02-runner-fixture.test.ts|98|未判定|差し替えたobserveが再入してcleanupとprobeを実行する場合、外側のエラー分類を検査する。実際のfixture利用で再入する条件が確認できない。|tests/fixtures/awop-12-02-runner/index.ts:921、tests/integration/awop-12-02-runner-fixture.test.ts:98: 静的照合
- CASE|tests/integration/awop-12-02-runner-fixture.test.ts|121|未判定|observeの差し替えやgetterによるdispose時に、呼び出した関数の分類を検査する。利用側がこれらの変更を行う根拠と必要な防御契約が不足している。|tests/fixtures/awop-12-02-runner/index.ts:971、tests/integration/awop-12-02-runner-fixture.test.ts:121: 静的照合
- CASE|tests/integration/awop-12-02-runner-fixture.test.ts|164|未判定|関数のcallプロパティを差し替えた場合の実呼び出しとcleanupを検査する。利用側で起こる条件と、当該防御が必要なfixture契約が不足している。|tests/fixtures/awop-12-02-runner/index.ts:983、tests/integration/awop-12-02-runner-fixture.test.ts:164: 静的照合
- CASE|tests/integration/awop-12-02-runner-fixture.test.ts|197|残す|cleanup失敗時に一時Worktreeなどのハンドルを失うと、残存物の確認や再試行ができなくなる。成功後にだけ参照を消すことを検査する。|tests/fixtures/awop-12-02-runner/index.ts:927、tests/integration/awop-12-02-runner-fixture.test.ts:212: 静的照合
- CASE|tests/integration/awop-12-02-runner-fixture.test.ts|268|残す|fixtureのbare remote、基準branch、Task Worktreeが意図したGit状態でなければ、それを使う復旧試験が誤った前提で通る。後者は実Worktreeの存在を使うが、構築内容全体は検査しない。|tests/integration/awop-12-02-runner-fixture.test.ts:275、tests/integration/awop-12-05-runner-faults.test.ts:802: 静的照合
- CASE|tests/integration/awop-12-02-runner-fixture.test.ts|304|残す|連続する独立試行で状態や一時ファイルが残ると後続試験に影響する。単一試行の構築検査は二度目の再実行を確認しない。|tests/integration/awop-12-02-runner-fixture.test.ts:304、tests/integration/awop-12-02-runner-fixture.test.ts:268、tests/fixtures/awop-12-02-runner/index.ts:1019: 静的照合
- CASE|tests/unit/awop-05-08-resource-limits-probe.test.ts|13|残す|無効または範囲外の資源ポリシーを許すと実行制限の前提が崩れる。既定値と不正入力の拒否を検査する。|src/security/resource-limit-policy.ts:186、src/runtime/installed-vm-task-boundary.ts:302、spec/requirements/05-local-runner.md:165: 静的照合
- CASE|tests/unit/awop-05-08-resource-limits-probe.test.ts|47|未判定|分類関数の各状態を検査するが、指定されたsrcとテスト内では製品側の呼び出しを確認できなかった。公開契約として維持すべきか、他の許可済み利用先があるかの根拠が不足する。|src/security/resource-limit-policy.ts:258、tests/unit/awop-05-08-resource-limits-probe.test.ts:47: 静的照合
- CASE|tests/unit/awop-05-08-resource-limits-probe.test.ts|70|残す|メモリ超過が終了せず完了した場合や観測がタイムアウトした場合を適用済みと誤分類すると、安全でない受領につながる。実probeはこの分類を使う。|src/security/resource-limit-probe.ts:178、src/security/resource-limit-policy.ts:278、spec/requirements/05-local-runner.md:165: 静的照合
- CASE|tests/unit/awop-05-08-resource-limits-probe.test.ts|99|残す|必要なprobeが欠落または未検証でもenabledと判定されると実行制限のない受領につながる。実probeの受領前レポートが判定を利用する。|src/security/resource-limit-probe.ts:252、src/security/resource-limit-policy.ts:314、spec/requirements/05-local-runner.md:165: 静的照合
- CASE|tests/unit/awop-05-08-resource-limits-probe.test.ts|140|残す|検証済みのpolicyやgateをコピーしただけのオブジェクトが本物として受理されると、実行境界の検証を迂回し得る。Task実行のcapability検査がgate検証を呼ぶ。|src/execution/task-execution-gate-capabilities.ts:126、src/security/resource-limit-gate.ts:95、src/security/resource-limit-policy.ts:231: 静的照合
- CASE|tests/integration/awop-12-05-runner-faults.test.ts|261|残す|claim中にTCP接続が落ちたとき、同じSessionでの再試行と結果送信を確認する。誤って再接続や二重処理をするとSessionや結果の整合性が崩れる。|tests/integration/awop-12-05-runner-faults.test.ts:355、tests/integration/awop-12-05-runner-faults.test.ts:382、src/transport/task-transport-http.ts:868: 静的照合
- CASE|tests/integration/awop-12-05-runner-faults.test.ts|401|残す|TCP/TLS障害後のSession更新、旧Session拒否、Cancel後の受領停止を確認する。claim単体の接続断試験は旧Session失効とCancel整理を検査しない。|tests/integration/awop-12-05-runner-faults.test.ts:683、tests/integration/awop-12-05-runner-faults.test.ts:706、tests/integration/awop-12-05-runner-faults.test.ts:261、spec/requirements/07-conflict-and-gates.md:360: 静的照合
- CASE|tests/integration/awop-12-05-runner-faults.test.ts|764|削除可|TERMを無視する単一process groupへのSIGKILL、終了とgroup消滅の観測は近いunit testが同じ入力と結果を検査し、さらにsignal後の観測phaseも検査する。どちらも子孫を実際に作る試験ではない。|tests/integration/awop-12-05-runner-faults.test.ts:767、tests/unit/awop-05-08-process-group.test.ts:58、tests/unit/awop-05-08-process-group.test.ts:227、src/security/process-group.ts:692: 静的照合
- CASE|tests/integration/awop-12-05-runner-faults.test.ts|802|残す|Cancel後の整理が失敗・再試行される際、実際のローカルGit Worktreeが削除されず破棄対象として残ることを確認する。壊れると利用者の変更を失い得る。|tests/integration/awop-12-05-runner-faults.test.ts:924、tests/integration/awop-12-05-runner-faults.test.ts:949、src/recovery/reconnect-reconcile.ts:118、spec/requirements/07-conflict-and-gates.md:350: 静的照合
- CASE|tests/integration/awop-05-10-c0-distribution-signing.test.ts|39|未判定|合成DMG内容のchecksumと模擬署名・公証成功からREADYになる経路を検査する。呼び出し先distribution/verifier.tsは指定読取範囲外であり、製品経路と近い代替を照合できない。実署名や公証は検査しない。|tests/integration/awop-05-10-c0-distribution-signing.test.ts:22、tests/integration/awop-05-10-c0-distribution-signing.test.ts:72、spec/requirements/13-decisions.md:124: 静的照合
- CASE|tests/integration/awop-05-10-c0-distribution-signing.test.ts|101|残す|unsigned配布物のnested Keychain Bridge配置や検証が壊れると、配布検証またはインストール後のCredential処理が失敗し得る。これは実署名の成功証拠ではない。|tests/integration/awop-05-10-c0-distribution-signing.test.ts:170、tests/integration/awop-05-10-c0-distribution-signing.test.ts:196、packaging/release.ts:1070: 静的照合
- CASE|tests/integration/awop-05-10-c0-distribution-signing.test.ts|222|残す|Team-prefix wildcardで許可された固定Keychain identityをAppとBridgeの合成署名契約として検査する。近いunit testはidentityとentitlementsを検査するが、両署名を含む契約全体を同じ形では検査しない。|tests/integration/awop-05-10-c0-distribution-signing.test.ts:248、tests/unit/awop-05-10-c0-distribution-signing.test.ts:293、packaging/release.ts:458: 静的照合
- CASE|tests/unit/awop-05-11-c6-r10-vm-task-host.test.ts|20|未判定|模擬Hostのstderrから固定phaseだけを診断として抽出し、Host状態解放も検査する。実際のtest-only Host seamにおける診断の受入要件と、近い代替の十分性を確認できていない。|tests/unit/awop-05-11-c6-r10-vm-task-host.test.ts:76、src/security/vm-task-os-boundary.ts:1146: 静的照合
- CASE|tests/unit/awop-05-11-c6-r10-vm-task-host.test.ts|116|残す|模擬HostのWorker eventで不正frameが続いたときに後続を通さない。認証済み識別子との照合が壊れると誤ったWorker結果を伝播し得る。実Guestの認証を測定する試験ではない。|tests/unit/awop-05-11-c6-r10-vm-task-host.test.ts:156、tests/unit/awop-05-11-c6-r10-vm-task-host.test.ts:196、src/security/vm-task-os-boundary.ts:1152、src/execution/task-execution.ts:249: 静的照合
- CASE|tests/unit/awop-05-11-c6-r10-vm-task-host.test.ts|224|残す|Native Hostへのrequestの形式、権限、Worktree条件が不正でもGuest起動前に拒否されることを確認する。壊れると許可外入力を受理し得る。合成restore imageで起動前に止めるため実Guest試験ではない。|tests/unit/awop-05-11-c6-r10-vm-task-host.test.ts:280、tests/unit/awop-05-11-c6-r10-vm-task-host.test.ts:410、tests/unit/awop-05-11-c6-r10-vm-task-host.test.ts:478、native/vm-task-host.swift:1: 静的照合
- CASE|tests/unit/runner-release-entrypoint.test.ts|19|残す|配布AppのInfo.plistからicon指定が失われる、または通常Appとして表示されなくなると初回設定の導線に影響する。配布生成がこのplistを使う。|tests/unit/runner-release-entrypoint.test.ts:19、packaging/release.ts:624、packaging/release.ts:866、spec/requirements/13-decisions.md:118: 静的照合
- CASE|tests/unit/runner-release-entrypoint.test.ts|32|残す|profileに通常含まれるdateとdataが混在しても有効期限と署名identityを読み取れる必要がある。読み取り失敗は署名準備を止める。合成plistであり実profileや署名の検証ではない。|tests/unit/runner-release-entrypoint.test.ts:32、packaging/release.ts:387、packaging/release.ts:1496: 静的照合
- CASE|tests/unit/runner-release-entrypoint.test.ts|72|残す|旧配置のmain.jsだけを含む配布物を受理すると、Native Hostが現行entrypointを見つけられず起動できない。検証器が現行パスの実ファイルを要求する。|tests/unit/runner-release-entrypoint.test.ts:92、packaging/release.ts:1079、native/runner-host.swift:34: 静的照合
- CASE|tests/integration/awop-05-11-c6-r10-vm-task-boundary.test.ts|369|残す|Ingressとtest-only Host seamの組合せで正常終了、停止未確認、境界不在、binding不一致などを検査する。release blockerが成功扱いになると安全停止を誤認する。合成Port部分は実Guest実行の証拠ではない。|tests/integration/awop-05-11-c6-r10-vm-task-boundary.test.ts:523、tests/integration/awop-05-11-c6-r10-vm-task-boundary.test.ts:607、tests/integration/awop-05-11-c6-r10-vm-task-boundary.test.ts:661、src/security/vm-task-os-boundary.ts:1288: 静的照合
- CASE|tests/unit/runner-system-certificate-trust.test.ts|11|統合後削除可|Native HostがNodeのentrypointより前にsystem CA指定を渡し、引数を保持することは通信とCLI起動に必要。近いPATHとsymlinkのテストも同じHostを実行し同じ引数順を検査するが、空白を含む引数の転送は未検査なので、それを追加後に統合できる。証明書の実信頼判定はどちらも測定しない。|tests/unit/runner-system-certificate-trust.test.ts:59、tests/integration/runner-native-cli-path.test.ts:26、native/runner-host.swift:50: 静的照合
- CASE|tests/integration/runner-native-cli-path.test.ts|7|残す|PATHまたは相対パスと連鎖symlinkから起動したとき、実bundleを解決できなければCLIは別ディレクトリから起動できない。system CA試験は直接パス起動であり、この解決経路を検査しない。|tests/integration/runner-native-cli-path.test.ts:19、tests/integration/runner-native-cli-path.test.ts:24、tests/unit/runner-system-certificate-trust.test.ts:60、native/runner-host.swift:13: 静的照合

## Findings

- 報告（未検証）: 全30宣言のうち22件を残す、1件を削除可、1件を統合後削除可、6件を未判定とした。
- 報告（未検証）: 署名、公証、実Guest、system CAの実信頼判定について、合成入力や引数観測を実測成功として扱っていない。
- 報告（未検証）: package.json:15とpackage.json:23、および.github/workflows/ci.yml:73はunitとintegrationの実行経路を分けている。今回どちらも実行していない。

## Follow-up

- 未判定のfixture異常系について、外部からのメソッド差し替え・再入を保護対象とするfixture契約と実利用条件を提示する。
- distribution/verifier.tsおよび対応する近傍テストを読取範囲に追加し、publication READY判定の製品経路と代替を照合する。
- classifyLimitProbeの公開契約と、指定範囲外を含む許可済み利用先の有無を確認する。

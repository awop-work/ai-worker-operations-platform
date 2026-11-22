# test-case-audit2-runner-immediate-deletion-01 実行Summary

- Task: test-case-audit2-runner-immediate-deletion-01
- Worker: slot-2
- Attempt: c411205e-abb2-4310-a095-9ebf3aa6c6f9
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-19T05:18:29.551Z

## 実行結果

固定コミットが指定値と一致すること、前回台帳、対象宣言、関連する一部の実装・近接テスト・CI入口を読み取りで確認した。29宣言を報告したが、実装経路または固定代替の照合が不足するものは未判定とした。削除可能と断定できる宣言は確認できていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git status --short; git rev-parse 8b19f239580201c5b686fb65d7850c9439cbde6f: HEADは指定コミットと一致し、statusに変更は表示されなかった。
- 静的照合: 前回台帳と対象宣言を確認。package.json:22-23および.github/workflows/ci.yml:76,87でUnitとIntegrationの実行入口を確認。テスト、DB、実機操作、外部接続は実行していない。
- CASE|tests/finalizer/git-finalizer.test.ts|222|未判定|不正依存の各メソッドと後続getterの未読取を検査する。実際のfactory組立と固定代替で保持すべき観測を照合し切れていない|tests/finalizer/git-finalizer.test.ts:222; src/runtime/remote-cancel-production-host.ts:1370: 前回台帳の移設条件は確認済み。
- CASE|tests/integration/awop-05-10-c1-macos-credential-host.test.ts|92|未判定|選択identityを署名・検証へ渡すソース形状を検査する。実際の署名境界で同じ引数を観測する固定代替を確認できていない|tests/integration/awop-05-10-c1-macos-credential-host.test.ts:92; tests/fixtures/awop-05-10-c1-macos-credential-host/index.ts:982: 静的照合のみ。
- CASE|tests/integration/awop-05-10-c1-macos-credential-host.test.ts|119|未判定|固定Probe環境とcodesign環境の分離をソース文字列で検査する。実行時の環境分離を同じ入口で観測する代替は未確認|tests/integration/awop-05-10-c1-macos-credential-host.test.ts:119; tests/fixtures/awop-05-10-c1-macos-credential-host/index.ts:1010: 静的照合のみ。
- CASE|tests/integration/awop-05-10-c1-macos-credential-host.test.ts|153|未判定|Hostとhelperの権限・Keychain操作・所有マーカーに関する静的検査を含む。署名済み権限とcleanupの実効観測の代替を確認できていない|tests/integration/awop-05-10-c1-macos-credential-host.test.ts:153; tests/integration/awop-05-10-c1-macos-credential-host.test.ts:377: 静的照合のみ。
- CASE|tests/integration/awop-05-10-c1-macos-installation.test.ts|120|残す|移行失敗と起動失敗の双方で旧current・状態・versionの保持、後片付けと安全停止をfixture結果から検査する。直接実装の346は起動失敗を扱うが両入力と同じ結果投影を代替しない|tests/integration/awop-05-10-c1-macos-installation.test.ts:120; tests/unit/awop-05-08-runner-installation-lifecycle.test.ts:346: 前回台帳の移設条件を現状では満たしていない。
- CASE|tests/integration/awop-05-10-c1-macos-installation.test.ts|159|残す|自己取消が未確認でもfixtureの登録状態やCredentialを保持し、成功扱いしない観測がある。実App側の保持だけではfixtureの失敗投影を代替しない|tests/integration/awop-05-10-c1-macos-installation.test.ts:159; tests/unit/runner-app-uninstall.test.ts:254; spec/requirements/05-local-runner.md:70: 現行の別入口だけでは同じ観測を確認できない。
- CASE|tests/integration/awop-05-10-c1-macos-installation.test.ts|254|残す|bootstrap応答消失後、所有確認済みならbootoutを一度行いcleanupする。292と387は所有未確認であり、この成功側を代替しない|tests/integration/awop-05-10-c1-macos-installation.test.ts:254,292,387; tests/fixtures/awop-05-10-c1-macos-installation/index.ts:864: 同時削除候補を代替として数えられない。
- CASE|tests/integration/awop-05-10-c1-macos-installation.test.ts|292|残す|応答消失後に所有を確認できない場合、bootoutを実行せずAttemptと不確定状態を保持する。254の所有確認済み入力とは分岐が異なる|tests/integration/awop-05-10-c1-macos-installation.test.ts:254,292; tests/fixtures/awop-05-10-c1-macos-installation/index.ts:968: 同時削除候補を代替として数えられない。
- CASE|tests/integration/awop-05-10-c1-macos-installation.test.ts|387|残す|SystemLaunchctl相当のtimeoutを不確定と分類し、bootoutせずAttemptを保持する。292は合成の所有未確認でありtimeout変換を通らない|tests/integration/awop-05-10-c1-macos-installation.test.ts:292,387; tests/fixtures/awop-05-10-c1-macos-installation/index.ts:1182: 同時削除候補を代替として数えられない。
- CASE|tests/integration/awop-05-10-c1-realtime-runner.test.ts|167|残す|配布物未指定を生成時に拒否する。176は存在しないパス、非test起動、URLを試すため未指定分岐を代替しない|tests/integration/awop-05-10-c1-realtime-runner.test.ts:167,176; tests/fixtures/awop-05-10-c1-realtime-runner/index.ts:272: 追加入力なしの現状では観測が失われる。
- CASE|tests/integration/awop-05-10-c1-realtime-runner.test.ts|176|残す|存在しない配布物、testOnlyなし、URL指定をそれぞれ拒否し、初期化を進めない。167は未指定だけを検査する|tests/integration/awop-05-10-c1-realtime-runner.test.ts:167,176; tests/fixtures/awop-05-10-c1-realtime-runner/index.ts:283: 同時削除候補を代替として数えられない。
- CASE|tests/integration/awop-05-10-c1-realtime-runner.test.ts|212|未判定|実際には未初期化probeの拒否と空cleanupを検査し、題名にあるcleanup未確認は発生させていない。この空cleanup観測が他の固定ケースで既に満たされるか未確認|tests/integration/awop-05-10-c1-realtime-runner.test.ts:176,212; tests/fixtures/awop-05-10-c1-realtime-runner/index.ts:1098: 題名だけを根拠に削除可とは判定しない。
- CASE|tests/integration/awop-05-10-c1-runtime-adapter.test.ts|127|未判定|明示test起動の欠落、配布物不在、型不正、余分なfield、fixture ID不正を検査する。49の既存入力と実装経路を全て比較できていない|tests/integration/awop-05-10-c1-runtime-adapter.test.ts:49,127; tests/fixtures/awop-05-10-c1-runtime/index.ts:720: 固定代替の不足を確認し切れていない。
- CASE|tests/integration/awop-05-11-c6-macos-task-boundary.test.ts|133|未判定|Host権限、Driver準備、停止後cleanupなどを静的に検査する。署名済みHostの実効権限とWorktree受渡しを既存ケースが同等に観測するか未確認|tests/integration/awop-05-11-c6-macos-task-boundary.test.ts:133,180,594; tests/fixtures/awop-05-11-c6-macos-task-boundary/synthetic-worktree-driver.ts:245: 静的検査の有効性と代替を判断する証拠が不足。
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|1008|未判定|Guest bootとconsoleの両信号が未測定のとき、両値と失敗理由を維持する。834・867の全入力と投影実装を照合し切れていない|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts:834,867,1008; tests/fixtures/awop-05-11-c6-vm-task-boundary/index.ts:200: 両信号欠落を既存の固定代替が保持するか未確認。
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|2187|残す|socketのみの境界などの静的検査に加えplistとshellの構文検査を実行する。削除すると少なくともこの入口での構文検査が失われ、代替実行条件の確認が必要|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts:2187; package.json:10; .github/workflows/ci.yml:87: 構文検査の移設または同等入口の確認が必要。
- CASE|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts|2245|未判定|LaunchDaemon、Agent、mount、終了経路のソースを静的に照合する。構文検査と実効的な起動・停止観測を既存入口が全て保持するか未確認|tests/integration/awop-05-11-c6-vm-task-boundary.test.ts:2245,2377; tests/fixtures/awop-05-11-c6-vm-task-boundary/index.ts:248: 実行条件と代替の確認が不足。
- CASE|tests/transport/finalizer-transport.test.ts|205|未判定|execute等が投げる通常Error、偽装Error、getterやProxyを安全なエラーへ正規化しmarkしない。現行製品入口で必要な通常失敗の同等代替と到達可能性を照合し切れていない|tests/transport/finalizer-transport.test.ts:205; src/transport/finalizer-transport.ts:158; src/runtime/finalizer-production-loop.ts:119: 同じ秘密値を含む失敗入力での固定代替は未確認。
- CASE|tests/transport/finalizer-transport.test.ts|401|未判定|非同期execute中のsender選択とsend後markを検査する。実Journalの別Integrationは二度の配送時に未通知を確認するが、同一入口と全ての有効な観測の同等性を確認し切れていない|tests/transport/finalizer-transport.test.ts:401; src/transport/finalizer-transport.ts:207; tests/integration/awop-09-19-c11-finalizer-production-session.test.ts:310,402: 固定代替の入口と完了後markの照合が不足。
- CASE|tests/unit/awop-05-02-cli.test.ts|186|残す|Pairing拒否を偽装するcodeを持つ例外でも一般失敗と安全なstderrを返す。164は通常Errorであり、例外属性の誤分類を検出しない|tests/unit/awop-05-02-cli.test.ts:164,186; src/runtime/cli.ts:811: 別入力の追加なしでは偽装例外の観測が失われる。
- CASE|tests/unit/awop-05-02-cli.test.ts|199|未判定|入力はbinding欠落に加えてstatusも不正である。339は不正statusを検査するため、欠落固有の観測がこの宣言で実際に成立するか実装の検証順を確認できていない|tests/unit/awop-05-02-cli.test.ts:199,339; src/runtime/cli.ts:811: 同じ入力条件での比較と検証順が未確認。
- CASE|tests/unit/awop-05-03-credential-contract.test.ts|122|未判定|30日より1ms短い有効期限の拒否とpolicy値を検査する。TTL負ケースおよび7日更新・再認証の既存代替を全て確認できていない|tests/unit/awop-05-03-credential-contract.test.ts:122; src/credentials/credential-contract.ts:19,355; src/credentials/credential-validation.ts:246: policy定数の実利用と既存負ケースの全照合が不足。
- CASE|tests/unit/awop-05-03-keychain-store.test.ts|185|残す|既存itemへの再保存失敗を成功扱いせず、save以外の上書き操作を送らない。161は正常save/getのみで重複失敗を代替しない|tests/unit/awop-05-03-keychain-store.test.ts:161,185; native/keychain-bridge.swift:155: fake内の値だけではなく失敗結果と要求列に固有の観測がある。
- CASE|tests/unit/awop-05-03-keychain-store.test.ts|238|残す|update失敗を成功扱いせず、deleteを使うfallbackを送らない。204は単一updateの成功であり失敗時の誤動作を検出しない|tests/unit/awop-05-03-keychain-store.test.ts:204,238; src/credentials/keychain-credential-store.ts:199: 失敗入力と要求列を追加するまで現状の代替は不足。
- CASE|tests/unit/awop-05-03-keychain-store.test.ts|288|残す|cleanup失敗を成功扱いしないことを検査する。259のdelete成功およびアクセス拒否とはcleanup失敗の条件が異なる|tests/unit/awop-05-03-keychain-store.test.ts:259,288; src/credentials/keychain-credential-store.ts:199: 同じ失敗条件の固定代替は確認できていない。
- CASE|tests/unit/awop-05-04-launchagent.test.ts|147|残す|旧plistのassociation欠落から期待するassociationとlabelを復元する。237は旧plistの更新・解除を試すが、旧plistの解析結果の両値を直接検査しない|tests/unit/awop-05-04-launchagent.test.ts:147,237; src/installation/launch-agent-plist.ts:168: 既存更新テストへの観測追加なしでは解析結果の差分が失われる。
- CASE|tests/unit/awop-05-05-execution-slots-queue.test.ts|386|残す|既定値がfactoryに適用されることを検査する。336は並列数2を明示注入するため、既定設定が無視される故障を検出しない。なお既定定数自体が2かどうかはこの等価assertionだけでは保証しない|tests/unit/awop-05-05-execution-slots-queue.test.ts:336,386; src/execution/execution-slots-queue.ts:401; spec/requirements/05-local-runner.md:88: 既定入力での検査を別ケースへ追加するまでは残す。
- CASE|tests/unit/awop-05-05-transport-session/rotation-recovery.test.ts|233|残す|Credential欠落やREVOKED応答でhandle・phaseを保持し、Resolveを一度送信してRESOLVEDにする。159はCredentialありのCURRENT応答で、これらの入力を代替しない|tests/unit/awop-05-05-transport-session/rotation-recovery.test.ts:159,233; src/transport/transport-session-authority.ts:663: 期限評価はこのケース自体では検査していない。
- CASE|tests/unit/awop-05-06-crash-recovery-faults.test.ts|246|残す|明示的な副作用拒否後にUNKNOWNを保存し、再作成したJournalで再受信しても副作用を再実行しない。近接workflowケースはUNKNOWNを確認するが再受信時のeffect回数を検査しない|tests/unit/awop-05-06-crash-recovery-faults.test.ts:246; tests/unit/awop-05-06-idempotent-receive-replay.test.ts:69; src/journal/operation-journal.ts:402; spec/requirements/09-interface-and-artifacts.md:117: 再受信と実行回数の観測を追加するまで代替不足。

## Findings

- 報告（未検証）: 現時点で17宣言を残すと判定し、12宣言を未判定とした。未判定には、静的検査そのものの必要性と、実効観測への移行が未実施か既存代替で足りるかの確認不足を含む。
- 報告（未検証）: Integrationの対象はCIのIntegration入口に含まれるが、個別の実機ゲート付きケースについては起動条件と通常CIでの実行状況を全て照合していない。

## Follow-up

- 未判定12宣言について、対象実装の実行経路、近接する固定代替の本体、および条件付きIntegrationの実行条件を照合する。

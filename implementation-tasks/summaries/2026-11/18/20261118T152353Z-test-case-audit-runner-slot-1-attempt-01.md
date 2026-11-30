# test-case-audit-runner 実行Summary

- Task: test-case-audit-runner
- Worker: slot-1
- Attempt: bbda3332-d61c-4205-8e4a-7ba95d67a155
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-18T15:23:53.585Z

## 実行結果

固定 main 8b19f239580201c5b686fb65d7850c9439cbde6f と作業ツリーに未コミット差分がないことを確認し、18ケースを判定した。内訳は残す16、統合後削除可1、保留1、無条件で削除可0。テスト全体と初回Aファイルの網羅監査は未完了。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git status --short: HEADは指定コミットと一致し、statusの出力は空。
- 対象テスト、package.json、CI設定、requirements/05-local-runner.md、test-retention-decisions.mdの読み取り: 静的監査のみ。テスト実行やファイル変更は行っていない。

## Findings

- 報告（未検証）: 【残す】tests/unit/awop-05-05-heartbeat-lease.test.ts:155「sends Heartbeat and Lease every 10 seconds without consuming a heavy execution slot」: 期限前送信、更新の欠落、Lease停止後の更新継続、停止時のタイマー残存を検出する。要件05の10秒更新に関係する。ただしケース名のheavy slot不使用は、このassertionだけでは独立に証明できない。
- 報告（未検証）: 【保留】tests/unit/awop-05-05-heartbeat-lease.test.ts:187「an early timer callback is rescheduled at the clock boundary」: 早すぎるコールバックをFake時計で発生させ、早期送信を防ぎ再予約することを確認する。通常のNodeタイマーや他の時計抽象でこの状態が実際に起きるか、独立した安全網があるか未確認のため削除可とは断定しない。
- 報告（未検証）: 【残す】tests/unit/awop-05-05-heartbeat-lease.test.ts:202「a delayed Heartbeat send never overlaps and skips missed deadlines」: 未完了送信と次の送信の重複や遅延後の連続送信を検出する。:155の即時完了ケースでは非同期境界を観測しない。
- 報告（未検証）: 【残す】tests/unit/awop-05-05-heartbeat-lease.test.ts:227「Session promotion clears the old Lease timer and requires an explicit Lease for the new Session」: Session切替後に古いLeaseを更新し続ける変更、新Sessionを明示せず更新する変更を検出する。時刻が同じでもIdentity境界が異なる。
- 報告（未検証）: 【残す】tests/unit/awop-05-05-heartbeat-lease.test.ts:256「keeps the Lease through 10-50 seconds of renewal failures and loses it at 60 seconds」: 早すぎる失効または60秒継続失敗時の失効漏れを検出する。要件05 §8.2の停止開始条件に対応するが、このケース単独では実プロセス停止を証明しない。
- 報告（未検証）: 【残す】tests/unit/awop-05-05-heartbeat-lease.test.ts:286「a successful renewal resets the continuous failure window」: 一度成功した後も過去の失敗時間を累積し、実行を早期に失効させる変更を検出する。:256の連続失敗とは状態遷移が異なる。
- 報告（未検証）: 【残す】tests/unit/awop-05-05-heartbeat-lease.test.ts:323「rejects malformed Lease identity before scheduling it」: 空のExecution IDでLeaseが有効化される変更を検出する。:227の正常なSession切替では不正Identityを渡さない。
- 報告（未検証）: 【残す】tests/unit/awop-05-10-r6-c3-runner-installation-cli.test.ts:39「install accepts only one explicit distribution directory」: 未指定、余分な引数などを受け入れるCLI解析の変更を検出する。実配布物の署名検証とは別の入力境界。
- 報告（未検証）: 【残す】tests/unit/awop-05-10-r6-c3-runner-installation-cli.test.ts:56「install prints only the successful lifecycle result and fails closed」: install呼出し、成功結果、パスを含まない出力、矛盾した結果の拒否を確認する。実署名やインストール自体はFake操作のため確認しない。
- 報告（未検証）: 【残す】tests/unit/awop-05-10-r6-c3-runner-installation-cli.test.ts:103「clean unregistered status exits normally without Keychain or network access」: 未登録状態のstatusが登録APIやKeychainへ触れる変更を検出する。Fake呼出し数による境界確認であり、実Keychain試験の代替ではない。
- 報告（未検証）: 【残す】tests/unit/awop-05-10-r6-c3-runner-installation-cli.test.ts:138「unregistered service startup reports it did not start」: 未登録なのに起動成功を返す変更や、案内の欠落、特定のローカルパス出力を検出する。CLI関数を通じた失敗表示とservice起動判定を接続する。
- 報告（未検証）: 【残す】tests/unit/awop-05-10-r6-c3-runner-installation-cli.test.ts:153「service command masks unexpected startup errors and safely reports configuration errors」: 予期しない例外詳細の露出と、設定エラーを利用者に区別して示せなくなる変更を検出する。:186は敵対的Proxyを扱う別の境界。
- 報告（未検証）: 【統合後削除可】tests/unit/awop-05-10-r6-c3-runner-installation-cli.test.ts:171「install rejects each invalid lifecycle result field independently」: status不正は:56でも拒否するが、version、previousVersion、availability、余分なフィールドは独立に検証している。これら4種類の拒否と出力assertionを:56へ移し、同じ通常Unit Gateで実行されることを確認した後に本ケースを削除できる。現状のまま削除すると不正結果を成功表示する故障の検出範囲が減る。
- 報告（未検証）: 【残す】tests/unit/awop-05-10-r6-c3-runner-installation-cli.test.ts:186「startup exception handling does not inspect or expose unknown details」: 例外のProxy trapを評価して二次例外や秘密の露出を起こす変更を検出する。:153の通常Errorでは同じ副作用を検出できない。
- 報告（未検証）: 【残す】tests/unit/runner-onboarding-start-button.test.ts:48「Native start rejects duplicate clicks and Return, then recovers after either outcome」: 実SwiftのStartActionとAppKit actionを使い、処理中の重複操作によるCLI二重起動と成功・失敗後の操作不能を検出する。子CLIはfixtureであり、配布済みApp全体の操作を証明するものではない。Darwin以外ではskip。
- 報告（未検証）: 【残す】tests/unit/runner-help-output.test.ts:6「help succeeds in a fresh process without loading SQLite or emitting warnings」: 新規Nodeプロセスでhelpが失敗する、stderrに警告を出す、見出しが欠落する変更を検出する。出力生成関数のUnitだけでは起動時警告を検出しない。
- 報告（未検証）: 【残す】tests/unit/task-worktree-observation-fake.test.ts:9「fake observation preserves missing deleted and rename paths but rejects missing copy sources」: Git runnerの返す削除・rename・copy状態とhash失敗に対する製品側の分類・digest処理を検証する。Fake自身だけの自己検証ではない。実Gitの状態生成やOS境界は別途必要。
- 報告（未検証）: 【残す】tests/unit/task-worktree-observation-fake.test.ts:59「observation validates descriptors before reading checkpoint fields」: 不正checkpointやaccessorの評価によりGit呼出しやgetter副作用が発生する変更を検出する。実Git正常系では敵対的入力の評価順を検出しない。
- 報告（未検証）: Gate差: package.jsonではnpm testがUnit等を収集し、Integrationは別コマンド。CIはUnitとIntegrationを別段階で実行し、配布bundle・verifyも別段階にある。Swift UI harness、実Git、実プロセス、署名・notarizationは同じ安全網として扱えない。

## Follow-up

- 未調査: 残るrunnerテスト全体、とくに初回Aファイル、他のFake時計、Swift UI harness、App配布／CLI、実Git、実プロセス、認可、Lease、Journal、利用者操作のケース単位比較。全ケース数および監査全体の削除候補総数は未確定。
- 保留の早期タイマーケースについて、時計portの実装契約と他の独立テストを確認する。
- 統合候補について、移設後に各不正フィールドを同じUnit Gateで実行できることを確認する。

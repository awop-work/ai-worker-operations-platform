# port-runner-standalone-owners 実行Summary

- Task: port-runner-standalone-owners
- Worker: slot-3
- Attempt: ec5ea4a6-c21b-4763-9e68-213c80bccc66
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-30T14:02:52.729Z

## 実行結果

旧84ab9b8の8モジュールについて公開機能と主な利用箇所を確認した。Rust f25d5bcには関連する実装があるが、機能・試験の全数対応と製品経路への接続は確認しきれていないため、移植完了の判定はできない。

## 変更Path

- なし

## 検証

- git ls-tree / git grep / git show at 84ab9b8 and f25d5bc: 指定範囲内を読み取りで調査。テストは実行していない。Gitは一時キャッシュを作成できない警告を出したが、調査コマンドは結果を返した。

## Findings

- 報告（未検証）: runner-availability: 旧src/execution/runner-availability.tsは状態・版定数、コマンドと表示メタデータのパーサー、初期PAUSED、起動時リセット、受信可否、版付きコマンド適用を公開する。直接利用はtests/fixtures/awop-05-10-c1-realtime-runner/index.tsとtests/fixtures/awop-05-10-c1-runtime/index.tsで確認し、src内の利用は確認できなかった。別の製品機能であるsrc/runtime/runner-availability-sync.tsと混同しない。Rust crates/awop-runner/src/availability.rsには実際の同期と受信ゲートがあるが、この旧fixture用状態機械の全機能との同等性は未確認。
- 報告（未検証）: runner-task-ingress-contract: 旧src/execution/runner-task-ingress-contract.tsは入力解決、Journal、checkpoint、finalizer、transport、実行・操作identity等の型宣言を公開し、実行可能な関数はない。src/execution/runner-task-ingress.ts、runner-finalizer-ingress.ts、runner-task-ingress-durable.ts、runner-task-ingress-parsing.ts等が型を利用し、tests/integration/awop-04-13-host-checkpoint.test.ts等も参照する。Rust crates/awop-runner/src/execution/ingress.rsに実行経路とidentity・Journal処理はあるが、各型・portの全対応は未確認。
- 報告（未検証）: git-operation-reconcile-support: 旧src/repository/git-operation-reconcile-support.tsは観測状態・結果・port型に加え、request、observation、session ID、保存済み結果等の検証関数を公開する実行コード。旧src/repository/git-operation-reconcile.tsとgit-operation-report.tsが利用し、同経路のunitとintegration試験はtests/unit/awop-09-02-git-notification-reconcile.test.tsとtests/integration/awop-09-02-git-notification-reconcile.test.tsにある。Rust crates/awop-runner/src/recovery/reconnect.rsは未確認の外部操作で待機するが、個々のパーサーと検証の対応は未確認。
- 報告（未検証）: git-operation-reconcile: 旧src/repository/git-operation-reconcile.tsの公開factoryは通知済み結果を扱い、未通知操作を観測し、未確認・不一致時に再開を抑止し、確認済み結果をJournalとreportに渡す。src/recovery/reconnect-reconcile.tsは注入されたreconcilerを利用し、旧integration試験は明示的に注入する。製品側でこのfactoryが構成されるかは未確認。Rust crates/awop-runner/src/recovery/reconnect.rs:23と:236にはGIT_EXTERNALと未確認時の待機があるが、旧観測・結果保存・通知再送の一連の対応は未確認。
- 報告（未検証）: git-operation-report: 旧src/repository/git-operation-report.tsはcreateGitOperationTransportReporterを公開し、旧reconcilerから構成される。旧unit試験はreporterを直接、integration試験はreconciler経由で検証する。Rustの対象クレート内でgit_operation_report等の名前は検索上見つからず、同名機能の不在や互換性を確定するには別名の送信経路も精査する必要がある。
- 報告（未検証）: health: 旧src/runtime/health.ts:8のcreateLocalRunnerHealthはCONTROL_SERVER_URLを検証してlocal-runnerのhealth reportを返す。直接利用として確認できたのはtests/unit/awop-05-11-c2-runtime-configuration.test.ts:66のみで、旧src内の呼び出しは確認できなかった。Rust側の同等機能は未確認。
- 報告（未検証）: provider-permission: 旧src/security/provider-permission.tsは許可・拒否の定数と型、入力とpolicy snapshotを検証するgate factory、許可判定とassertを公開する。旧src/execution/task-execution-provider-permission-input.tsとtask-execution-gate-preparation.tsはgate型と注入されたgateを利用し、revocation経路にも渡す。factoryの直接利用はtests/unit/awop-05-08-runner-boundary-composition.test.tsで確認したが、製品構成での生成・注入は未確認。Rust crates/awop-runner/src/execution/ingress.rs:234,374はenvelopeのdigest互換を扱い、runtime/installed_vm_task.rs:184はenvelopeを拒否する条件を含む。旧gateのpolicy判定・取消監視の同等実装は確認できていない。
- 報告（未検証）: transport-session-protocol-compatibility: 旧src/transport/transport-session-protocol-compatibility.ts:7はローカルとProtocolのRunnerSession型の双方向代入可能性を検査する型だけをexportし、runtime機能はない。直接利用箇所は検索上確認できず、型検査対象に含まれる場合の静的検査である。Rust crates/awop-runner/src/transport/session.rs:13-16にはsession IDとrestore generationがあるが、同等の契約適合検査の有無は未確認。

## Follow-up

- 旧8モジュールの全exportと間接利用・関連試験を列挙し、Rustの対応関数と製品構成まで個別に追跡する。
- 特にGit通知喪失後の観測・Journal保存・report送信、provider permissionの判定と取消、型互換検査について、関連するRust試験と実行経路を照合する。

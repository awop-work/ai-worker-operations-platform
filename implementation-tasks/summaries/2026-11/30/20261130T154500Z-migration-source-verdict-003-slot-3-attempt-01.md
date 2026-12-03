# migration-source-verdict-003 実行Summary

- Task: migration-source-verdict-003
- Worker: slot-3
- Attempt: 66cd2912-4cfa-48e8-aa37-43a9b72708ec
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-30T15:45:00.285Z

## 実行結果

固定コミット 84ab9b8 と f25d5bc のソースを比較し、15ファイルすべてについて対応候補と未確認の分岐を記録した。rotation authority の操作IDと状態記録には具体的な差がある。一部の失敗時副作用と呼出経路の照合が未完了のため、全機能の移植判定は保留する。

## 変更Path

- なし

## 検証

- git cat-file / git show / git grep: 両固定コミットを確認し、指定範囲のソースを読み取り比較した。テストや製品コードは実行していない。

## Findings

- 報告（未検証）: 1 | 保留 | 旧:src/credentials/credential-contract.ts:13 | 配布:crates/awop-runner/src/identity/credential.rs:15、:25、:81、crates/awop-runner/src/identity/credential_lifecycle.rs:4 | Keychain service、binding、credential形式、30日TTL・7日更新窓の対応候補を確認。account identity、access policy、入力拒否の全分岐について旧実装との照合が必要。
- 報告（未検証）: 2 | 保留 | 旧:src/credentials/credential-lifecycle-contract.ts:57 | 配布:crates/awop-runner/src/identity/credential_rotation.rs:29、:79、crates/awop-runner/src/runtime.rs:173、:838 | inspect、replacement検証、finalize、abort、resolveのauthority契約と通常runtimeの構成を確認。操作許可と再認証コールバックを含む契約全体の等価性には各呼出経路の照合が必要。
- 報告（未検証）: 3 | 対応確認 | 旧:src/credentials/credential-lifecycle-state.ts:18 | 配布:crates/awop-runner/src/identity/credential_lifecycle.rs:78、:88、:97、:116、:123 | 初期PAUSED、理由の保持、一時的失敗とpending rotationを考慮した再認証要求、AVAILABLEへの遷移と判定を対応する状態実装で確認。
- 報告（未検証）: 4 | 保留 | 旧:src/credentials/credential-lifecycle.ts:183、:421、:800、:994 | 配布:crates/awop-runner/src/identity/credential_rotation.rs:111、:133、crates/awop-runner/src/identity/credential_reauthentication.rs:24、crates/awop-runner/src/runtime.rs:838 | inspect、更新、再認証およびpending rotation復旧の実装と通常runtimeでの構成を確認。保存失敗後のabort、finalize応答喪失、再認証rollback失敗の各副作用の個別照合が必要。
- 報告（未検証）: 5 | 保留 | 旧:src/credentials/credential-rotation.ts:13、:21、:34 | 配布:crates/awop-runner/src/identity/credential_rotation.rs:22、:56、:62 | pending rotationのphaseと次操作を保持するRust側構造を確認。旧データや復旧時の全遷移に相当するかは、生成・更新・消費箇所の照合が必要。
- 報告（未検証）: 6 | 保留 | 旧:src/credentials/credential-store.ts:16 | 配布:crates/awop-runner/src/identity/credential.rs:248、crates/awop-runner/src/runtime.rs:149 | store読取とcredential取得の通常runtime呼出を確認。旧版の例外、not-found、壊れた値の理由コードへの変換が各分岐で一致するか確認が必要。
- 報告（未検証）: 7 | 保留 | 旧:src/credentials/credential-validation.ts:33、:91、:185 | 配布:crates/awop-runner/src/identity/credential_lifecycle.rs:155、crates/awop-runner/src/identity/credential_rotation.rs:615、crates/awop-runner/src/transport/production.rs:606 | metadataとauthority decisionの検証候補を確認。handleとcredentialの一致拒否、phaseとhandleの片方欠落、時刻異常時の判定と副作用の照合が必要。
- 報告（未検証）: 8 | 保留 | 旧:src/credentials/keychain-credential-store.ts:123、:129、:147 | 配布:crates/awop-runner/src/identity/credential.rs:107、:230、:252、crates/awop-runner/src/runtime.rs:154 | bindingに基づくKeychainのsave、get、update、deleteとnative bridge、通常runtimeからのgetを確認。bridgeの不正応答、access-denied、identity不一致の全変換およびnative側policyの照合が必要。
- 報告（未検証）: 9 | 保留 | 旧:src/credentials/runner-registration-state.ts:112、:170、:211 | 配布:crates/awop-runner/src/identity/registration.rs:33、:78、:110、:120、:125、crates/awop-runner/src/runtime.rs:823 | 登録状態の検証、再認証時の更新、load・save・clearと通常runtimeでのロードを確認。旧データ形式、atomic保存と破損・失敗時の副作用の照合が必要。
- 報告（未検証）: 10 | 保留 | 旧:src/runtime/runner-availability-sync.ts:99、:115、:142 | 配布:crates/awop-runner/src/availability/installed.rs:44、:76、:79、crates/awop-runner/src/runtime.rs:288、crates/awop-runner/src/transport/production.rs:662 | registration、session、安全性、credential、bindingを条件とするavailability同期とtask receipt判定の対応候補およびruntime接続を確認。複数bindingの途中失敗、再検証とsession変更時に受信を閉じる分岐の照合が必要。
- 報告（未検証）: 11 | 保留 | 旧:src/runtime/runner-repository-setup.ts:122、:189、:196 | 配布:crates/awop-runner/src/identity/repository_setup.rs:167、crates/awop-runner/src/runtime/app.rs:173、:228、crates/awop-runner/src/main.rs:180 | catalog・確認付き認可のsetup実装とCLIの実port接続を確認。登録変更中の拒否、Git選択検証後の保存・consent・availability更新失敗時の副作用を個別に照合する必要がある。
- 報告（未検証）: 12 | 保留 | 旧:src/transport/heartbeat-lease.ts:15、:292、:442、:489 | 配布:crates/awop-runner/src/transport/heartbeat.rs:6、:107、:198、:245、crates/awop-runner/src/runtime.rs:523 | 10秒heartbeat・lease、60秒失敗期限、session変更と送信完了処理の対応候補およびruntimeでのcontroller生成を確認。送信遅延・期限超過時のlease loss通知から実行停止までの呼出経路の照合が必要。
- 報告（未検証）: 13 | 対応確認 | 旧:src/transport/http-status.ts:2 | 配布:crates/awop-runner/src/transport/production.rs:226、crates/awop-runner/src/transport/finalizer.rs:60 | 4xxを非再試行扱いとし、408・425・429を除外する分類を確認。Rust側では共通関数ではなく各transportの分岐に置かれている。
- 報告（未検証）: 14 | 保留 | 旧:src/transport/task-transport-http.ts:224、:294、:310、:358、:387 | 配布:crates/awop-runner/src/transport/production.rs:136、:760、crates/awop-runner/src/transport/task_claim.rs、crates/awop-runner/src/transport/message.rs | HTTP task transportはRust側でsession接続、claim、messageなどに分割され、通常runtimeから接続されている。全endpoint、応答のidentity・generation照合、HTTP失敗とchannel解放の各分岐の対応を確認する必要がある。
- 報告（未検証）: 15 | 一部欠落 | 旧:src/transport/transport-session-authority.ts:486、:533、:690、:791 | 配布:crates/awop-runner/src/transport/production.rs:581、:649、:705、crates/awop-runner/src/runtime.rs:173 | 旧版はrotation recordにverify・finalize・abort・resolveのrequest IDを保持し、terminal状態とphaseを確認して操作結果を記録する。配布版authority_requestは呼出しごとに新しいrequest IDを発行し、同じ記録を参照せずterminal要求を送る。応答喪失後の再試行で旧版の同一ID再利用とterminal記録による判定は確認できない。サーバ側の重複排除への具体的影響は契約外の証拠が必要。

## Follow-up

- 保留項目について、固定版の各失敗分岐と通常起動からの呼出経路を引き続き照合する。
- 項目15の応答喪失後の実際の影響を判断するには、対象サーバの固定版におけるrequest IDの重複排除契約と処理の証拠が必要。今回の読み取り範囲には含まれていない。

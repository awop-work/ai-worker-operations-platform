# native-error-runner-focused-audit-20261102 実行Summary

- Task: native-error-runner-focused-audit-20261102
- Worker: slot-2
- Attempt: a8ed805d-b5cb-4268-8802-834975822ab5
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-01T18:13:14.432Z

## 実行結果

読み取り専用の調査で、指定された11系統と remote-cancel-finalizer の helper を確認した。helper は同じ固定メッセージの直接 throw に置換できる。一方、11系統は Error の code・field・識別情報などを持つため、直接置換は観察可能な変更になる。本番の全呼出経路、要件、wire への影響を十分に追跡できておらず、各系統の置換可否は確定していない。

## 変更Path

- なし

## 検証

- rg による src、distribution、tests のエラー定義・呼出・ガード・code 参照検索: 静的調査を実施。一部の検索結果は出力上限で省略され、全消費経路の確認は未完了。
- shasum -a 256 対象12ファイル: 対象ファイルの SHA-256 を取得。値は findings に記載。
- テスト・ビルド: 契約の読み取り専用制約により未実行。

## Findings

- 報告（未検証）: 確認済み: src/cancel/remote-cancel-finalizer.ts:98 の unavailable() は固定メッセージの new Error を throw するだけで、呼出は同ファイル:138、:360、:370、:535。各 return unavailable() を throw new Error("Remote cancel Finalizer is unavailable.") に置き換え、helper を削除できる。例外型と message は同じだが stack のフレームは変わる。既存の tests/unit/awop-07-12-r6-remote-cancel-finalizer.test.ts で拒否と外部作用を確認することを提案する。
- 報告（未検証）: 確認済み: src/credentials/keychain-credential-store.ts:52 の factory は code CREDENTIAL_UNAVAILABLE と message "Runner Credential Keychain is unavailable." を生成し、:271、:284 から throw される。tests/unit/awop-05-03-keychain-store.test.ts:386 はガードを消費する。別の NativeKeychainBridgeError の reasonCode は同ファイル:106 で本番分類に使われるため残す必要がある。CREDENTIAL_UNAVAILABLE という文字列は他の Credential 経路にも使われるが、同名文字列だけではこの factory の消費を証明できない。
- 報告（未検証）: 確認済み: src/credentials/runner-registration-state.ts:56 の factory は code RUNNER_REGISTRATION_STATE_UNAVAILABLE と message "Runner registration state is unavailable." を生成し、:77 の unavailable helper を経由する。tests/unit/awop-10-05-c0-runner-reauth-credential.test.ts:187、:204、:251 はガードまたは factory を使用する。直接 Error にするとこれらの公開識別情報は消える。
- 報告（未検証）: 確認済み: src/security/provider-permission.ts:99 の factory は prestart-denied code と message "Provider permission was not allowed before task start." を生成し、:475、:486、:502 から throw される。同ファイルには別途、拒否結果の reason もある。認可拒否と実行開始防止の本番経路を検証するまで、code の削除が安全とは断定できない。
- 報告（未検証）: 確認済み: src/finalizer/git-finalizer.ts:195 の RunnerFinalizerError は固定 message "Runner Finalizer is unavailable." と code を生成し、:607、:720、:730、:1179 で使用される。別系統 RunnerFinalizerExternalError は :339、:891 および src/finalizer/process-ports.ts:588、:743、:772 で code と識別情報を実際に消費するため、同時に単純化してはならない。
- 報告（未検証）: 確認済み: src/runtime/specification-intent-supervisor.ts:187 は input invalid と answer invalid の2種類の固定 message、code、任意 field を生成する。:209 の fail と :636、:648 が呼出元。tests/unit/awop-09-21-c13-specification-intent.test.ts:173-182 はガードと answer-invalid code を参照する。置換するなら両 message を各失敗箇所で維持し、実際の拒否動作をテストする必要がある。
- 報告（未検証）: 確認済み: src/artifacts/artifact-secret-redaction.ts:59 は code ごとの安全な固定 message と field を生成し、:266 の fail を通じて入力拒否、redact 不可、preview 不在、再 scan 要求などを throw する。tests/unit/awop-09-09-secret-redaction-preview.test.ts:161、:215 は code を参照する。秘密値を含めない message と再 scan・送信拒否を維持する必要がある。
- 報告（未検証）: 確認済み: src/artifacts/artifact-secret-composition.ts:61 は input invalid と configuration invalid の安全な message、code、field を生成する。:99 の fail に加え :443 は Promise.reject に直接 factory の結果を渡す。直接置換時は同期 throw と Promise rejection の違いを維持し、scanner 不備と送信拒否を確認する必要がある。
- 報告（未検証）: 確認済み: src/recovery/reconnect-reconcile-contract.ts:127 は code ごとの message に、指定時は安全な field 名を付けて生成する。src/recovery/reconnect-reconcile-input.ts:65 の fail と src/recovery/reconnect-reconcile.ts の多数の stale・cleanup・availability・transport 失敗で使用される。tests/unit/awop-05-09-reconnect-reconcile.test.ts:288、:443 と tests/integration/awop-12-05-runner-faults.test.ts:236 は識別・code を参照する。再接続と古い Result の拒否を追跡し終えるまで置換可否は未確定。
- 報告（未検証）: 確認済み: src/security/egress-policy.ts:88 は code ごとの安全な message を生成し、同ファイル:200 と src/security/egress-connection.ts:27 の fail を経由する。tests/unit/awop-05-08-egress-policy.test.ts:20 はガードと code を参照する。default deny、origin と purpose の検査、および URL や入力値を含めない message を維持する必要がある。
- 報告（未検証）: 確認済み: src/execution/runner-availability.ts:65 は4種類の message と code、任意 field を生成し、入力不正では field を message に含める。:79 の fail は認可失敗、stale command、version 枯渇にも使用される。tests/unit/awop-05-04-runner-availability.test.ts:85-185 はガードと code を消費する。認可・stale 判定と field を含む message を維持する必要がある。
- 報告（未検証）: 確認済み: src/security/resource-limits.ts:66 は4種類の安全な message と code、reason、blockedChecks を生成する。src/security/resource-limit-policy.ts:42、src/security/resource-limit-gate.ts:44、:107、:127 が使用する。特に gate は拒否理由と blockedChecks を付ける。tests/unit/awop-05-08-resource-limits-probe.test.ts:20 はガードと code を検証する。これらの metadata が本番境界で必要かは未確定であり、削除を推奨する根拠はまだない。
- 報告（未検証）: 追加検索で確認した例外: src/runtime/main.ts:1504 の RunnerInstalledServiceStartupError は固定 guidance の識別情報を :1600 で消費し、安全な CLI 表示を選択する。src/transport/transport-session-artifact.ts:24 の ArtifactSnapshotError は :101-102 で識別される。src/runtime/runner-task-read-defaults.ts:11 の識別情報は src/runtime/runner-cli-bridge.ts:142 と src/runtime/runner-task-watch.ts:48 で使われる。これらを無条件に new Error に置き換える提案はできない。
- 報告（未検証）: 検索範囲と限界: src と distribution の createTaggedError、Object.assign(new Error)、直接 throw helper、および code 参照を検索したが、結果の一部が切り詰められた。要件文書の関連箇所、汎用的な error 処理、動的参照、全 test と wire 経路は十分に確認できていない。したがって、他に metadata 消費のない wrapper が残らないとは結論できない。
- 報告（未検証）: SHA-256: src/credentials/keychain-credential-store.ts 14140d0c7e7faf466295be357efd81491cee84ac600fbd0a446e3f0e176c867c; src/credentials/runner-registration-state.ts ba29c55926b4641668e93bd8db28def6740723d7027ff68f9cd46d9010a05051; src/runtime/specification-intent-supervisor.ts aed6448786565cd233b3b062af12034a36ff1e6097108677b4907a952a4b370d; src/artifacts/artifact-secret-redaction.ts 60dbe8e8070fc85883381390fc1335325b0e2d31e448bdd26e36eb8b6435ff74; src/artifacts/artifact-secret-composition.ts f688573b6568b28a89768671a9bd0345b2691f642a6a31241cf42889be2fb9fd; src/finalizer/git-finalizer.ts 861521f9dd4830434c95438a724a36d426a9793a412df336b5f6fc9ad1939899。
- 報告（未検証）: SHA-256 続き: src/recovery/reconnect-reconcile-contract.ts 15959fe3ca56c62fb2fe5d326be579a75f83a8feab170edcab4c21d4da45cfc4; src/security/egress-policy.ts 1a64ef04870ae5639abda97e887d913aa6bf191153f765a8323591a05e38e29f; src/execution/runner-availability.ts c52e8dc9b96f4fff46a8b20d36827e87a5ff133b0c78592118e70be926b81af2; src/security/resource-limits.ts d269cfd2a0c20e6be9ed2e80410195abf80dbb48ca53c4d6aea693dc87150ca5; src/security/provider-permission.ts 716a78969b9badfddeca9a22da90c68f220aeb8f9b2b68e7a09f8ee0b36fca5b; src/cancel/remote-cancel-finalizer.ts 14d4c913bcfb1093dbae47c1096c4196e65ab6264ed9628e72e0c01055058b4e。

## Follow-up

- 未完了の調査として、関連 requirements と各 factory の全呼出元から CLI・安全な表示・wire までの catch 経路を追い、汎用 code／message 読取と実行対象テストを確認する。
- 各候補について公開 API の変更を受け入れる前提と、実際の分類・拒否・秘密保護を区別したうえで、失敗箇所ごとの置換案と対象テストを確定する。

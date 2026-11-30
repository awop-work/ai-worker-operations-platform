# control-registration-error-boundary-review-20261109 実行Summary

- Task: control-registration-error-boundary-review-20261109
- Worker: slot-1
- Attempt: c7de7231-1195-4728-b740-86afca53fcd1
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-09T11:42:52.542Z

## 実行結果

ソースレビューを完了した。登録の既知の拒否と再認証要求は、トランザクション完了後の明示的な結果として返せる。ただし現行の登録 route は、信頼できない任意の例外の code も 401／409 に変換するため、その挙動を維持することは、未知の例外を信頼された拒否と見なさないという制約と両立しない。DB・ブラウザ検証は未実施。

## 変更Path

- なし

## 検証

- shasum -a 256 src/control-server/persistence/runner-registration.ts tests/unit/awop-05-10-r7-pairing-codes.test.ts: 両ファイルの SHA-256 は task contract の指定値と一致。
- 指定された source、unit test、3 件の integration test、要件・対象 Ticket の読み取り: 実装経路と既存テストを静的に確認。テスト、DB、ブラウザ、ネットワークは実行・使用していない。

## Findings

- 報告（未検証）: 観測: src/control-server/persistence/runner-registration.ts は custom Error とモジュール固有 WeakSet の guard を持つ。registerWithCredential は exchange の rejected を PAIRING_REJECTED、既存登録の replay を REAUTHENTICATION_REQUIRED に変換する。reauthenticateWithCredential は rejected を PAIRING_REJECTED に変換し、credential と Runner・Owner・Origin・Generation の一致を検証する。issueReauthenticationCode は issued、configuration-invalid、例外・不正結果を区別する。
- 報告（未検証）: 観測: src/control-server/workflow/finalizer/remote-cancel-production-composition.ts:134 で本番 Pairing store、exchange、authentication、registration が接続され、src/control-server/runner-transport/runner-authentication.ts:176 の依存型を通じて HTTP route に渡る。実際の route は register、reauthenticate、reauthentication-codes、pairing-codes の各 route.ts。credential を伴わない register と issuePairingCode も同 repository にあり、前者は同一結果 replay を返し、後者は pairing-codes route で使用される。
- 報告（未検証）: 観測: register/route.ts:18 は例外の code を Reflect.get し、PAIRING_REJECTED を 401 / RUNNER_REGISTRATION_REJECTED、REAUTHENTICATION_REQUIRED を 409 / RUNNER_REGISTRATION_REAUTHENTICATION_REQUIRED、それ以外を 503 / RUNNER_REGISTRATION_UNAVAILABLE にする。reauthenticate/route.ts:25 は同一モジュールで発行された PAIRING_REJECTED のみ 401 / RUNNER_REAUTHENTICATION_REJECTED、それ以外は 503 / RUNNER_REAUTHENTICATION_UNAVAILABLE。reauthentication-codes/route.ts:129 は同じ guard の拒否のみ 401 / RUNNER_REAUTHENTICATION_OWNER_REQUIRED、それ以外は 503 で、CSRF・session・Runner ID の検査もある。
- 報告（未検証）: 観測: 実際の reauthentication-code 発行では pairing-code-store.ts:495 の Runner 不在または Owner 不一致は store と exchange の catch で unavailable に変換され、最終的に 503 となる。unit の 401 ケースは registration 依存が発行済みの拒否 Error を直接投げる代役であり、現行の本番 store がその 401 を生成する証拠ではない。意図せず Owner 不一致を 401 に変更しない。
- 報告（未検証）: 提案: registration port に成功、明示的な pairing 拒否、credential 登録の再認証要求を表す結果を導入し、各 route が正常に返された結果のみを対応する現行 HTTP status・payload に変換する。reauthentication-code の明示的な拒否を port が許すなら既存 route の 401 分岐に対応させ、実際の store の Owner 不一致は現行どおり unavailable とする。configuration-invalid、invariant、unavailable は呼び出し位置に応じて built-in Error または非公開の失敗結果とし、HTTP では既存の 503 と秘密情報を含まない payload を保つ。credential を伴わない register の replay と issuePairingCode の利用側も型変更に合わせる。
- 報告（未検証）: 提案: pairing-code-store.ts:687 と :820 の transaction callback 内では Runner 作成、credential 発行、永続データや Generation の不変条件違反、その他未知の障害を throw したままにする。正常な拒否結果を callback から返して transaction を成功させない。Pairing exchange が transaction 完了後に返す rejected と、登録 callback の replay 状態を結果に変換する。store の競合・条件付き更新・Generation fence と rollback 後の既存変換を維持する。
- 報告（未検証）: 未解決の互換性: register/route.ts は現在、任意の偽装 object、他モジュールの Error、code getter が返す既知文字列も 401／409 に分類する。未知の throw を常に 503 とする安全な結果型への変更では、その観測可能な挙動は維持できない。throw された値の code を引き続き信頼する案は task contract に反する。また runner-registration.ts:326 は factory が同一 registry 発行 Error を投げた場合に同一 object を callback に再送するが、registry の削除後に任意の未知例外を区別してこの内部 identity 挙動を完全再現することもできない。実際の exchange は callback 例外を unavailable に正規化する。
- 報告（未検証）: 必要な変更とテスト: runner-registration.ts の factory・guard と依存型を削除し、runner-authentication.ts の port、3 つの該当 route、必要な composition／代役を更新する。tests/unit/awop-05-02-runner-registration.test.ts は拒否・replay の優先順位、credential の一致、callback 失敗時の rollback、未知例外の秘匿を結果型で検証し、削除対象の Error identity テストを置換する。tests/unit/awop-05-10-r7-pairing-codes.test.ts と awop-05-11-c6-r1-owner-bridge.test.ts は別モジュール由来の正常な結果、各 status／payload、偽装 code・throwing Proxy の 503、CSRF・session・Owner 境界を検証する。別モジュールの authentication Error identity テストは維持する。
- 報告（未検証）: 必要な DB 検証: 指定された awop-05-10-r7-pairing-codes.test.ts と awop-07-12-r6-runner-authentication.test.ts の registration 結果と replay assertion、runner-registration-removal.test.ts の再認証失敗 assertion を更新し、専用 DB で実行する。credential 発行・Runner 作成の失敗後に Pairing 消費と credential／Runner の部分変更が残らないこと、再試行、同時利用、restore generation、削除との競合、再認証後の失効を確認する。Ticket R2 は credential を伴わない登録の同一結果 replay、現行 credential 登録は応答再送時に 409 を要求するため両者を混同しない。

## Follow-up

- Coordinator は未知の thrown code による現行 401／409 の例外的挙動が安全上の制約と両立しない点を記録し、通常の明示的な結果に対する HTTP 互換性を確認する。
- 変更後に指定の局所テストと型検査を実施し、最終 grouped stage で専用 DB とブラウザを検証する。

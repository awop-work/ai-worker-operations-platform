# test-case-audit2-runner-cli-keychain-claim 実行Summary

- Task: test-case-audit2-runner-cli-keychain-claim
- Worker: slot-1
- Attempt: 10e3ab3e-c0ba-4e31-b919-41cadfec904f
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T01:52:41.508Z

## 実行結果

固定コミットの指定42宣言を静的に照合した。削除可は、到達不能なfixtureの挙動、または他の指定テストで同じ拒否を確認できる宣言に限定した。統合後削除可は、記載した観測を移した後の判定である。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: HEADは指定コミット8b19f239580201c5b686fb65d7850c9439cbde6fと一致。テストや実機Keychain、CLIは実行していない。
- CASE|tests/unit/awop-05-02-cli.test.ts|44|残す|公開されるregisterでURL正規化やPairing Codeの受渡しが壊れると登録できない。App登録とは別に直接CLI経路が存在する|src/runtime/cli.ts:747、src/runtime/main.ts:1570、src/runtime/runner-local-control.ts:61: 静的照合
- CASE|tests/unit/awop-05-02-cli.test.ts|62|残す|reauthenticateがregisterと同じ入力を別操作として解釈しなければ再認証できない|src/runtime/cli.ts:747、src/runtime/cli.ts:823: 静的照合
- CASE|tests/unit/awop-05-02-cli.test.ts|80|残す|余分な引数に秘密値が含まれる場合、拒否時に値を表示すると漏えいする|src/runtime/cli.ts:750、src/runtime/cli.ts:803: 静的照合
- CASE|tests/unit/awop-05-02-cli.test.ts|100|残す|資格情報付きURLやパス等を登録先として受け入れると不正な接続先や秘密値の混入を許す|src/runtime/cli.ts:769、spec/requirements/05-local-runner.md:42: 静的照合
- CASE|tests/unit/awop-05-02-cli.test.ts|114|残す|statusやunregisterに指定された別identityを受け入れると登録状態の参照・解除対象を誤る|src/runtime/cli.ts:727、src/runtime/cli.ts:743、src/runtime/cli.ts:747: 静的照合
- CASE|tests/unit/awop-05-02-cli.test.ts|126|残す|登録成功時に入力の受渡し、単一実行、公開結果が壊れると利用者が登録結果を確認できない|src/runtime/cli.ts:812、src/runtime/main.ts:1570: 静的照合
- CASE|tests/unit/awop-05-02-cli.test.ts|164|残す|登録失敗時の自動再実行は一回限りのコードを再使用し得る。例外内容の出力はコード漏えいにつながる|src/runtime/cli.ts:812、spec/requirements/05-local-runner.md:44: 静的照合
- CASE|tests/unit/awop-05-02-cli.test.ts|186|統合後削除可|例外のcode属性で特別な拒否を偽装しても一般失敗にする確認。164の例外に同属性を付け、終了コード・安全なstderrを維持すれば同じ実行経路で検証できる|tests/unit/awop-05-02-cli.test.ts:164、src/runtime/cli.ts:811: 静的照合
- CASE|tests/unit/awop-05-02-cli.test.ts|199|削除可|不正な登録結果を成功扱いしない確認は339のstatusがacceptedのケースでも同じ安全な失敗を検証する。199は欠落と不正statusを同時に与えるため欠落単独の検証にはならない|tests/unit/awop-05-02-cli.test.ts:204、tests/unit/awop-05-02-cli.test.ts:345、src/runtime/cli.ts:814: 静的照合
- CASE|tests/unit/awop-05-02-cli.test.ts|218|削除可|操作の戻り値に失効可能なProxyを注入している。通常の登録応答は通信から得たデータであり、このfixture固有の失効タイミングは実運用の故障を表さない。通常の操作例外は164が確認する|tests/unit/awop-05-02-cli.test.ts:220、tests/unit/awop-05-02-cli.test.ts:164、src/runtime/cli.ts:812: 静的照合
- CASE|tests/unit/awop-05-02-cli.test.ts|241|残す|登録済みstatusと解除成功の結果表示が壊れると利用者が状態を誤認する|src/runtime/cli.ts:907、src/runtime/cli.ts:924: 静的照合
- CASE|tests/unit/awop-05-02-cli.test.ts|264|残す|必要な登録引数が欠けた場合、操作を呼ばずusage errorとする。誤って通信すると不完全な登録を開始し得る|src/runtime/cli.ts:750、src/runtime/cli.ts:803: 静的照合
- CASE|tests/unit/awop-05-02-cli.test.ts|285|残す|task各操作の重複・未知引数、識別子、client、answer長の境界を拒否しないと誤対象の操作や無効な要求が送られる|src/runtime/cli.ts:472、src/runtime/cli.ts:503、src/runtime/cli.ts:526、src/runtime/runner-cli-bridge.ts:17: 静的照合
- CASE|tests/unit/awop-05-02-cli.test.ts|339|残す|登録・status・解除の結果フィールドが不正な場合、安全な失敗とする。余分なフィールドの出力は非公開情報の露出にもつながる|src/runtime/cli.ts:295、src/runtime/cli.ts:359、src/runtime/cli.ts:414: 静的照合
- CASE|tests/unit/awop-05-03-keychain-store.test.ts|161|残す|登録されたCredentialを保存・取得できなければ認証できない。fakeはstoreからbridgeへの要求を確認するが実Keychainの動作は証明しない|src/credentials/keychain-credential-store.ts:147、src/credentials/keychain-credential-store.ts:162、native/keychain-bridge.swift:146: 静的照合
- CASE|tests/unit/awop-05-03-keychain-store.test.ts|185|削除可|既存値を維持する性質はfakeが実装しており、実Keychainの重複保存は検証していない。storeがsave要求を出す確認は161が持ち、実体はSecItemAddを使う|tests/unit/awop-05-03-keychain-store.test.ts:77、tests/unit/awop-05-03-keychain-store.test.ts:161、native/keychain-bridge.swift:147: 静的照合
- CASE|tests/unit/awop-05-03-keychain-store.test.ts|204|残す|Credential更新を単一update要求として渡さないと、更新途中の削除や再登録で認証情報を失い得る。実機のatomic性はこのfakeでは未検証|src/credentials/keychain-credential-store.ts:181、native/keychain-bridge.swift:176: 静的照合
- CASE|tests/unit/awop-05-03-keychain-store.test.ts|222|残す|存在しない項目の更新・削除を成功や新規作成として扱うとCredential状態の判断を誤る|src/credentials/keychain-credential-store.ts:140、src/credentials/keychain-credential-store.ts:181: 静的照合
- CASE|tests/unit/awop-05-03-keychain-store.test.ts|238|削除可|失敗時に古い値が残る点はfake自身の挙動。deleteせず単一updateを送ることは204、unavailableの安全な変換は323でも確認できる|tests/unit/awop-05-03-keychain-store.test.ts:204、tests/unit/awop-05-03-keychain-store.test.ts:323、native/keychain-bridge.swift:176: 静的照合
- CASE|tests/unit/awop-05-03-keychain-store.test.ts|259|残す|get・update・deleteで異なる要求を送り、対象や操作を誤ると他項目へのアクセスや解除失敗につながる。Data Protection自体はSwift側で固定される|src/credentials/keychain-credential-store.ts:162、native/keychain-bridge.swift:127: 静的照合
- CASE|tests/unit/awop-05-03-keychain-store.test.ts|277|残す|項目不存在とアクセス拒否を区別して失敗しないと、ロック中のCredentialを不存在や成功と誤認する|src/credentials/keychain-credential-store.ts:140、native/keychain-bridge.swift:115: 静的照合
- CASE|tests/unit/awop-05-03-keychain-store.test.ts|288|統合後削除可|delete失敗を成功扱いしない観測と成功時deleteを259などへ移せる。fake内の削除後値は実Keychainの削除を証明しない|tests/unit/awop-05-03-keychain-store.test.ts:259、src/credentials/keychain-credential-store.ts:199、native/keychain-bridge.swift:190: 静的照合
- CASE|tests/unit/awop-05-03-keychain-store.test.ts|304|残す|別ownerのidentityや不正Credentialをbridgeへ送ると誤対象への保存や使用不能な秘密値の保存につながる|src/credentials/keychain-credential-store.ts:126、src/credentials/keychain-credential-store.ts:147: 静的照合
- CASE|tests/unit/awop-05-03-keychain-store.test.ts|323|残す|不正な読み出し値、値欠落、backend例外を安全な失敗にしないと秘密値やOS詳細の露出、無効Credentialの使用につながる|src/credentials/keychain-credential-store.ts:129、src/credentials/keychain-credential-store.ts:162: 静的照合
- CASE|tests/unit/awop-05-03-keychain-store.test.ts|342|削除可|実運用は固定policyと実bridgeを既定値で渡し、任意のpolicyやrunnerはfixtureからの注入。Data Protectionはnative側で固定される|src/credentials/keychain-credential-store.ts:123、src/runtime/main.ts:1007、native/keychain-bridge.swift:127: 静的照合
- CASE|tests/unit/awop-05-03-keychain-store.test.ts|388|削除可|keychainPath付き要求はstoreの各CRUDが生成せず、外部入力からbridgeへ直接渡す経路も対象範囲では確認できない。nativeの要求形も固定される|src/credentials/keychain-credential-store.ts:147、native/keychain-bridge.ts:103、native/keychain-bridge.swift:127: 静的照合
- CASE|tests/unit/awop-05-03-keychain-store.test.ts|400|残す|同じownerの別Runner identityを誤って受け入れると別RunnerのCredentialを削除し得る。304は別ownerのsaveを検証する|tests/unit/awop-05-03-keychain-store.test.ts:304、src/credentials/keychain-credential-store.ts:199、spec/requirements/05-local-runner.md:70: 静的照合
- CASE|tests/unit/awop-05-03-keychain-store.test.ts|408|削除可|例外を投げるgetterは注入したfakeの返り値であり、実bridgeはJSONをparseして通常の値を返す。通常のbackend例外の安全な変換は323で確認する|tests/unit/awop-05-03-keychain-store.test.ts:323、native/keychain-bridge.ts:215: 静的照合
- CASE|tests/unit/awop-09-22-c2-runner-cli-claim.test.ts|164|残す|receiveとresumeのaction、client、previousExecutionIdが変わると異なる受領・再開操作を送る。285は主に不正入力の拒否を確認する|src/runtime/cli.ts:526、tests/unit/awop-05-02-cli.test.ts:285、spec/requirements/06-task-assignment.md:29: 静的照合
- CASE|tests/unit/awop-09-22-c2-runner-cli-claim.test.ts|193|残す|両clientで受領成功とサーバー拒否を表示できなければ利用者が結果を誤認する|src/runtime/cli.ts:893、spec/requirements/06-task-assignment.md:41: 静的照合
- CASE|tests/unit/awop-09-22-c2-runner-cli-claim.test.ts|237|残す|登録owner・Runner・SessionとCredentialを使い明示操作ごとに一度送る必要がある。取り違えや重複送信は誤受領につながる|src/runtime/cli-task-transport.ts:364、src/runtime/cli-task-transport.ts:491、spec/requirements/06-task-assignment.md:41: 静的照合
- CASE|tests/unit/awop-09-22-c2-runner-cli-claim.test.ts|295|残す|応答待ち中にlive Sessionが変わった場合、古い結果を返すと切断前の受領結果を現Sessionへ適用し得る|src/runtime/cli-task-transport.ts:472、spec/requirements/03-request-contract.md:60: 静的照合
- CASE|tests/unit/awop-09-22-c2-runner-cli-claim.test.ts|317|残す|一時Session接続後のHTTP失敗を無条件再試行すると、受付済みか不明なclaimを再送し得る|src/runtime/cli-task-transport.ts:364、src/runtime/cli-task-transport.ts:457: 静的照合
- CASE|tests/unit/awop-09-22-c2-runner-cli-claim.test.ts|349|残す|認証、stale Session、transport障害と正常な業務拒否を区別しないと復旧方法や受領結果を誤認する|src/runtime/cli-task-transport.ts:267、tests/unit/awop-09-22-c2-runner-cli-claim.test.ts:370: 静的照合
- CASE|tests/unit/awop-09-22-c2-runner-cli-claim.test.ts|384|残す|Credentialを取得できないとき送信を止め、timeout時は中断して再送しない。秘密詳細の表示や重複要求を防ぐ|src/runtime/cli-task-transport.ts:335、src/runtime/cli-task-transport.ts:364: 静的照合
- CASE|tests/unit/awop-09-22-c2-runner-cli-claim.test.ts|412|残す|200応答でも不正JSONを成功として返すと受領結果を誤認し、応答本文が露出し得る|src/runtime/cli-task-transport.ts:396、tests/unit/awop-09-22-c2-runner-cli-claim.test.ts:412: 静的照合
- CASE|tests/unit/awop-09-22-c2-runner-cli-claim.test.ts|423|残す|応答中に登録のrestore generationが変わると、Session自体が同じでも旧登録の結果を返してはいけない。295はSession変更を扱う|src/runtime/cli-task-transport.ts:472、tests/unit/awop-09-22-c2-runner-cli-claim.test.ts:295: 静的照合
- CASE|tests/unit/awop-09-22-c2-runner-cli-claim.test.ts|444|残す|形式不正や別operation・task・binding等の結果を表示すると、別操作の結果を今回の受領として誤認する|src/runtime/cli.ts:636、src/runtime/cli.ts:647、src/runtime/cli.ts:893: 静的照合
- CASE|tests/unit/awop-09-22-c2-runner-cli-claim.test.ts|492|削除可|claim操作未設定は直接runRunnerCliにfixtureを注入した場合で、通常shellはtask transportを構成し、構成失敗も安全な失敗へ変換する|src/runtime/main.ts:1049、src/runtime/main.ts:1063、src/runtime/cli.ts:893: 静的照合
- CASE|tests/unit/awop-09-22-c2-runner-cli-claim.test.ts|504|未判定|明示的nullとconversation Sessionの選択差を検査するが、実運用でtaskSessionにnullを渡す構成を確認できていない。削除判断にはその呼出元またはサポートする構成契約の確認が必要|src/runtime/main.ts:964、src/runtime/main.ts:1043、tests/unit/awop-09-22-c2-runner-cli-claim.test.ts:516: 静的照合
- CASE|tests/unit/awop-09-22-c2-runner-cli-claim.test.ts|535|残す|拒否・通信失敗・identity不一致でCoordinatorにclaimを結び付けず、duplicateは結び付ける。誤結合は別Taskの処理につながる|src/runtime/main.ts:1142、tests/unit/awop-09-22-c2-runner-cli-claim.test.ts:535: 静的照合
- CASE|tests/unit/awop-09-22-c2-runner-cli-claim.test.ts|569|削除可|数値Sessionや読出し回数で例外を投げるgetterを注入し、内部のgetter順序を固定している。通常の製品構成でその値を渡す経路は確認できない|tests/unit/awop-09-22-c2-runner-cli-claim.test.ts:579、src/runtime/main.ts:1051、src/runtime/remote-cancel-production-host.ts:2099: 静的照合

## Findings

- 報告（未検証）: 公開task CLIは通常、対話処理またはローカルbridgeを経て常駐Runnerに到達する。直接runRunnerCliへfixtureを注入した結果だけでは公開CLI全体の動作を証明しない。根拠: src/runtime/main.ts:997、src/runtime/runner-cli-bridge.ts:17、src/runtime/remote-cancel-production-host.ts:2024。
- 報告（未検証）: Keychainのfakeはstoreの要求と結果変換を検証する。実際の重複保存、Data Protection、atomic更新、削除のOS上の性質はこれらのunit testでは実証されない。根拠: tests/unit/awop-05-03-keychain-store.test.ts:39、native/keychain-bridge.swift:127。
- 報告（未検証）: 統合後削除可とした宣言は、各CASEに記載した観測を代替テストへ移すことが条件。504は実運用のnull注入経路または構成契約が不足しているため未判定。

## Follow-up

- 504の判定には、taskSessionに明示的nullを渡す実運用構成、またはその構成をサポートする契約の提示が必要。

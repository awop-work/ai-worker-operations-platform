# test-audit-runner-batch-039 実行Summary

- Task: test-audit-runner-batch-039
- Worker: slot-1
- Attempt: d8748d68-af20-45e3-8989-88856619afd6
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T19:32:02.103Z

## 実行結果

静的調査で対象ファイルの13宣言・13実行時テストを分類: A=13、B=0、C=0、D=0、E=0、F=0、U=0。ループはすべてテスト本体内の複数入力であり、追加のテスト登録はない。分類はテスト単位の主分類で、個々のassertionの重複や低価値部分の存在を否定しない。テスト実行や外部接続は行っていない。

## 変更Path

- なし

## 検証

- 静的確認のみ: package.json、tsconfig.test.json、CI workflow、対象テスト、関連テスト、要件・Ticket、main参照を読取: 13宣言・13実行時ケースを確認。テスト実行、実行時間測定、CI履歴照合、作業ツリー差分確認は未実施。

## Findings

- 報告（未検証）: 基準と実行条件: runner/.git/refs/heads/main は指定baseline ceec19caf5a86c11c8bd5c9709473338aa5586ae と一致。後続変更の証拠は見つかっていないが、作業ツリー差分の独立検証はしていない。runner/tsconfig.test.json:7、runner/package.json:21-23、runner/.github/workflows/ci.yml:72-76 により対象はCIのunit収集対象で、対象ファイルの13件にskip条件はない。CI自体の実行成功は未確認。実行対象であることとテスト価値は別であり、両者は重なりうる。
- 報告（未検証）: 要件根拠: spec/requirements/13-decisions.md:117-124、:180 は同一origin・固定runtime・Developer ID・公証・安全停止と、後続決定によるDMGを規定。spec/implementation-tasks/05-local-runner/tickets/AWOP-05-10-C0-distribution-signing.md:29-40 は安全停止と配布schema検証を要求。旧TicketのZIP記述は後続DMG決定で読み替える。
- 報告（未検証）: runner/tests/unit/awop-05-10-c0-distribution-signing.test.ts:139 A — manifest fixes the current artifact, runtime, and signing contract: 正常manifestの全fieldを固定し、artifact名・version・形式、digest、runtime、path、署名、URLを検証。15件のinvalid入力を1テスト内で逐次rejectするため、配布契約とURL境界を検出。
- 報告（未検証）: runner/tests/unit/awop-05-10-c0-distribution-signing.test.ts:185 A — release manifest rejects altered identity, runtime and package fields: 実ファイルとして書いた不正manifestを拒否し、正常manifestでは不足payloadの別エラーに進む。10の不正candidateはschema、product、platform、architecture、nodeRuntimeのversion/archive/sha256、appBundle、launchAgentExecutable、artifactFormat。runner/tests/unit/awop-05-10-r7-dmg-distribution.test.ts:193 はformatの一部だけが重複し、全検査の代替ではない。
- 報告（未検証）: runner/tests/unit/awop-05-10-c0-distribution-signing.test.ts:214 A — the provisioning profile derives only the fixed Runner Keychain identity: 認可profileからbundle/team/application IDと単一Keychain group、およびentitlementsを導出する。freeze検査も含むが、主価値はidentity境界。runner/tests/unit/runner-release-entrypoint.test.ts:32 はplist decode経由のidentityを検査するがentitlements生成までの同一観測ではない。
- 報告（未検証）: runner/tests/unit/awop-05-10-c0-distribution-signing.test.ts:237 A — a Team-prefix profile wildcard authorizes only the fixed Runner Keychain identity: wildcard profileでも出力groupを具体的な固定identityに限定する。runner/tests/integration/awop-05-10-c0-distribution-signing.test.ts:146 は両署名と追加署名も含む別入力境界であり、直接identity関数の同一テストではない。
- 報告（未検証）: runner/tests/unit/awop-05-10-c0-distribution-signing.test.ts:265 A — a missing, expired, or mismatched profile cannot authorize the Runner identity: profileなし、team不一致、期限切れ、application ID不一致、group不一致を拒否。さらに不正wildcard groupの4入力 OTHER12345.*、PREFIX1234.*.runner、PREFIX1234.app.awop.runner.*、* を同一テスト内で拒否。
- 報告（未検証）: runner/tests/unit/awop-05-10-c0-distribution-signing.test.ts:331 A — signed App and Bridge must both match their authorized application identity: 正常の戻りidentityに加え、Bridgeのteam/profile/group/identifier不一致、Appの不正authority、Bridgeの不正または欠落application entitlementを拒否。複数assertionの一部は他の署名テストと重なるが同一一式を代替するテストは確認できない。
- 報告（未検証）: runner/tests/unit/awop-05-10-c0-distribution-signing.test.ts:422 A — profile identity format and expiry boundaries fail closed before signature errors: null、配列、小文字prefix、空prefix、短いteam、複数team、不正expiry、現在時刻と同じexpiryの8入力を拒否し、1ms後のexpiryを許可。無効な現在時刻、異なるbundle ID、AppまたはBridge profile欠落時のprofileエラー優先も検査。エラー優先順は実装詳細寄りでも、期限境界と認可拒否が主価値。
- 報告（未検証）: runner/tests/unit/awop-05-10-c0-distribution-signing.test.ts:483 A — individually authorized App and Bridge profiles must share their Keychain identity: Bridgeの別prefixまたは別teamのprofileが単独では認可されることを確認した上で、Appと組み合わせた場合に拒否。単なる不正profileでなく、個別に正当なprofile間の不一致を検出。freeze検査も含む。
- 報告（未検証）: runner/tests/unit/awop-05-10-c0-distribution-signing.test.ts:505 A — both application signatures require record evidence and exact Keychain entitlements: bundleSignatureとbridgeSignatureの2箇所それぞれに12種の不正値を投入し24通りの拒否を確認。undefined/null/false/文字列/配列/空object、authority null、entitlements null、余分entitlement、不正team、wildcard group、追加groupを含む。
- 報告（未検証）: runner/tests/unit/awop-05-10-c0-distribution-signing.test.ts:543 A — additional signatures are optional arrays and every host must have the Developer ID team: 空配列と正常hostを許し、null/false/文字列/object、配列内null/配列、team不一致、Apple Development authorityの計8入力を拒否。複数host中の不正要素を検出する。
- 報告（未検証）: runner/tests/unit/awop-05-10-c0-distribution-signing.test.ts:572 A — VM Task Host signature matches the Developer ID team without extra entitlements: 空entitlementsのdecode、追加hostの受理、壊れたplistのplutilエラー、空entitlementsを持つApp署名および別team hostの拒否。:543とteam不一致は部分重複するがdecodeとApp署名拒否は別の観測。実plistコマンド利用を含むが同じ入力・結果・障害を検出するunit代替は確認できず、Eとはしない。
- 報告（未検証）: runner/tests/unit/awop-05-10-c0-distribution-signing.test.ts:627 A — the Keychain Bridge runtime path points into its fixed nested app bundle: runtimeで使うbridge pathの末尾が固定nested bundle executableに一致することを検出。runner/tests/integration/awop-05-10-c0-distribution-signing.test.ts:25 は実際のpackaging位置を検査するがruntime定数との一致を直接検査しないためBではない。このテスト自体はファイル存在や実行成功を証明しない。
- 報告（未検証）: runner/tests/unit/awop-05-10-c0-distribution-signing.test.ts:640 A — signing rejects a missing embedded-profile source before opening a release bundle: syntheticな署名設定でprofile sourceを削除し、不在bundleより先にprofile必須エラーとなることを検出。環境変数はfinallyで復元。実署名・公証の成功を検証するテストではない。
- 報告（未検証）: 動的登録: test()は13箇所すべてtop-levelの静的宣言で、test.eachやtestを呼ぶ登録ループはない。:161の15候補、:197の10候補、:314の4候補、:427の8候補、:470の2 profile field、:485の2 profile、:508-531の2 signature field×12候補、:558の8候補は、各テスト内の反復assertionであり、runtimeテスト数を増やさない。途中失敗時は同じテスト内の残り候補は実行されない。
- 報告（未検証）: 分類上の限界: 特定した部分重複はBの根拠としては不十分。実境界のコストは測定しておらずEは付けない。実行不能または無意味なassertionの証拠がないためDなし。互換性・動的参照を含め不要と断定できる対象がないためFなし。Aは本調査で特定した差別的な契約・認可・フロー検出に基づき、リポジトリ全体のあらゆる代替が存在しないことの形式的証明ではない。

## Follow-up

- なし

# test-case-audit2-cp-roles-pairing-transport 実行Summary

- Task: test-case-audit2-cp-roles-pairing-transport
- Worker: slot-1
- Attempt: 43a0be44-39d9-46d8-b563-f3d093eb4654
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T01:36:42.190Z

## 実行結果

固定HEADを確認し、RoleとPairingの一部、およびLive transportの実接続ケースを判定した。残るケースは、製品経路または近い代替テストとの照合が不足しているため未判定とした。テストは実行していない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: e093d39b45979b5e05303a6bb7f6600b8e4b0c6f
- CASE|tests/unit/role-permission-mutation.test.ts|550|残す|不正なRole入力が認可・書込み前に拒否されなければ、不正な変更につながる|src/control-server/authorization/role-permission-mutation.ts:847: 静的照合
- CASE|tests/unit/role-permission-mutation.test.ts|566|残す|不正なSession generationがRouteから渡る場合の拒否と副作用なしを確認する|tests/unit/role-permission-mutation.test.ts:566; src/app/api/projects/[projectId]/roles/route-implementation.ts:277: 静的照合
- CASE|tests/unit/role-permission-mutation.test.ts|593|残す|Adminによる変更が保存されても監査されない故障を検出する|src/control-server/authorization/role-permission-mutation.ts:850; src/control-server/persistence/membership-repository.ts:772; src/control-server/persistence/membership-repository.ts:812: 静的照合
- CASE|tests/unit/role-permission-mutation.test.ts|610|未判定|追加Role更新の試行回数だけを観測しており、実際の失効状態と現行製品経路を確認する必要がある|tests/unit/role-permission-mutation.test.ts:610; src/control-server/persistence/membership-repository.ts:794; spec/requirements/02-project-access.md:91: 静的照合
- CASE|tests/unit/role-permission-mutation.test.ts|619|残す|非Adminまたは別Projectの認可結果でRole変更できる故障を検出する|src/control-server/authorization/role-permission-mutation.ts:850; spec/requirements/02-project-access.md:36: 静的照合
- CASE|tests/unit/role-permission-mutation.test.ts|634|残す|複数Adminがいる場合に一人の降格まで拒否する故障や最後のAdminを失う故障を検出する|src/control-server/persistence/membership-repository.ts:762; src/control-server/persistence/membership-repository.ts:791; spec/requirements/02-project-access.md:77: 静的照合
- CASE|tests/unit/role-permission-mutation.test.ts|657|残す|作成者自身または別Adminが作成者を降格できると固定Admin要件に反する|src/control-server/persistence/membership-repository.ts:748; spec/requirements/02-project-access.md:77: 静的照合
- CASE|tests/unit/role-permission-mutation.test.ts|713|残す|最後の有効Adminの降格を許すとProjectの管理主体を失う|src/control-server/persistence/membership-repository.ts:791; spec/requirements/02-project-access.md:77: 静的照合
- CASE|tests/unit/role-permission-mutation.test.ts|735|残す|古いMembership versionによる更新が通ると並行変更を上書きし得る|src/control-server/persistence/membership-repository.ts:772; src/control-server/persistence/membership-repository.ts:790: 静的照合
- CASE|tests/unit/role-permission-mutation.test.ts|753|残す|監査書込み失敗時にRole変更が残ると変更と監査が分離する|src/control-server/persistence/membership-repository.ts:812; src/control-server/persistence/membership-repository.ts:815: 静的照合
- CASE|tests/unit/role-permission-mutation.test.ts|771|残す|直列化競合を通常の競合拒否に変換できないと並行操作が予期せぬエラーになる|src/control-server/authorization/role-permission-mutation.ts:881; src/control-server/persistence/membership-repository.ts:815: 静的照合
- CASE|tests/unit/role-permission-mutation.test.ts|793|残す|固定Permissionへの旧変更経路が書込みを再開すると固定権限が変わる|src/control-server/authorization/role-permission-mutation.ts:934; spec/requirements/02-project-access.md:69: 静的照合
- CASE|tests/unit/role-permission-mutation.test.ts|826,856,876,899|未判定|固定Permission拒否の入力条件や依存障害が793行のケースで代替できるか、入力検証と実際の依存呼出しを個別に比較する必要がある|tests/unit/role-permission-mutation.test.ts:793; src/control-server/authorization/role-permission-mutation.ts:934: 静的照合
- CASE|tests/unit/role-permission-mutation.test.ts|997|残す|Project作成時の標準Roleと権限の初期化が欠けると固定権限の初期状態が崩れる|tests/unit/role-permission-mutation.test.ts:997; spec/requirements/02-project-access.md:69: 静的照合
- CASE|tests/unit/awop-05-02-pairing.test.ts|337|残す|発行したコードの平文保存やサーバー側の所有者・期限情報の欠落を検出する|src/control-server/persistence/pairing-code-store.ts:524; spec/requirements/05-local-runner.md:40: 静的照合
- CASE|tests/unit/awop-05-02-pairing.test.ts|366|未判定|メモリfixture固有の分離とコピーを検査しているが、他のテストがその性質に依存する範囲の確認が必要|tests/unit/awop-05-02-pairing.test.ts:366: 静的照合
- CASE|tests/unit/awop-05-02-pairing.test.ts|402|残す|期限境界と単純consumeの再利用拒否が壊れると期限切れコードを受け付け得る。ただし登録経路は別途確認が必要|src/control-server/persistence/pairing-code-store.ts:603; src/control-server/persistence/pairing-code-store.ts:608; src/control-server/pairing-exchange.ts:319; spec/requirements/05-local-runner.md:40: 静的照合
- CASE|tests/unit/awop-05-02-pairing.test.ts|427|残す|改変、異なるorigin、古いgenerationを受理すると別文脈でコードを消費し得る|src/control-server/persistence/pairing-code-store.ts:560; src/control-server/persistence/pairing-code-store.ts:601: 静的照合
- CASE|tests/unit/awop-05-02-pairing.test.ts|447|残す|同時consumeで複数成功すると一回限りの消費が崩れる。メモリfixtureの検査であり実DB競合の証明ではない|src/control-server/persistence/pairing-code-store.ts:613; spec/requirements/05-local-runner.md:44: 静的照合
- CASE|tests/unit/awop-05-02-pairing.test.ts|468|残す|単純consumeの直列化競合が敗者として扱われなければ利用者に不要な障害が生じる|src/control-server/persistence/pairing-code-store.ts:649; tests/unit/awop-05-02-pairing.test.ts:468: 静的照合
- CASE|tests/unit/awop-05-02-pairing.test.ts|490|残す|登録失敗時にコードだけ消費されると再試行できない。登録済み結果の再提示は単純consumeの再利用拒否とは別経路|src/control-server/persistence/pairing-code-store.ts:657; src/control-server/persistence/pairing-code-store.ts:704; src/control-server/pairing-exchange.ts:319: 静的照合
- CASE|tests/unit/awop-05-02-pairing.test.ts|555|残す|登録途中のRestore Generation変更後に登録と消費が残ると復元前の認証状態を引き継ぎ得る|tests/unit/awop-05-02-pairing.test.ts:555; src/control-server/persistence/pairing-code-store.ts:716: 静的照合
- CASE|tests/unit/awop-05-02-pairing.test.ts|587|残す|クライアント指定の所有者等を受理すると別ユーザーへの紐付けにつながる|src/control-server/pairing-exchange.ts:224; src/control-server/pairing-exchange.ts:288: 静的照合
- CASE|tests/unit/awop-05-02-pairing.test.ts|625,648,665,717,737,755,792|未判定|各入力・障害・保存状態に対する現行製品経路と近い代替テストの照合が不足しており、削除に必要な代替を特定できていない|tests/unit/awop-05-02-pairing.test.ts:625; src/control-server/pairing-exchange.ts:236; src/control-server/persistence/pairing-code-store.ts:300: 静的照合
- CASE|tests/integration/awop-05-11-c6-live-transport.test.ts|64,84,2110,2162,2202,2282,2326,2386,2424,2509,2670,2728,2753,2841,2959,2990,3211,3258,3313,3451,3517,3529,3655|未判定|fixtureまたは診断の故障が実接続ケースの観測・機密情報保護に与える影響と、個々の近い代替をまだ照合できていない|tests/integration/awop-05-11-c6-live-transport.test.ts:64; tests/integration/awop-05-11-c6-live-transport.test.ts:1929; tests/integration/awop-05-11-c6-live-transport.test.ts:3822: 静的照合
- CASE|tests/integration/awop-05-11-c6-live-transport.test.ts|3822|残す|実Runnerサービスとloopback TLSを通じたTask受領および古い・異なる主体のメッセージ拒否を確認する経路で、診断helperの単体ケースでは代替できない|tests/integration/awop-05-11-c6-live-transport.test.ts:3822; src/control-server/runner-transport/task-transport.ts:1077; spec/requirements/05-local-runner.md:141: 静的照合。実行は未実施

## Findings

- 報告（未検証）: 単純consumeとconsumeAndRegisterは異なる経路であり、後者は登録済みRunnerについて同一結果の再提示を扱う。片方の再利用テストを他方の代替とは扱っていない。
- 報告（未検証）: 610行は追加Role更新の呼出し回数を確認するが、それ自体は保存済み権限が失効したことの証明ではない。
- 報告（未検証）: Live transportの診断テストを一括削除可能とは判断していない。診断の誤分類と機密情報の露出は、それぞれ実接続テストの可観測性に影響し得る。

## Follow-up

- 未判定の宣言について、それぞれテスト本体、製品または診断の呼出し元、削除時の具体的な代替テストを限定して照合する。特に固定Permissionの入力条件、追加Roleの実際の失効、Live transportの診断出力を確認する。

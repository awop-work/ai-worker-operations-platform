# test-case-audit2-cp-runner-delivery-and-pairing-2 実行Summary

- Task: test-case-audit2-cp-runner-delivery-and-pairing-2
- Worker: slot-1
- Attempt: 6bf7230b-90a8-4cad-b7fd-7960535df62f
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:09:54.808Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f で指定された27宣言を静的に照合した。26宣言は残す判断、1宣言は必要な検証を移した後に削除可能と判断した。テスト実行やリポジトリの変更は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 指定コミットと一致。
- CASE|tests/unit/awop-05-10-r6-c2-download-response-serialization.test.ts|47|残す|両Settings応答が正式な相対DMG URLと配布不可状態を返せないと導入案内が壊れる。78行の統合先にもなる|src/app/api/projects/[projectId]/settings/route-serialization.ts:316、src/app/api/projects/[projectId]/settings/personal-runner-route-serialization.ts:103、requirements/05-local-runner.md:34: 静的照合
- CASE|tests/unit/awop-05-10-r6-c2-download-response-serialization.test.ts|60|残す|URLがZIP、別Version、外部URL等の場合に両serializerが拒否しなければ不正な配布先を返し得る。parser単体とProject GETの外部URLケースだけでは両応答境界を代替しない|src/control-server/runner-distribution/runner-release-metadata.ts:76、tests/unit/awop-05-10-r6-c0-runner-release-metadata.test.ts:43、tests/unit/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts:378: 静的照合
- CASE|tests/unit/awop-05-10-r6-c2-download-response-serialization.test.ts|78|統合後削除可|47行と同じ有効配布物を両serializerへ渡す。削除前に47行へparserを通したdistribution全体のdeepEqualを両応答分追加し、既存のunavailable検証も維持する。URLだけの比較ではchecksum等の欠落を検出できない|tests/unit/awop-05-10-r6-c2-download-response-serialization.test.ts:47、tests/unit/awop-05-10-r6-c2-download-response-serialization.test.ts:78、src/control-server/runner-distribution/runner-release-metadata.ts:110: 静的照合。代替追加は未実施。
- CASE|tests/unit/awop-05-10-r7-pairing-codes.test.ts|88|残す|認証済みOwnerの発行で本人ID、コード、有効期限、Server URL、no-storeが正しく伝わらなければ登録不能またはコード露出につながる|src/app/api/runner/v1/pairing-codes/route.ts:53、src/app/api/runner/v1/pairing-codes/route.ts:105、requirements/05-local-runner.md:40: 静的照合
- CASE|tests/unit/awop-05-10-r7-pairing-codes.test.ts|101|残す|Session欠落、CSRF欠落、Owner指定を含むbodyを拒否しないと他人名義の発行や不正な発行が可能になる。初回発行route固有の境界|src/app/api/runner/v1/pairing-codes/route.ts:71、src/app/api/runner/v1/pairing-codes/route.ts:85、src/app/api/runner/v1/pairing-codes/route.ts:93: 静的照合
- CASE|tests/unit/awop-05-10-r7-pairing-codes.test.ts|122|残す|再認証の成功、明示拒否、偽装例外、予期せぬ障害のHTTP分類が崩れると再登録や障害判定を誤る|src/app/api/runner/v1/reauthenticate/route.ts:12、requirements/05-local-runner.md:48: 静的照合
- CASE|tests/unit/awop-05-10-r7-pairing-codes.test.ts|146|残す|再認証コード発行でSession、CSRF、Owner拒否、対象Runner不一致、保存障害の扱いが崩れると不正発行や誤った成功応答につながる。初回発行の権限テストとは別routeである|src/app/api/runner/v1/reauthentication-codes/route.ts:54、tests/unit/awop-05-10-r7-pairing-codes.test.ts:101: 静的照合
- CASE|tests/unit/awop-05-11-c3-artifact-production-wiring.test.ts|82|残す|本番Volumeを再生成した際に暗号化本文の保存・復号・削除が壊れると再起動後のArtifact利用や秘密保持に影響する|src/control-server/persistence/artifact-production-volume.ts:141、requirements/13-decisions.md:98: 静的照合
- CASE|tests/unit/awop-05-11-c3-artifact-production-wiring.test.ts|115|残す|不正内容、アクセス不能、rename失敗などで固定エラー化や一時ファイル整理が壊れると内部詳細の露出や保存失敗後の残骸につながる|src/control-server/persistence/artifact-production-volume.ts:141、tests/unit/awop-05-11-c3-artifact-production-wiring.test.ts:127: 静的照合
- CASE|tests/unit/awop-05-11-c3-artifact-production-wiring.test.ts|170|残す|Volumeのみ設定しArtifact鍵がない本番構成を受け入れると保存経路が不完全な状態で起動し得る|src/auth/server-production-runtime.ts:829、src/auth/server-production-runtime.ts:973: 静的照合
- CASE|tests/unit/awop-05-11-c3-artifact-production-wiring.test.ts|203|残す|Artifact鍵とBackup鍵が同じ本番構成を拒否できないと鍵分離要件を破る|src/auth/server-production-runtime.ts:862、src/auth/server-production-runtime.ts:875、requirements/13-decisions.md:98: 静的照合
- CASE|tests/unit/awop-05-11-c3-artifact-production-wiring.test.ts|234|残す|Volumeとcredential directoryがsymlink経由で同一または包含関係にある構成を見逃すと秘密とArtifact保存領域の分離が崩れる|src/auth/server-production-runtime.ts:802、src/auth/server-production-runtime.ts:849、requirements/13-decisions.md:98: 静的照合
- CASE|tests/unit/awop-05-11-c6-r1-owner-bridge.test.ts|47|残す|別module instanceのinstrumentationと登録routeがprocess ownerを共有できないと本番routeが依存関係を得られず、置換可能になるとruntime境界も崩れる。登録結果のHTTP分類も同宣言内で確認する|src/instrumentation.ts:17、src/instrumentation.ts:178、tests/unit/awop-05-11-c6-r1-owner-bridge.test.ts:124: 静的照合
- CASE|tests/unit/awop-runner-bearer-route-outcomes.test.ts|99|残す|Session接続とRemote Cancelの各入口で欠落・不正Bearer、成功、依存障害、JSON解析の優先順位が崩れると認証拒否または障害分類を誤る。各routeが独立して実装されている|src/app/api/runner/v1/session/connect/route.ts:21、src/app/api/runner/v1/remote-cancel/results/route.ts:21、src/app/api/runner/v1/remote-cancel/claim/route.ts:17: 静的照合
- CASE|tests/unit/awop-runner-bearer-route-outcomes.test.ts|127|残す|認証処理が明示的にnullを返した際にSession接続またはcredential lifecycleが成功や503になると失効時の応答が誤る。99行は主にBearer形式と例外を検証する|src/app/api/runner/v1/session/connect/route.ts:33、src/app/api/runner/v1/credentials/route.ts:36、tests/unit/awop-runner-bearer-route-outcomes.test.ts:99: 静的照合
- CASE|tests/unit/awop-runner-bearer-route-outcomes.test.ts|138|残す|Remote Cancelの認証がnullを返した場合にtransportを呼ぶと失効Runnerからの処理が進み得る。127行は別の認証入口を検証する|src/app/api/runner/v1/remote-cancel/results/route.ts:29、src/app/api/runner/v1/remote-cancel/post-revert-confirmations/route.ts:26、tests/unit/awop-runner-bearer-route-outcomes.test.ts:127: 静的照合
- CASE|tests/unit/awop-runner-bearer-route-outcomes.test.ts|151|残す|古いCancel結果、無効確認、偽装された例外、内部障害を区別できないとRunnerが競合を誤認し内部情報が露出し得る|src/app/api/runner/v1/remote-cancel/results/route.ts:36、src/app/api/runner/v1/remote-cancel/post-revert-confirmations/route.ts:30、requirements/07-conflict-and-gates.md:323: 静的照合
- CASE|tests/unit/awop-runner-bearer-route-outcomes.test.ts|195|残す|credential lifecycleはBearerなしを許す一方、不正形式は交換credentialの読取前に拒否する。通常Bearer必須routeのテストでは代替できず、更新・解除の応答にも影響する|src/app/api/runner/v1/credentials/route.ts:15、src/app/api/runner/v1/credentials/route.ts:22、requirements/05-local-runner.md:70: 静的照合
- CASE|tests/unit/awop-runner-bearer-route-outcomes.test.ts|222|残す|Conversation結果の不正入力、認証、正常受理、操作競合の順序と分類が壊れると無効結果の受理やRunnerの誤再試行につながる|src/app/api/runner/v1/conversation/delivery/route.ts:27、src/app/api/runner/v1/conversation/route-support.ts:33、requirements/02-project-access.md:89: 静的照合
- CASE|tests/unit/awop-runner-bearer-route-outcomes.test.ts|260|残す|Conversation claimの入力不正と古いSessionが400と409に分類されないとRunnerが再接続や再試行を誤る。deliveryは別入口|src/app/api/runner/v1/conversation/claim/route.ts:25、src/app/api/runner/v1/conversation/route-support.ts:33、tests/unit/awop-runner-bearer-route-outcomes.test.ts:222: 静的照合
- CASE|tests/unit/runner-task-read-context-conflict.test.ts|23|残す|setup結果の権限拒否、対象不存在、競合がHTTP 403、404、409へ正しく写像されないとRunnerが復旧方法を誤る。この行は3ケースを生成する|src/app/api/runner/v1/repository-bindings/route-implementation.ts:29、src/control-server/runner-transport/runner-repository-setup.ts:98: 静的照合
- CASE|tests/unit/runner-task-read-context-conflict.test.ts|29|残す|read操作のtransaction callback内で一時競合が起きた際に新しいtransactionで再検証しないと一時的なDB競合で読取不能になる。68行はcommit時の競合で別分岐|src/control-server/runner-transport/runner-repository-setup.ts:126、src/control-server/runner-transport/runner-repository-setup.ts:156、tests/unit/runner-task-read-context-conflict.test.ts:68: 静的照合
- CASE|tests/unit/runner-task-read-context-conflict.test.ts|34|残す|callback内競合が続く場合に3回で打ち切らなければ無限再試行や誤った結果となる。68行はtransaction終了時の競合|src/control-server/runner-transport/runner-repository-setup.ts:129、src/control-server/runner-transport/runner-repository-setup.ts:156、tests/unit/runner-task-read-context-conflict.test.ts:68: 静的照合
- CASE|tests/unit/runner-task-read-context-conflict.test.ts|39|残す|通常の権限障害を競合として再試行せず、callback内の認可変更競合も自動再試行しないことが必要。終了時競合を扱う68行とは例外発生箇所が異なる|src/control-server/runner-transport/runner-repository-setup.ts:108、src/control-server/runner-transport/runner-repository-setup.ts:129、tests/unit/runner-task-read-context-conflict.test.ts:68: 静的照合
- CASE|tests/unit/runner-task-read-context-conflict.test.ts|48|残す|callback内の既知DB競合とその他の障害を誤分類すると本来伝播すべき障害が409に隠れる、または競合が障害扱いになる|src/control-server/runner-transport/runner-repository-setup.ts:129、tests/unit/runner-task-read-context-conflict.test.ts:49: 静的照合
- CASE|tests/unit/runner-task-read-context-conflict.test.ts|68|残す|transaction終了時の競合でread再試行、上限、mutation非再試行と未commit状態が崩れると不必要な失敗や変更の重複につながる。callback内競合の29、34、39行とは別catch経路|src/control-server/runner-transport/runner-repository-setup.ts:143、src/control-server/runner-transport/runner-repository-setup.ts:148、src/control-server/runner-transport/runner-repository-setup.ts:156: 静的照合
- CASE|tests/unit/runner-task-read-context-conflict.test.ts|97|残す|未知の終了エラーやsavepoint rollback／release中の競合を通常の認可拒否や再試行に変換するとtransaction失敗が隠れる|src/control-server/runner-transport/runner-repository-setup.ts:143、src/control-server/runner-transport/runner-repository-setup.ts:148、tests/unit/runner-repository-setup.test.ts:169: 静的照合

## Findings

- 報告（未検証）: 観察: 初回Pairing Codeと再認証CodeはともにBrowser SessionとCSRFを検査するが、別々のrouteに実装されており、後者は対象Runnerとの一致とOwner拒否も扱うため、片方のテストだけでは他方の境界を保証しない。
- 報告（未検証）: 観察: Runner Bearer検証も複数routeに重複するが、認証結果nullの扱いとtransport呼出しは各routeに存在する。共通化後に同等の入口検証を維持する変更なしに、テストを重複として削除する根拠はない。
- 報告（未検証）: 提案: 配布serializerの78行だけは、47行へ両応答のdistribution全体比較を移した後に削除できる。代替の追加は今回の読み取り専用スコープ外。
- 報告（未検証）: 未解決事項: なし。判定は静的な経路・近接テストの比較に基づき、実行結果を示すものではない。

## Follow-up

- なし

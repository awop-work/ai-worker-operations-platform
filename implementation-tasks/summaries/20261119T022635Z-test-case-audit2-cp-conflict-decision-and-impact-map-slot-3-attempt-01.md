# test-case-audit2-cp-conflict-decision-and-impact-map 実行Summary

- Task: test-case-audit2-cp-conflict-decision-and-impact-map
- Worker: slot-3
- Attempt: 8be8f117-73df-4c2f-a2d2-4a91aa57d704
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T02:26:35.562Z

## 実行結果

固定コミットの42宣言を静的に照合した。製品経路と近接テストの差を確認できたものは判定し、旧変換・結果順序・DB保存までの代替検証を確認できなかったものは未判定とした。テストは実行していない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git cat-file -t e093d39b45979b5e05303a6bb7f6600b8e4b0c6f: HEADは指定コミットと一致。静的調査のみで、DBや実Appへの操作は行っていない。
- CASE|tests/unit/awop-07-03-conflict-decision-application.test.ts|254|削除可|保持中Reservationによる再開許可。実DBを使う代替が同じWAITING_RESUMEの許可を検証する|tests/integration/awop-07-03-conflict-decision-apply.test.ts:368,378,384: 静的比較
- CASE|tests/unit/awop-07-03-conflict-decision-application.test.ts|270|未判定|不正・重複Reservationの拒否とgetter読取順。通常のDB行で重複が可能か、読取順が製品上必要かをDB制約と呼出元で追加確認する必要がある|tests/unit/awop-07-03-conflict-decision-application.test.ts:270; src/control-server/conflict/conflict-decision-application.ts:1066: 静的比較
- CASE|tests/unit/awop-07-03-conflict-decision-application.test.ts|296|削除可|初回受領でReservationがまだない場合の許可。代替は実DBトランザクションで許可後の取得も確認する|tests/integration/awop-07-03-conflict-decision-apply.test.ts:164,194,200,201: 静的比較
- CASE|tests/unit/awop-07-03-conflict-decision-application.test.ts|310|統合後削除可|復旧前のDecisionを両phaseで拒否し、現行Generationを許可する。DB代替は両phaseの旧Generation拒否を検証するが、現行Generationの両phase許可を同じ条件で確認していないため、代替に追加する|tests/unit/awop-07-03-conflict-decision-application.test.ts:337; tests/integration/awop-07-03-conflict-decision-apply.test.ts:294,337: 静的比較
- CASE|tests/unit/awop-07-03-conflict-decision-application.test.ts|367|削除可|呼出側がDecision結果やGenerationを偽装しても保存値を使う。実DB代替が結果と復旧後Generationの偽装をそれぞれ検証する|tests/integration/awop-07-03-conflict-decision-apply.test.ts:244,275,294,337: 静的比較
- CASE|tests/unit/awop-07-03-conflict-decision-application.test.ts|426|残す|初回phaseでも既存Reservationの状態情報がない場合は拒否する。無条件に許可すると既存予約を再確認せず受領し得る|tests/unit/awop-07-03-conflict-decision-application.test.ts:426; src/control-server/conflict/conflict-decision-application.ts:1066; requirements/07-conflict-and-gates.md:178: 静的比較
- CASE|tests/unit/awop-07-03-conflict-decision-application.test.ts|440|残す|再開時にTaskのReservationが消失した場合、再評価を要求する。保持すべき変更範囲なしで再開する故障を検出する|tests/unit/awop-07-03-conflict-decision-application.test.ts:440; requirements/07-conflict-and-gates.md:178; requirements/03-request-contract.md:58: 静的比較
- CASE|tests/unit/awop-07-03-conflict-decision-application.test.ts|457|残す|Snapshotと状態レコードのReservation revisionが食い違う場合に拒否する。DB側の競合テストはSnapshot自体の変更を検証しており条件が異なる|tests/unit/awop-07-03-conflict-decision-application.test.ts:457; tests/integration/awop-07-03-conflict-decision-apply.test.ts:368: 静的比較
- CASE|tests/unit/awop-07-03-conflict-decision-application.test.ts|477|残す|判定後のTask、Map、Queue、Claim、Reservationの変更を再評価に変える。古い判定による受領や順序逆転を防ぐ|tests/unit/awop-07-03-conflict-decision-application.test.ts:477; requirements/07-conflict-and-gates.md:178: 静的比較
- CASE|tests/unit/awop-07-03-conflict-decision-application.test.ts|502|統合後削除可|同一revisionでもRELEASEDなら再開不可。DB代替はstatusと同時にversionを増やすため、同一revisionでも拒否する条件を代替に追加する|tests/unit/awop-07-03-conflict-decision-application.test.ts:502; tests/integration/awop-07-03-conflict-decision-apply.test.ts:397,422: 静的比較
- CASE|tests/unit/awop-07-03-conflict-decision-application.test.ts|522|統合後削除可|確定競合を受領不可として返す。実DB代替は拒否とcodeを確認するがeligibleと再評価不要の返却値を確認していないため、必要な返却契約を代替に追加する|tests/unit/awop-07-03-conflict-decision-application.test.ts:522; tests/integration/awop-07-03-conflict-decision-apply.test.ts:244,284: 静的比較
- CASE|tests/unit/awop-07-03-conflict-decision-application.test.ts|541|残す|Web受領後のWAITING再開で、元のactor、回答、safe stopの来歴が不一致なら拒否する。これらがすり替わると不正な再開が通る|tests/unit/awop-07-03-conflict-decision-application.test.ts:541,590; src/control-server/task-assignment/queue/waiting-task-authoritative-state.ts:484: 静的比較
- CASE|tests/unit/awop-07-01-conflict-input.test.ts|49|残す|検証済み入力のMapNode識別情報とネストされた状態を保持する。入力が後から変わるとDecisionのSnapshotと判定対象が食い違う|tests/unit/awop-07-01-conflict-input.test.ts:49; src/control-server/conflict/conflict-input.ts:497,827: 静的比較
- CASE|tests/unit/awop-07-01-conflict-input.test.ts|72|未判定|getterが例外を投げるProxy固有条件。通常のDB由来入力にこの条件が到達するか、例外分類の製品上の影響を確認する必要がある|tests/unit/awop-07-01-conflict-input.test.ts:72; src/control-server/conflict/conflict-input.ts:781: 静的比較
- CASE|tests/unit/awop-07-01-conflict-input.test.ts|83|残す|必須version情報欠落や不正なNode識別子を拒否する。欠けた情報でhashを作ると変更の検出漏れにつながる|tests/unit/awop-07-01-conflict-input.test.ts:83; src/control-server/conflict/conflict-input.ts:497,781,861: 静的比較
- CASE|tests/unit/awop-07-01-conflict-input.test.ts|116|残す|別ProjectのMap Version混入を拒否する。異なるProjectを競合比較すると境界を越えた情報が混ざる|tests/unit/awop-07-01-conflict-input.test.ts:116; requirements/07-conflict-and-gates.md:122: 静的比較
- CASE|tests/unit/awop-07-01-conflict-input.test.ts|123|残す|入力に含まれないRepositoryへのImpact参照を拒否する。不整合な影響対象で競合を判定する故障を検出する|tests/unit/awop-07-01-conflict-input.test.ts:123; src/control-server/conflict/conflict-input.ts:781: 静的比較
- CASE|tests/unit/awop-07-01-conflict-input.test.ts|135|残す|対象外Task参照をhash前に拒否する。検証を通らない入力からDecision identityを作る故障を検出する|tests/unit/awop-07-01-conflict-input.test.ts:135; src/control-server/conflict/conflict-input.ts:861: 静的比較
- CASE|tests/unit/awop-07-01-conflict-input.test.ts|144|残す|同じpath集合やobjectの列挙順が変わってもhashを維持する。順序だけでDecisionが古いと判定される故障を検出する。ただし単一要素配列のreverseは複数要素の順序を検証していない|tests/unit/awop-07-01-conflict-input.test.ts:144; src/control-server/conflict/conflict-input.ts:691,714: 静的比較
- CASE|tests/unit/awop-07-01-conflict-input.test.ts|162|残す|MapNode identityKey変更がhashへ反映される。反映漏れは別対象への変更を古い判定で通す|tests/unit/awop-07-01-conflict-input.test.ts:162; src/control-server/conflict/conflict-input.ts:497,861: 静的比較
- CASE|tests/unit/awop-07-01-conflict-input.test.ts|180|残す|digest利用不可または失敗時に内部例外をそのまま返さず安全なErrorにする。障害詳細の露出を検出する|tests/unit/awop-07-01-conflict-input.test.ts:180; src/control-server/conflict/conflict-input.ts:844: 静的比較
- CASE|tests/unit/awop-07-01-conflict-input.test.ts|200|残す|Decision IDがhashを使いraw入力を含まないことを確認する。IDの記録や返却時に入力内容が露出する故障を検出する|tests/unit/awop-07-01-conflict-input.test.ts:200; src/control-server/conflict/conflict-input.ts:872: 静的比較
- CASE|tests/unit/awop-08-05-impact-map-contract.test.ts|110|残す|関連Nodeの選択と危険なscope path拒否。範囲外の解析対象をSupervisorへ渡す故障を検出する|tests/unit/awop-08-05-impact-map-contract.test.ts:110; requirements/08-maps.md:217: 静的比較
- CASE|tests/unit/awop-08-05-impact-map-contract.test.ts|135|残す|既存Nodeと提案Nodeを区別し、提案にserver所有IDを受け入れない。未確定案を既存実体として扱う故障を検出する|tests/unit/awop-08-05-impact-map-contract.test.ts:135; requirements/12-acceptance-scenarios.md:109: 静的比較
- CASE|tests/unit/awop-08-05-impact-map-contract.test.ts|159|残す|Project、Task、Map Versionへの関連付けと旧Version拒否。別の基準Versionへ提案を結び付ける故障を検出する|tests/unit/awop-08-05-impact-map-contract.test.ts:159; src/control-server/analysis/impact-map-contract.ts:829: 静的比較
- CASE|tests/unit/awop-08-05-impact-map-contract.test.ts|181|残す|既存の意味IDを新規提案として再作成する場合を拒否する。重複した意味Nodeが競合判定や関連付けを分断する故障を検出する|tests/unit/awop-08-05-impact-map-contract.test.ts:181; src/control-server/analysis/change-set-draft-ingress.ts:230: 静的比較
- CASE|tests/unit/awop-08-05-impact-map-contract.test.ts|220|残す|Code GraphからImpactへの逆向き提案を拒否する。関係の向きが反転すると後続の関連解釈が変わる|tests/unit/awop-08-05-impact-map-contract.test.ts:220; src/control-server/analysis/impact-map-contract.ts:829: 静的比較
- CASE|tests/unit/awop-08-05-impact-map-contract.test.ts|245|残す|選択範囲外Nodeや存在しない関係の削除を拒否する。無関係なMap要素を参照・変更する故障を検出する|tests/unit/awop-08-05-impact-map-contract.test.ts:245; src/control-server/analysis/impact-map-contract.ts:868: 静的比較
- CASE|tests/unit/awop-08-05-impact-map-contract.test.ts|276|未判定|null入力の失敗と失敗objectの凍結。凍結が製品経路上の安全性に必要か、呼出側で失敗値が変更され得るかの確認が不足する|tests/unit/awop-08-05-impact-map-contract.test.ts:276; src/control-server/analysis/supervisor-impact-draft.ts:144: 静的比較
- CASE|tests/unit/awop-08-05-impact-map-contract.test.ts|285|残す|Supervisor結果によるserver所有fieldの指定、および選択されたProject等との不一致を拒否する。境界外データや所有IDの注入を防ぐ|tests/unit/awop-08-05-impact-map-contract.test.ts:285; src/control-server/analysis/impact-map-contract.ts:772,829: 静的比較
- CASE|tests/unit/awop-08-05-impact-map-contract.test.ts|301|残す|workflow証明のGenerationに文字列、負数、非整数、非有限数を受け入れない。復旧世代の検証を不正な値で曖昧にする故障を検出する|tests/unit/awop-08-05-impact-map-contract.test.ts:301; requirements/10-deployment-and-quality.md:134: 静的比較
- CASE|tests/unit/awop-08-05-impact-map-contract.test.ts|315|未判定|不正な先行Nodeの後のgetterを読まない順序。通常のJSON結果にはgetterがないため、この順序が実製品上必要か確認が不足する|tests/unit/awop-08-05-impact-map-contract.test.ts:315; src/control-server/analysis/impact-map-contract.ts:802: 静的比較
- CASE|tests/unit/awop-08-05-supervisor-impact-draft.test.ts|84|統合後削除可|Supervisor用contextへの変換でTaskとNodeを維持する。共通contractの検査だけではSupervisor側の変換を通らないため、continuation側で変換結果のProject、Task、Nodeを明示検証してから削除する|tests/unit/awop-08-05-supervisor-impact-draft.test.ts:84; src/control-server/analysis/supervisor-impact-draft.ts:140; tests/unit/awop-04-13-result-continuation.test.ts:1480: 静的比較
- CASE|tests/unit/awop-08-05-supervisor-impact-draft.test.ts|95|残す|Supervisor入口で全Repository相当のpathを拒否する。共通テストの親ディレクトリpathとは異なる入力で、変換後の拒否codeも確認する|tests/unit/awop-08-05-supervisor-impact-draft.test.ts:95; tests/unit/awop-08-05-impact-map-contract.test.ts:110; src/control-server/analysis/supervisor-impact-draft.ts:144: 静的比較
- CASE|tests/unit/awop-08-05-supervisor-impact-draft.test.ts|100|統合後削除可|Supervisor入口で既存・提案Nodeの順序とserver所有ID拒否を確認する。共通parserの同じ条件に加え、Supervisor入口のエラー変換と出力順を代替へ追加する|tests/unit/awop-08-05-supervisor-impact-draft.test.ts:100; tests/unit/awop-08-05-impact-map-contract.test.ts:135; src/control-server/analysis/supervisor-impact-draft.ts:164: 静的比較
- CASE|tests/unit/awop-08-05-supervisor-impact-draft.test.ts|108|統合後削除可|Supervisor経由の範囲外Node拒否。continuationの代替は失敗のみ確認するため、NODE_NOT_FOUNDへの変換も確認してから削除する|tests/unit/awop-08-05-supervisor-impact-draft.test.ts:108; tests/unit/awop-04-13-result-continuation.test.ts:1489; src/control-server/analysis/supervisor-impact-draft.ts:205: 静的比較
- CASE|tests/unit/awop-08-05-supervisor-impact-draft.test.ts|113|残す|Supervisor結果の既存Nodeが別Projectを指定した場合に拒否する。共通parserの所有field拒否とは返却codeとSupervisor変換経路が異なる|tests/unit/awop-08-05-supervisor-impact-draft.test.ts:113; src/control-server/analysis/supervisor-impact-draft.ts:196,205: 静的比較
- CASE|tests/unit/awop-08-05-supervisor-impact-draft.test.ts|118|残す|期待する基準Map VersionとcontextのVersionが異なればSupervisor経由で拒否する。旧MapへのDraft作成を防ぐ|tests/unit/awop-08-05-supervisor-impact-draft.test.ts:118; src/control-server/analysis/supervisor-impact-draft.ts:187: 静的比較
- CASE|tests/unit/awop-08-05-supervisor-impact-draft.test.ts|123|未判定|失効済みProxyによる例外を変換せず伝播する条件。通常のJSONやDB入力から到達するか、障害時の観測への影響を確認する必要がある|tests/unit/awop-08-05-supervisor-impact-draft.test.ts:123; src/control-server/analysis/supervisor-impact-draft.ts:144: 静的比較
- CASE|tests/unit/awop-08-05-supervisor-impact-draft.test.ts|129|残す|Supervisorに必要なRepositoryまたはTask Contractの欠落を拒否する。共通contextでは任意の項目をSupervisor境界で必須化するため、共通テストのみでは代替できない|tests/unit/awop-08-05-supervisor-impact-draft.test.ts:129; src/control-server/analysis/supervisor-impact-draft.ts:147: 静的比較
- CASE|tests/unit/awop-08-05-supervisor-impact-draft.test.ts|137|未判定|危険なscopeと必須context欠落が同時にあるときのエラー優先順位。製品の呼出側がこの順位を利用するか確認が不足する|tests/unit/awop-08-05-supervisor-impact-draft.test.ts:137; src/control-server/analysis/supervisor-impact-draft.ts:144: 静的比較
- CASE|tests/unit/awop-08-05-supervisor-impact-draft.test.ts|143|未判定|null入力時の安全な固定messageと失敗値の凍結。messageの外部返却経路と凍結の必要性を確認する必要がある|tests/unit/awop-08-05-supervisor-impact-draft.test.ts:143; src/control-server/analysis/change-set-draft-ingress.ts:113: 静的比較

## Findings

- 報告（未検証）: Supervisorの共通検証はsrc/control-server/analysis/supervisor-impact-draft.ts:144,167,205で呼ばれる。一方、同ファイル:150,208ではSupervisor向けの出力変換があるため、共通contractのテストだけでは変換を含む連携の代替にならない。
- 報告（未検証）: DB代替はtests/integration/awop-07-03-conflict-decision-apply.test.ts:164,244,294,368,397にある。単体テストの模擬TransactionだけではDBの制約や競合安全性を証明できない。
- 報告（未検証）: 結果順序について、tests/unit/awop-08-05-supervisor-impact-draft.test.ts:100はNode順を確認する。旧transformを含む全経路で同じ順序が維持されることは本調査では確認できていない。
- 報告（未検証）: requirementsへの参照はspecリポジトリ、その他の参照はcontrol-planeリポジトリに相対的。未判定の宣言は削除可能と判断していない。

## Follow-up

- 未判定ケースについて、通常入力での到達可能性、エラー順序・凍結の利用箇所、旧transformから保存までの結果順序を限定して確認する。
- 統合後削除可のケースは記載した代替assertionを追加し、必要な専用DB条件で代替テストを検証してから削除を判断する。

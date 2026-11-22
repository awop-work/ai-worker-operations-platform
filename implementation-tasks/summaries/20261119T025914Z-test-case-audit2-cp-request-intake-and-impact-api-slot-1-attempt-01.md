# test-case-audit2-cp-request-intake-and-impact-api 実行Summary

- Task: test-case-audit2-cp-request-intake-and-impact-api
- Worker: slot-1
- Attempt: 3cd3367c-6166-4c0f-8e0f-f7340dda2597
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T02:59:14.721Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の38宣言を判定した。現行の影響確認GETは保存済み結果の読み取りのみで、手動分析のanalyzeを呼ばない。一方、旧Runner結果のacceptはProductionに接続されているため、生成した手動Commandのテストと既存Commandの受信境界を区別した。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 指定コミットと一致。読み取り専用で調査し、テストや実Appは実行していない。
- CASE|tests/unit/request-intake-result-ingress.test.ts|24|残す|同じSnapshotのキー順だけが変わると古い結果と誤認して正常な応答を拒否する|src/control-server/request/request-intake-result-ingress.ts:21: 判定済み
- CASE|tests/unit/request-intake-result-ingress.test.ts|39|残す|会話、質問、許可RepositoryまたはEvidenceが変わった後に古い結果を適用する恐れがある|src/control-server/request/request-intake-result-ingress.ts:21; requirements/03-request-contract.md:86: 判定済み
- CASE|tests/unit/request-intake-result-ingress.test.ts|78|残す|別Projectの結果がTransactionに到達すると他Projectの情報や状態に影響し得る|src/control-server/request/request-intake-result-ingress.ts:85; tests/unit/request-intake-result-ingress.test.ts:93: 判定済み
- CASE|tests/unit/request-intake-result-ingress.test.ts|102|残す|予約TokenがHandlerに渡らないと結果適用に失敗し、重複配信が再適用されると副作用が重複する|src/control-server/runner-transport/request-conversation-transport.ts:643; tests/unit/request-intake-result-ingress.test.ts:118: 判定済み
- CASE|tests/unit/request-intake-result-ingress.test.ts|133|残す|Contract Versionの参照欠落、別Project、許可外Repository、存在しないEvidenceを伴う提案を受け入れ得る。単独のValidator試験なのでIngressの結線自体は証明しない|src/control-server/request/request-intake-result-ingress.ts:405; src/control-server/request/supervisor/supervisor-proposal-validation.ts:281; requirements/03-request-contract.md:86: 判定済み
- CASE|tests/unit/request-intake-result-ingress.test.ts|171|残す|初期解析EvidenceのMap、所有種別、状態、世代またはContract Versionが不正でも契約案の根拠として通る恐れがある|tests/unit/request-intake-result-ingress.test.ts:179; src/control-server/request/request-intake-result-ingress.ts:374; requirements/03-request-contract.md:86: 判定済み
- CASE|tests/unit/request-intake-result-ingress.test.ts|220|残す|予約の再取得やロック待機中の期限切れ後に古い処理者が適用すると二重更新が起き得る。実DB側の予約競合試験は近いが、この試験にはロック取得後の時計進行と各識別子の検査がある|src/control-server/persistence/request-conversation-operation-repository.ts:1148; tests/integration/request-intake-conversation.test.ts:280: 判定済み
- CASE|tests/unit/request-intake-result-ingress.test.ts|282|残す|保存済みCommandの内容やRunner Bindingが一致しない再送を同一操作として扱うと誤配送や誤った再利用につながる|src/control-server/persistence/request-conversation-operation-repository.ts:462; tests/unit/request-intake-result-ingress.test.ts:310: 判定済み
- CASE|tests/unit/request-intake-result-ingress.test.ts|332|残す|旧Context 3に理由がない場合の互換性と、Map・許可範囲・世代変更時の失効が崩れると旧結果の誤拒否または誤適用が起きる|src/control-server/request/request-intake-result-ingress.ts:30: 判定済み
- CASE|tests/unit/request-intake-repository-maps.test.ts|9|残す|許可外や古いMapを選ぶ、秘密形のPathや本文をRunnerに渡す、未解析Repositoryを隠すと範囲や機密の境界が壊れる。DB選択条件はモック照合であり実DBの実行結果ではない|src/control-server/request/request-intake-repository-maps.ts:26; src/control-server/request/request-intake-repository-maps.ts:126; requirements/03-request-contract.md:86: 判定済み
- CASE|tests/unit/request-intake-repository-maps.test.ts|32|残す|現実的な大きさのMapを小さい固定件数やバイト数で切り捨てると、影響分析が欠落した情報を完全な情報と扱う|src/control-server/request/request-intake-repository-maps.ts:48; requirements/03-request-contract.md:88: 判定済み
- CASE|tests/unit/request-intake-repository-maps.test.ts|53|残す|許可済みRepositoryが取得不能なのに空Mapとして続行すると影響なしと誤認する。許可範囲が空のときはRepositoryを読まない|src/control-server/request/request-intake-repository-maps.ts:23; src/control-server/request/request-intake-repository-maps.ts:49: 判定済み
- CASE|tests/unit/request-intake-repository-maps.test.ts|59|残す|Map更新中にNodeとEdgeを別Versionから混ぜる、または含まれない端点を公開すると誤った依存関係を分析する|src/control-server/request/request-intake-repository-maps.ts:34; src/control-server/request/request-intake-repository-maps.ts:91: 判定済み
- CASE|tests/unit/request-intake-repository-maps.test.ts|81|残す|有効な長いMetadataの切詰めや上限超過の無言受理は、分析根拠の欠落または資源制限の回避につながる|src/control-server/request/request-intake-repository-maps.ts:129; requirements/03-request-contract.md:88: 判定済み
- CASE|tests/unit/request-intake-repository-maps.test.ts|96|残す|Node上限超過時に部分Snapshotを返すと不完全なMapを根拠として扱う|src/control-server/request/request-intake-repository-maps.ts:61; requirements/03-request-contract.md:88: 判定済み
- CASE|tests/unit/request-intake-repository-maps.test.ts|103|残す|Edge取得の上限超過を検知しないと依存関係が部分的なSnapshotのまま分析され得る。96行は別のNode上限を検査する|src/control-server/request/request-intake-repository-maps.ts:38; src/control-server/request/request-intake-repository-maps.ts:57: 判定済み
- CASE|tests/unit/request-intake-repository-maps.test.ts|110|残す|JSON形式の秘密値を含む説明がRunnerへ漏れる一方、通常の説明まで除外すると分析情報が欠落する|src/control-server/request/request-intake-repository-maps.ts:126; tests/unit/request-intake-repository-maps.test.ts:9: 判定済み
- CASE|tests/unit/request-intake-repository-maps.test.ts|122|残す|未解析、確認待ち、確定Map取得不可を区別できないと不足理由を誤表示する。Draft本文を読み出さないことも確認する|src/control-server/request/request-intake-repository-maps.ts:29; src/control-server/request/request-intake-repository-maps.ts:113: 判定済み
- CASE|tests/unit/request-intake-context.test.ts|9|残す|永続化された本人履歴、許可Repository、限定MetadataをContextに組み立てられないとSupervisorが誤った依頼や範囲を扱う。統合試験は近いが、この試験は安全なEvidence投影を直接観測する|src/control-server/request/request-intake-context.ts:96; tests/integration/request-intake-conversation.test.ts:197: 判定済み
- CASE|tests/unit/request-intake-context.test.ts|71|残す|本人以外のRequestで履歴やBindingを読み進めると未承認Requestの機密が漏れ得る|src/control-server/request/request-intake-context.ts:48; requirements/03-request-contract.md:130: 判定済み
- CASE|tests/unit/request-intake-context.test.ts|105|残す|権限失効後にRequest自体を読み始めると本人確認だけでは防げない情報アクセスが起きる。71行とは拒否条件が異なる|src/control-server/request/request-intake-context.ts:46: 判定済み
- CASE|tests/unit/request-intake-context.test.ts|125|残す|不正なMetadataや許可外RepositoryのEvidenceをContextに含めると不正な根拠や秘密情報をRunnerへ渡し得る|src/control-server/request/request-intake-map-evidence.ts:13; tests/unit/request-intake-context.test.ts:143; requirements/03-request-contract.md:86: 判定済み
- CASE|tests/unit/request-intake-context.test.ts|155|残す|同数の履歴でも本文が変化した場合に古い結果を受け入れると、別の意図に基づく提案が反映される|src/control-server/request/request-intake-context.ts:155; src/control-server/request/request-intake-result-ingress.ts:21: 判定済み
- CASE|tests/unit/request-intake-context.test.ts|172|残す|失敗したRunner応答を会話本文として扱うと次のContext構築が止まる、または誤った履歴が渡る|src/control-server/request/request-intake-context.ts:163; tests/integration/request-intake-conversation.test.ts:767: 判定済み
- CASE|tests/unit/request-intake-context.test.ts|184|残す|時刻順に並べた後の回答OrdinalがSupervisor発言や別の本人発言を指すと質問解決の対応付けが誤る|src/control-server/request/request-intake-context.ts:180; requirements/03-request-contract.md:78: 判定済み
- CASE|tests/unit/request-impact-analysis.test.ts|54|統合後削除可|analyzeによる新規手動開始とpollは現行GETから呼ばれず、生成入力だけで現行入口を証明しない。旧Commandのaccept成功と二重適用防止は実際の保存済み旧Commandを設定した受信テストに移してから削除する|src/app/api/projects/[projectId]/requests/[requestId]/impact-analysis/route-implementation.ts:24; src/control-server/request/request-production-composition.ts:814; requirements/03-request-contract.md:179: 判定済み
- CASE|tests/unit/request-impact-analysis.test.ts|65|削除可|現行GETは手動analyze結果をpollしないため、生成した手動Commandへの制限文の投影は現行の影響表示の観測にならない。保存済み仕様結果の欠落・更新必要はGET側で扱う|src/app/api/projects/[projectId]/requests/[requestId]/impact-analysis/route-implementation.ts:24; tests/api/request-impact-analysis.test.ts:51; requirements/03-request-contract.md:179: 判定済み
- CASE|tests/unit/request-impact-analysis.test.ts|72|統合後削除可|pollの本人・キー・会話変更は現行GETの経路ではないが、既存旧Commandの受信時に会話変更で適用を拒否する境界は必要。保存済み旧Commandを使い拒否と副作用なしを受信経路で観測してから削除する|src/control-server/request/request-impact-analysis.ts:93; src/control-server/request/request-production-composition.ts:814; tests/api/request-impact-analysis.test.ts:63: 判定済み
- CASE|tests/unit/request-impact-analysis.test.ts|85|削除可|手動分析のpollでRunner不在やSession変更を返す検査であり、現行GETの保存済み結果はRunner Offlineでも読める要件と経路が異なる。旧結果受信時のSession検査は92行が扱う|requirements/03-request-contract.md:179; src/app/api/projects/[projectId]/requests/[requestId]/impact-analysis/route-implementation.ts:24; tests/unit/request-impact-analysis.test.ts:92: 判定済み
- CASE|tests/unit/request-impact-analysis.test.ts|92|統合後削除可|RunnerまたはSessionの交換前後で旧結果の適用を拒否する必要があるが、前提Commandは非公開analyzeで生成している。保存済み旧Commandを用いて受信前とTransaction中の交換および適用なしを確認してから削除する|src/control-server/request/request-impact-analysis.ts:103; src/control-server/request/request-impact-analysis.ts:152; src/control-server/request/request-production-composition.ts:814: 判定済み
- CASE|tests/unit/request-impact-analysis.test.ts|109|削除可|現行入口から新規手動分析は開始されず、モックSenderのSetは実際の永続化や同時配送の一意性を証明しない|tests/unit/request-impact-analysis.test.ts:23; tests/unit/request-impact-analysis.test.ts:32; src/app/api/projects/[projectId]/requests/[requestId]/impact-analysis/route-implementation.ts:35; requirements/03-request-contract.md:181: 判定済み
- CASE|tests/unit/request-impact-analysis.test.ts|116|統合後削除可|新しいCommandが存在するとき旧結果のreceiptを確定しない境界は必要。保存済み旧Commandと後続Commandを用いる受信試験で、最新判定とreceipt未確定を直接観測してから削除する。現テストのモックは実DB rollbackを証明しない|src/control-server/request/request-impact-analysis.ts:122; src/control-server/request/request-impact-analysis.ts:128; tests/integration/request-intake-conversation.test.ts:1371: 判定済み
- CASE|tests/api/request-impact-analysis.test.ts|36|残す|仕様Versionを指定したGETの再取得が分析や変更を開始すると余計な処理が走り、保存済み結果の読取専用契約が壊れる|src/app/api/projects/[projectId]/requests/[requestId]/impact-analysis/route-implementation.ts:9; requirements/03-request-contract.md:179: 判定済み
- CASE|tests/api/request-impact-analysis.test.ts|51|残す|未保存と古くなった結果の応答が失われると利用者が不足と更新必要を区別できず、自動解析を誘発し得る|src/app/api/projects/[projectId]/requests/[requestId]/impact-analysis/route-implementation.ts:24; requirements/03-request-contract.md:179: 判定済み
- CASE|tests/api/request-impact-analysis.test.ts|58|残す|保存済み結果に内部識別子やMetadataが付いた場合、APIがそのまま返すと内部情報が漏れる|src/app/api/projects/[projectId]/requests/[requestId]/impact-analysis/route-implementation.ts:27: 判定済み
- CASE|tests/api/request-impact-analysis.test.ts|63|残す|別Owner、別Project、存在しないRequest、権限失効時に保存結果を読めると未承認Requestの存在や内容が漏れる|src/app/api/projects/[projectId]/requests/[requestId]/impact-analysis/route-implementation.ts:15; requirements/03-request-contract.md:130: 判定済み
- CASE|tests/api/request-impact-analysis.test.ts|72|残す|欠落・重複・余分・不正なVersion指定を曖昧に受理すると意図しない保存結果を読み得る|src/app/api/projects/[projectId]/requests/[requestId]/impact-analysis/route-implementation.ts:11: 判定済み
- CASE|tests/api/request-impact-analysis.test.ts|79|残す|依存オブジェクトにreadがない構成を有効と判定すると、GETが実行時に失敗する。36行は正常な依存を使うため構成不備を検出しない|src/app/api/projects/[projectId]/requests/route-implementation.ts:440; tests/api/request-impact-analysis.test.ts:36: 判定済み

## Findings

- 報告（未検証）: 現行要件は仕様と影響を同じ応答・Transactionで保存し、影響確認では保存済み結果だけを読むことを求める。旧Runner応答の受信は引き続き必要であり、手動analyzeで生成したCommandだけを前提とする試験からは分離して判断した（requirements/03-request-contract.md:177、179、181）。
- 報告（未検証）: Map読取のモック試験は選択条件と投影を確認するが、Prismaによる実DB選択やTransaction競合の成功を証明しない。削除後の代替として示した受信試験では、保存済み旧Commandを用い、副作用またはreceiptの状態を直接観測する必要がある。

## Follow-up

- なし

# test-case-audit2-cp-baseline-setup-and-impact 実行Summary

- Task: test-case-audit2-cp-baseline-setup-and-impact
- Worker: slot-3
- Attempt: f3c4633c-3c60-450d-a68d-0d82045727a8
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T02:22:45.777Z

## 実行結果

固定コミットのHEADを確認し、Repository Mapの進捗表示に関する一部のケースを判定した。残りは製品の実入口からの到達性、要件または近接テストとの比較が不足しているため未判定とした。テストは実行していない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: e093d39b45979b5e05303a6bb7f6600b8e4b0c6f
- CASE|tests/unit/project-analysis-setup.test.ts|51|未判定|既存解析の再開時に選択Runnerに対応するBindingを検索する条件と、誤った相関の影響について実入口と代替テストの照合が不足|tests/unit/project-analysis-setup.test.ts:51、src/control-server/persistence/project-dashboard-read-model-reader.ts:975: 未判定
- CASE|tests/unit/project-analysis-setup.test.ts|73|未判定|RepositoryとRunnerの選択時に選択対象のCLIを使う条件と利用者への影響について実入口との照合が不足|tests/unit/project-analysis-setup.test.ts:73、src/control-server/persistence/project-dashboard-read-model-reader.ts:937: 未判定
- CASE|tests/unit/project-analysis-setup.test.ts|86|未判定|無効・別Project・失効済みIDの明示選択と権限失効時にfallbackしない境界について代替テストとの比較が不足|tests/unit/project-analysis-setup.test.ts:86、src/control-server/persistence/project-dashboard-read-model-reader.ts:916: 未判定
- CASE|tests/unit/project-analysis-setup.test.ts|99|未判定|Commit未確認時の開始不可理由が実際の待機表示に及ぼす影響と代替テストの確認が不足|tests/unit/project-analysis-setup.test.ts:99: 未判定
- CASE|tests/unit/project-analysis-setup.test.ts|106|未判定|CLI報告・Session・認証情報の欠落や失効時に開始を抑止する経路と各条件の代替テストの照合が不足|tests/unit/project-analysis-setup.test.ts:106、src/control-server/persistence/project-dashboard-read-model-reader.ts:969: 未判定
- CASE|tests/unit/project-analysis-setup.test.ts|122|未判定|設定GETの認証・選択・キャッシュ制御に障害が生じる場合の実入口と近接テストの比較が不足|tests/unit/project-analysis-setup.test.ts:122: 未判定
- CASE|tests/unit/project-analysis-setup.test.ts|139|未判定|別Repositoryの既存Baselineが選択対象の初期解析を妨げる条件と代替テストの照合が不足|tests/unit/project-analysis-setup.test.ts:139: 未判定
- CASE|tests/unit/project-analysis-setup.test.ts|150|未判定|明示されたRepositoryとRunnerの組合せが不許可またはCLI利用不可の場合のPOSTから委譲までの照合が不足|tests/unit/project-analysis-setup.test.ts:150: 未判定
- CASE|tests/unit/project-analysis-setup.test.ts|182|未判定|委譲先OwnerのProject権限失効とCLI詳細の公開範囲について実際のレスポンス経路と代替テストの照合が不足|tests/unit/project-analysis-setup.test.ts:182、src/control-server/persistence/project-dashboard-read-model-reader.ts:944: 未判定
- CASE|tests/unit/project-analysis-setup.test.ts|198|未判定|本番構成で既存相関の再開と新規発行を区別する条件について発行先までの照合が不足|tests/unit/project-analysis-setup.test.ts:198、src/auth/server-bootstrap.ts:1911: 未判定
- CASE|tests/unit/project-analysis-setup.test.ts|233|未判定|期限切れまたは古いRepository snapshotのBindingが開始可否に与える影響と代替テストの照合が不足|tests/unit/project-analysis-setup.test.ts:233: 未判定
- CASE|tests/unit/project-analysis-setup.test.ts|260|未判定|既存Code Graphの明示更新とCLI・権限ゲートの実入口および近接テストとの比較が不足|tests/unit/project-analysis-setup.test.ts:260: 未判定
- CASE|tests/unit/project-analysis-setup.test.ts|273|未判定|更新フラグのGET・POST検証とProject Admin認可の実経路および近接テストの比較が不足|tests/unit/project-analysis-setup.test.ts:273: 未判定
- CASE|tests/unit/awop-08-04-initial-baseline-server-contract.test.ts|177|未判定|INITIAL全Repository・ADDのみの正常結果が受理から保存まで通る経路と代替テストの照合が不足|tests/unit/awop-08-04-initial-baseline-server-contract.test.ts:177: 未判定
- CASE|tests/unit/awop-08-04-initial-baseline-server-contract.test.ts|197|未判定|空RepositoryのINITIAL結果が受理されない場合の実影響と代替テストの照合が不足|tests/unit/awop-08-04-initial-baseline-server-contract.test.ts:197: 未判定
- CASE|tests/unit/awop-08-04-initial-baseline-server-contract.test.ts|206|未判定|不一致CommitのINITIAL結果が保存される経路と既存の境界テストとの比較が不足|tests/unit/awop-08-04-initial-baseline-server-contract.test.ts:206: 未判定
- CASE|tests/unit/awop-08-04-initial-baseline-server-contract.test.ts|221|未判定|部分スコープまたは解析ID欠落時の受理と永続化への影響の照合が不足|tests/unit/awop-08-04-initial-baseline-server-contract.test.ts:221: 未判定
- CASE|tests/unit/awop-08-04-initial-baseline-server-contract.test.ts|236|未判定|INITIALでADD以外またはpreviousPathを受理した場合の実際のMutation経路と代替テストの照合が不足|tests/unit/awop-08-04-initial-baseline-server-contract.test.ts:236: 未判定
- CASE|tests/unit/awop-08-04-initial-baseline-server-contract.test.ts|246|未判定|Evidenceとcoverageの不整合が下書きまたは確定処理に及ぶ影響の照合が不足|tests/unit/awop-08-04-initial-baseline-server-contract.test.ts:246: 未判定
- CASE|tests/unit/awop-08-04-initial-baseline-server-contract.test.ts|264|未判定|Nodeに保存されない読み取り不能項目のcoverageを受理する必要性と代替テストの照合が不足|tests/unit/awop-08-04-initial-baseline-server-contract.test.ts:264: 未判定
- CASE|tests/unit/awop-08-04-initial-baseline-server-contract.test.ts|289|未判定|増分MapChangeSetDraftの互換性が実入口から使用される条件と近接テストの比較が不足|tests/unit/awop-08-04-initial-baseline-server-contract.test.ts:289: 未判定
- CASE|tests/unit/awop-08-04-initial-baseline-server-contract.test.ts|343|未判定|immutable graphと親edgeの分離および既存Draftの利用経路と代替テストの照合が不足|tests/unit/awop-08-04-initial-baseline-server-contract.test.ts:343: 未判定
- CASE|tests/unit/awop-08-04-initial-baseline-server-contract.test.ts|350|未判定|不正scope・欠落endpoint・別ownerのgraphが保存される場合の影響と代替テストの照合が不足|tests/unit/awop-08-04-initial-baseline-server-contract.test.ts:350: 未判定
- CASE|tests/unit/awop-08-04-initial-baseline-server-contract.test.ts|359|未判定|秘密値に似たGraph pathの拒否と応答への露出に関する実入口と代替テストの照合が不足|tests/unit/awop-08-04-initial-baseline-server-contract.test.ts:359: 未判定
- CASE|tests/unit/awop-08-04-initial-baseline-server-contract.test.ts|382|未判定|編集可能metadataからCode Graph snapshotを書き換える経路と代替テストの照合が不足|tests/unit/awop-08-04-initial-baseline-server-contract.test.ts:382: 未判定
- CASE|tests/unit/awop-04-13-initial-impact-baseline.test.ts|38|未判定|TaskなしDraftでCode Graph nodeに結び付いた意味提案を受理しImpactへ渡す経路の照合が不足|tests/unit/awop-04-13-initial-impact-baseline.test.ts:38、requirements/08-maps.md:32: 未判定
- CASE|tests/unit/awop-04-13-initial-impact-baseline.test.ts|54|未判定|path由来・未解決・重複・Task付き提案の拒否条件と実際の保存上の影響の照合が不足|tests/unit/awop-04-13-initial-impact-baseline.test.ts:54: 未判定
- CASE|tests/unit/awop-04-13-initial-impact-baseline.test.ts|69|未判定|Draft編集による意味提案やGraph構造の変更が永続化へ及ぶ経路の照合が不足|tests/unit/awop-04-13-initial-impact-baseline.test.ts:69: 未判定
- CASE|tests/unit/awop-04-13-initial-impact-baseline.test.ts|83|未判定|既存Impact関係の引継ぎと関係種別の区別が更新結果に与える影響の照合が不足|tests/unit/awop-04-13-initial-impact-baseline.test.ts:83: 未判定
- CASE|tests/unit/awop-04-13-initial-impact-baseline.test.ts|103|未判定|JSONBのキー順変更後に保存済み提案を読み直す経路と代替テストの照合が不足|tests/unit/awop-04-13-initial-impact-baseline.test.ts:103: 未判定
- CASE|tests/unit/awop-04-13-initial-impact-baseline.test.ts|119|未判定|不正restore generationでImpactの書込みを防ぐ実入口と代替テストの照合が不足|tests/unit/awop-04-13-initial-impact-baseline.test.ts:119: 未判定
- CASE|tests/unit/awop-04-13-initial-impact-baseline.test.ts|136|未判定|不正restore generationでCode Graphの保存を防ぐ実入口と代替テストの照合が不足|tests/unit/awop-04-13-initial-impact-baseline.test.ts:136: 未判定
- CASE|tests/unit/awop-04-13-initial-impact-baseline.test.ts|146|未判定|古いsnapshotのImpact保存を防ぐTransaction経路と代替テストの照合が不足|tests/unit/awop-04-13-initial-impact-baseline.test.ts:146: 未判定
- CASE|tests/unit/awop-04-13-initial-impact-baseline.test.ts|157|未判定|restore generation検査とMap・Evidence書込みの順序が実Transactionで持つ意味の照合が不足|tests/unit/awop-04-13-initial-impact-baseline.test.ts:157: 未判定
- CASE|tests/unit/awop-04-13-initial-impact-baseline.test.ts|185|未判定|不正snapshotのID・node・edgeがImpactに反映される経路と代替検証の照合が不足|tests/unit/awop-04-13-initial-impact-baseline.test.ts:185: 未判定
- CASE|tests/unit/awop-04-13-initial-impact-baseline.test.ts|214|未判定|不正snapshotの最初の項目で読取りを止める順序が現実の入力で持つ影響の確認が不足|tests/unit/awop-04-13-initial-impact-baseline.test.ts:214: 未判定
- CASE|tests/integration/awop-08-02-generic-analyzer.test.ts|153|未判定|Git fixtureの相対パス解析結果が実製品で使われる経路と代替テストの照合が不足|tests/integration/awop-08-02-generic-analyzer.test.ts:153、src/control-server/analysis/generic-analyzer.ts:181: 未判定
- CASE|tests/integration/awop-08-02-generic-analyzer.test.ts|189|未判定|大きなGit tree・diff出力が実解析で発生する条件と近接する大容量テストとの比較が不足|tests/integration/awop-08-02-generic-analyzer.test.ts:189: 未判定
- CASE|tests/integration/awop-08-02-generic-analyzer.test.ts|292|未判定|多数ファイルのobject batch制限が実解析の失敗または性能へ与える影響と代替テストの照合が不足|tests/integration/awop-08-02-generic-analyzer.test.ts:292: 未判定
- CASE|tests/integration/awop-08-02-generic-analyzer.test.ts|342|未判定|子プロセスの既定bufferより大きなblobの分類に関する近接ケースとの差の照合が不足|tests/integration/awop-08-02-generic-analyzer.test.ts:342、tests/integration/awop-08-02-generic-analyzer.test.ts:382: 未判定
- CASE|tests/integration/awop-08-02-generic-analyzer.test.ts|382|未判定|大きな通常blobが誤って読み取り不能と分類される条件と近接ケースとの差の照合が不足|tests/integration/awop-08-02-generic-analyzer.test.ts:382、tests/integration/awop-08-02-generic-analyzer.test.ts:342: 未判定
- CASE|tests/integration/awop-08-02-generic-analyzer.test.ts|418|未判定|初期解析から指定Git差分への切替が下流の増分更新へ及ぶ経路と代替テストの照合が不足|tests/integration/awop-08-02-generic-analyzer.test.ts:418: 未判定
- CASE|tests/integration/awop-08-02-generic-analyzer.test.ts|485|未判定|fileとsymlinkの型変更および指定commit時のdirty Worktreeの扱いについて下流影響と近接テストの照合が不足|tests/integration/awop-08-02-generic-analyzer.test.ts:485: 未判定
- CASE|tests/integration/awop-08-02-generic-analyzer.test.ts|569|未判定|過去commitの解析に現在のWorktreeが混入する条件と近接テストの照合が不足|tests/integration/awop-08-02-generic-analyzer.test.ts:569、tests/integration/awop-08-02-generic-analyzer.test.ts:485: 未判定
- CASE|tests/integration/awop-08-02-generic-analyzer.test.ts|620|未判定|binary・symlink・submodule・読取不能項目の分類が下流へ与える影響と代替テストの照合が不足|tests/integration/awop-08-02-generic-analyzer.test.ts:620: 未判定
- CASE|tests/integration/awop-08-02-generic-analyzer.test.ts|674|未判定|無効Repositoryや存在しないcommitの失敗時に内部情報を露出する製品経路と代替テストの照合が不足|tests/integration/awop-08-02-generic-analyzer.test.ts:674: 未判定
- CASE|tests/project-maps/viewer-progress.test.ts|44|残す|受付・解析中・送信中・失敗・期限切れ・Draftを混同すると利用者が解析状況を誤認する。これらを区別する要件と読取り投影を直接照合できる|tests/project-maps/viewer-progress.test.ts:44、src/control-server/persistence/project-map-read-model-repository.ts:104、requirements/09-interface-and-artifacts.md:97: 残す
- CASE|tests/project-maps/viewer-progress.test.ts|67|残す|選択Repositoryや現在のCommit・Root・Map・Runner許可が変わった後に古い進捗やDraftを表示すると対象を誤認する。各境界を読取り側が再照合する|tests/project-maps/viewer-progress.test.ts:67、src/control-server/persistence/project-map-read-model-repository.ts:63、src/control-server/persistence/project-map-read-model-repository.ts:92: 残す
- CASE|tests/project-maps/viewer-progress.test.ts|88|未判定|Runner Bindingがnullの初期解析が実際に作られる条件と、失効後の表示方針を確認する必要がある|tests/project-maps/viewer-progress.test.ts:88、src/control-server/persistence/project-map-read-model-repository.ts:63: 未判定
- CASE|tests/project-maps/viewer-progress.test.ts|94|残す|既存Baselineの再解析中に古い要求を進捗として選ぶと、利用者が現在の解析を追跡できない。最新の一致Bindingを選ぶ投影を検証する|tests/project-maps/viewer-progress.test.ts:94、src/control-server/persistence/project-map-read-model-repository.ts:84: 残す
- CASE|tests/project-maps/viewer-progress.test.ts|109|残す|Project閲覧者が進捗を読む際、RunnerやSessionの内部情報が混入すると不要な情報が公開される。PROJECT_VIEW経由の許可と応答の選別を検証する|tests/project-maps/viewer-progress.test.ts:109、src/app/api/projects/[projectId]/maps/route-implementation.ts:41、src/app/api/projects/[projectId]/maps/repository-view.ts:64: 残す
- CASE|tests/project-maps/viewer-progress.test.ts|134|残す|PROJECT_VIEWが拒否された利用者について、進捗読取りが認可前に実行されるとProject情報が漏れるおそれがある|tests/project-maps/viewer-progress.test.ts:134、src/app/api/projects/[projectId]/maps/route-implementation.ts:41: 残す
- CASE|tests/project-maps/viewer-progress.test.ts|144|残す|不正な状態・日時・識別子や失敗コードが応答へ混入すると画面が不整合な進捗を扱う。旧DTOのprogress欠落も読み取れることを確認する|tests/project-maps/viewer-progress.test.ts:144、src/app/api/projects/[projectId]/maps/repository-view.ts:51: 残す
- CASE|tests/project-maps/viewer-progress.test.ts|159|残す|期限切れやDraft確認待ちで最後のphaseを失うと、それまでの進捗を利用者が確認できない。不正な失敗コードの拒否も併せて確認する|tests/project-maps/viewer-progress.test.ts:159、src/app/api/projects/[projectId]/maps/repository-view.ts:38、requirements/09-interface-and-artifacts.md:103: 残す
- CASE|tests/project-maps/viewer-progress.test.ts|177|残す|別Repository・古いRoot・異なるBindingのDraftや進捗を組み合わせると利用者が誤った下書きを確認する。応答時の整合性検証を確認する|tests/project-maps/viewer-progress.test.ts:177、src/app/api/projects/[projectId]/maps/repository-view.ts:69: 残す
- CASE|tests/project-maps/viewer-progress.test.ts|193|未判定|不正failureCodeおよび古いDraftを拒否する際のプロパティ読取り順序が、実際のデータで観測可能な故障につながるか確認が不足|tests/project-maps/viewer-progress.test.ts:193、src/app/api/projects/[projectId]/maps/repository-view.ts:38: 未判定

## Findings

- 報告（未検証）: 観測事実: 指定された固定コミットが現在のHEADと一致した。
- 報告（未検証）: 観測事実: 進捗表示の読取りは選択Repository、現在のsnapshot、Runner許可を照合し、APIはPROJECT_VIEW認可後に読取りとシリアライズを行う。
- 報告（未検証）: 提案: 未判定ケースは、各CASEに記載した製品経路と近接テストを照合してから削除を判断する。

## Follow-up

- 未判定48宣言について、指定の読取範囲内で実入口から永続化または応答までの経路と近接テストを追加照合する。

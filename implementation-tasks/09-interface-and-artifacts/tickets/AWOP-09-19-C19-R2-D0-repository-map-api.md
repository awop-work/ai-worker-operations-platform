# AWOP-09-19-C19-R2-D0: Repository別構成のAPI・開始条件

- 状態：DONE
- 優先度：P1
- 見積もり：3人日
- 所有Repository：awop-control-plane
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- 対応要件：親R2、`requirements/08-maps.md` §13.7–13.9
- 対応AC：親R2のAPI・永続化・権限境界
- 依存：AWOP-09-19-C19-R1

## 目的

有効Repositoryの閲覧選択とRepository別のMap・Draft・解析開始判定を接続する。

## Write Scope

- `src/app/api/projects/[projectId]/maps/`
- `src/app/api/projects/[projectId]/baseline-analysis/`
- `src/control-server/persistence/project-map-read-model-reader.ts`
- `src/control-server/persistence/project-map-read-model-mapping.ts`
- `src/control-server/persistence/project-map-read-model-repository.ts`
- `src/control-server/persistence/project-dashboard-read-model-map-mapping.ts`
- `src/control-server/persistence/project-dashboard-read-model-reader.ts`
- `src/control-server/persistence/project-dashboard-read-model-contract.ts`
- `src/control-server/persistence/project-dashboard-read-model-types.ts`
- `src/control-server/persistence/baseline-draft-map-binding.ts`
- `src/control-server/persistence/baseline-draft-map-transaction.ts`
- `src/control-server/persistence/baseline-draft-map-snapshot.ts`
- `src/control-server/persistence/analysis-binding-repository.ts`
- `src/control-server/persistence/analysis-binding-repository-store.ts`
- `src/control-server/persistence/analysis-binding-repository-transaction.ts`
- `src/control-server/analysis/initial-analysis.ts`
- `tests/project-maps/`
- `tests/baseline-analysis-api/`
- `tests/unit/project-analysis-setup.test.ts`
- `tests/integration/project-analysis-setup.test.ts`
- `tests/integration/baseline-analysis-api/`
- `dist/repository-map-delivery/`

## 対象

- [x] 既存Mapsの閲覧経路を最小拡張し、PROJECT_VIEWで有効Repository候補・明示対象に一致したMap／状態／Draft参照を取得できるようにする。管理者専用の開始条件とは分離する。
- [x] selected Repositoryだけでbaseline／draft／activeBindingを判定し、A確定後の未解析B開始を可能にする。既存の再送・RESUMABLE、Owner委任、現在session／gen／repo許可を維持する。
- [x] 保存済みAを保持しBを確定できる既存carry-forwardを再利用し、共有MapRoot Versionの競合・古いDraftを安全に扱う。不要なSchema変更は避ける。
- [x] Webへexact response fixture・schema・取得手順を早期に引き渡す。公開Protocolを無断に変えず、既存利用側を壊さない最小経路を選ぶ。

## 対象外

親R2の対象外、通常Checkout反映、他TicketのRequest／Conversation／server-bootstrap／tsconfig変更。Scope追加が必要なら理由をCoordinatorへ返す。新規GitHub連携の調査はCoordinatorが所有する。

## 受け入れ条件

- [x] Admin／Member／Viewerの閲覧と、Adminだけの開始・確定を区別する。他Project／解除済み明示IDをfallbackで隠さず拒否する。
- [x] 選択Repository以外のbaseline／draft／activeBindingが表示や新規開始条件を汚染しない。
- [x] A確定→B開始→B確定後A保持、重複開始・旧Version競合、Draftの対象整合の専用DB検証を提供する。
- [x] Unit、対象型検査、Lint、diff checkを実施し、fixture／source checksums／incremental patchを保持する。専用DB実行はCoordinatorが所有する。

## 検証

既存map read／analysis setup／baseline API testsを更新する。正規test対象に含まれる既存test内へ意味のある回帰ケースを追加し、Mock成功を実DB成功と扱わない。実GitHub／AIは呼ばない。既存dirtyは上書き・削除しない。

受入Evidence：`acceptance-artifacts/repository-maps/api-validation.json`。担当成果は `implementation-tasks/runtime/repositories/control-plane/dist/repository-map-delivery/`。専用DB 2件、型検査、対象Test 57件、source checksum照合が通過した。

## attempt 1のレビューと継続

Coordinatorが回収。通常CheckoutにR69未反映のSourceを使った隔離検証Snapshotを用意しており、未整合のRequest／Protocolや古い全体fixtureの修正は今回行わない。検証は変更機能に絞る。

- 新規Repository unavailable errorの判別をprototypeだけに依存させない。別module instanceでも狭いcode/tagで403へ分類する回帰を追加する。
- 選択readで古いshared RootのDraft／Bindingを除外する一方、setupのactiveBindingで古い／expired stateをRUNNINGとし続けない。選択表示と開始条件の整合を保ち、旧Versionの適用は拒否する。無断のrebaseや他Repositoryのstate混入は不可。
- A確定後B開始は、repository.issueだけでなくproductionのPOST preflight経路を通る検証も既存DB suiteへ追加する。実DB実行はCoordinatorが行う。
- read fixture／schemaはWebが利用中の契約を維持する。内容変更が必要なら先にCoordinatorへ通知する。
- 最終差分・checksumsはattempt 1開始時の差分からの累積R2増分を引き渡す。通常Checkoutへの反映・DB実行・R69関連修正は行わない。

# test-case-audit2-cp-taskgroup-and-proposal-publication 実行Summary

- Task: test-case-audit2-cp-taskgroup-and-proposal-publication
- Worker: slot-3
- Attempt: dd4c5acb-46f8-47ef-bc56-1d6bf1c6c5c6
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T02:50:03.708Z

## 実行結果

指定された固定コミットを確認し、36宣言を個別に判定した。2宣言は削除可、33宣言は残す、1宣言は製品経路の到達可能性が確認できず未判定。ファイル変更やテスト実行は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: e093d39b45979b5e05303a6bb7f6600b8e4b0c6f を確認。
- CASE|tests/unit/awop-09-03-c0-i2-task-group-display-read.test.ts|275|残す|作成された表示元の正規化やGroupとの対応が壊れると表示が誤る。|src/control-server/task-assignment/task-group-dashboard-display-source.ts:398、src/control-server/persistence/task-group-dashboard-display.ts:693: 読み取り照合
- CASE|tests/unit/awop-09-03-c0-i2-task-group-display-read.test.ts|290|残す|危険な表示名、異なるProject・Group、古い観測を受け入れると情報露出や誤表示につながる。|src/control-server/task-assignment/task-group-dashboard-display-source.ts:437、src/control-server/persistence/task-group-dashboard-display.ts:693: 読み取り照合
- CASE|tests/unit/awop-09-03-c0-i2-task-group-display-read.test.ts|330|未判定|getterを持つ値の評価防止を検査しているが、現行のサーバー所有表示元にアクセサ付きオブジェクトが到達する現実的経路を確認できていない。到達元と信頼境界の追加確認が必要。|src/control-server/request/request-production-composition.ts:507、src/control-server/task-assignment/task-group-dashboard-display-source.ts:398: 読み取り照合
- CASE|tests/unit/awop-09-03-c0-i2-task-group-display-read.test.ts|345|残す|同一表示元の再バインドやTask経由読取が壊れると重複作成または表示不整合が起きる。|src/control-server/persistence/task-group-dashboard-display.ts:903、src/control-server/persistence/project-dashboard-read-model-reader.ts:235: 読み取り照合
- CASE|tests/unit/awop-09-03-c0-i2-task-group-display-read.test.ts|379|残す|別Projectや未所属Taskの読取で推測したGroup表示を返すと境界違反または誤表示になる。|src/control-server/persistence/task-group-dashboard-display.ts:955、src/control-server/persistence/project-dashboard-read-model-reader.ts:235: 読み取り照合
- CASE|tests/unit/awop-09-03-c0-i2-task-group-display-read.test.ts|420|残す|古い・重複・不正・範囲外のbindingを受け入れると誤表示やProject境界違反が起きる。|src/control-server/persistence/task-group-dashboard-display.ts:831、src/control-server/persistence/project-dashboard-read-model-reader.ts:235: 読み取り照合
- CASE|tests/unit/awop-09-03-c0-i2-task-group-display-read.test.ts|467|残す|未発行の構造コピーをサーバー所有表示元として扱うと信頼境界を迂回できる。|src/control-server/persistence/task-plan-repository-storage.ts:540、src/control-server/task-assignment/task-group-dashboard-display-source.ts:398: 読み取り照合
- CASE|tests/unit/awop-09-03-c0-i2-task-group-display-read.test.ts|486|残す|Groupの永続Version更新後にbindingが更新されないとDashboardが古い表示を返すか読取に失敗する。|src/control-server/persistence/task-group-dashboard-display.ts:831、src/control-server/persistence/project-dashboard-read-model-reader.ts:235: 読み取り照合
- CASE|tests/unit/awop-09-03-c0-i2-task-group-display-read.test.ts|514|残す|並行更新の競合時に再試行が壊れると表示更新が失敗し、上限が壊れると処理が収束しない。宣言内の成功・上限到達の両分岐を含む。|src/control-server/persistence/task-group-dashboard-display.ts:831、tests/unit/awop-09-03-c0-i2-task-group-display-read.test.ts:514: 読み取り照合
- CASE|tests/unit/awop-09-03-c0-i5-task-group-production-creation.test.ts|99|残す|Group作成時のProject・Plan・Version・発行済み表示元の受け渡しが壊れると永続化や表示が成立しない。|src/control-server/persistence/task-plan-repository-storage.ts:1198、src/control-server/request/request-production-composition.ts:507: 読み取り照合
- CASE|tests/unit/awop-09-03-c0-i5-task-group-production-creation.test.ts|138|残す|表示元が欠落したときに呼出側の名前から補完すると未検証値が表示に流れる。|src/control-server/task-assignment/task-group-production-factory.ts:466、src/control-server/persistence/task-plan-repository-storage.ts:1195: 読み取り照合
- CASE|tests/unit/awop-09-03-c0-i5-task-group-production-creation.test.ts|149|残す|作成対象のProjectや承認済みContract Versionの不一致を受け入れると異なる契約にGroupを結び付ける。|src/control-server/persistence/task-plan-repository-storage.ts:183、src/control-server/persistence/task-plan-repository-storage.ts:1198: 読み取り照合
- CASE|tests/unit/awop-09-03-c0-i5-task-group-production-creation.test.ts|175|残す|作成時に古い表示元や秘密値らしい表示名を受け入れると不整合や情報露出が起きる。|src/control-server/task-assignment/task-group-production-factory.ts:466、src/control-server/persistence/task-plan-repository-storage.ts:540: 読み取り照合
- CASE|tests/unit/awop-09-03-c0-i5-task-group-production-creation.test.ts|201|削除可|固定値を返すID factoryを注入して同じIDを比較するため、実際の再実行時の重複防止は検証しない。Plan再実行とGroup重複防止は838行で検査している。|tests/unit/awop-09-03-c0-i5-task-group-production-creation.test.ts:201、tests/unit/awop-09-03-c0-i5-task-group-production-creation.test.ts:838: 読み取り照合
- CASE|tests/unit/awop-09-03-c0-i5-task-group-production-creation.test.ts|343|残す|受理されたWorker提案からSupervisor handoffへのGroup factory受け渡しが失われると本番作成経路が欠ける。|src/control-server/request/supervisor/requester-runner-supervisor.ts:247、tests/integration/awop-09-03-c0-i5-task-group-production-creation.test.ts:546: 読み取り照合
- CASE|tests/unit/awop-09-03-c0-i5-task-group-production-creation.test.ts|838|残す|承認済みPlan作成や再実行で子Taskが異なるGroupに入る、bindingが別Transactionになる、または重複が生じる。|src/control-server/persistence/task-plan-repository-storage.ts:1190、tests/integration/awop-09-03-c0-i5-task-group-production-creation.test.ts:434: 読み取り照合
- CASE|tests/unit/awop-09-03-c0-i5-task-group-production-creation.test.ts|901|残す|表示binding生成失敗後にPlan・Group・子Taskが残ると利用不能な部分状態が生じる。|src/control-server/persistence/task-plan-repository-storage.ts:620、tests/integration/awop-09-03-c0-i5-task-group-production-creation.test.ts:698: 読み取り照合
- CASE|tests/unit/awop-09-03-c0-i5-task-group-production-creation.test.ts|936|残す|Group factoryの不正結果・スコープ違反・失敗時にPlanが残ると部分状態になる。901行は後段のbinding失敗であり異なる。|src/control-server/persistence/task-plan-repository-storage.ts:1198、tests/unit/awop-09-03-c0-i5-task-group-production-creation.test.ts:901: 読み取り照合
- CASE|tests/unit/awop-04-03-d0-supervisor-proposal-schema.test.ts|122|残す|各種Supervisor出力の正常な提案を受け付けられなくなると該当工程が進まない。|src/control-server/request/supervisor/supervisor-proposal-contract.ts:1091、src/control-server/request/supervisor/requester-runner-supervisor-result-ingress.ts:237: 読み取り照合
- CASE|tests/unit/awop-04-03-d0-supervisor-proposal-schema.test.ts|146|残す|Request・Evidence・段階固有IDの欠落や別Project参照を受け入れると提案を誤った対象に適用し得る。|src/control-server/request/supervisor/supervisor-proposal-contract.ts:1091、src/control-server/request/supervisor/requester-runner-supervisor-result-ingress.ts:245: 読み取り照合
- CASE|tests/unit/awop-04-03-d0-supervisor-proposal-schema.test.ts|180|残す|閉じたpayloadの余分な状態・異なるProject・重複Evidenceを受け入れると提案の範囲や根拠が不正になる。|src/control-server/request/supervisor/supervisor-proposal-contract.ts:1091、src/control-server/persistence/task-plan-workflow-admission.ts:96: 読み取り照合
- CASE|tests/unit/awop-04-03-d0-supervisor-proposal-schema.test.ts|218|残す|型ガードが不正値を有効と判定するとRunner結果の型付き提案検証の分岐が誤る。|src/control-server/request/supervisor/supervisor-proposal-contract.ts:1101、src/control-server/request/supervisor/requester-runner-supervisor-result-ingress.ts:245: 読み取り照合
- CASE|tests/unit/awop-04-03-d0-supervisor-proposal-schema.test.ts|225|残す|Task Plan提案に状態遷移が混入すると、提案と権限付き状態遷移の境界が曖昧になる。|src/control-server/request/supervisor/supervisor-proposal-contract.ts:1091、src/control-server/persistence/task-plan-workflow-admission.ts:96: 読み取り照合
- CASE|tests/unit/awop-04-03-d0-supervisor-proposal-schema.test.ts|238|残す|通常の改行やタブを含むTask目標を拒否・変更すると正当な計画が通らない、または内容が変わる。|src/control-server/request/supervisor/supervisor-proposal-contract.ts:1091、src/control-server/persistence/task-plan-workflow-admission.ts:96: 読み取り照合
- CASE|tests/unit/awop-04-03-d0-supervisor-proposal-schema.test.ts|250|残す|危険な制御文字や識別子内の改行を受け入れると不正な提案や識別子の混同につながる。|src/control-server/request/supervisor/supervisor-proposal-contract.ts:1091、tests/unit/awop-04-03-d0-supervisor-proposal-schema.test.ts:238: 読み取り照合
- CASE|tests/unit/awop-04-03-d0-supervisor-proposal-schema.test.ts|261|残す|提案検査時の例外詳細が外へ漏れると不信な値の内容が境界外へ伝播する。|src/control-server/request/supervisor/supervisor-proposal-contract.ts:1091、src/control-server/request/supervisor/request-plan-control.ts:1821: 読み取り照合
- CASE|tests/unit/awop-04-03-d0-supervisor-proposal-schema.test.ts|266|残す|Contract Draftの入れ子の不正値や例外を許すと不正な契約案または内部詳細が伝播する。|src/control-server/persistence/contract-draft/contract-draft-repository.ts:537、src/control-server/request/supervisor/supervisor-proposal-contract.ts:1091: 読み取り照合
- CASE|tests/unit/awop-03-07-approved-public-projection.test.ts|204|残す|承認前Requestや非公開Evidenceが公開projectionに混入するとProject参加者へ非公開情報が漏れる。|src/control-server/persistence/approved-public-projection.ts:325、requirements/12-acceptance-scenarios.md:7: 読み取り照合
- CASE|tests/unit/awop-03-07-approved-public-projection.test.ts|247|削除可|異なるContract Versionのreader結果を拒否する同一条件は262行のcontractVersionId不一致で具体的に検査される。|tests/unit/awop-03-07-approved-public-projection.test.ts:247、tests/unit/awop-03-07-approved-public-projection.test.ts:262: 読み取り照合
- CASE|tests/unit/awop-03-07-approved-public-projection.test.ts|262|残す|Contract・ApprovalのProject、Request、Version、Requester等が食い違う場合に公開すると誤った契約や承認を表示する。|src/control-server/persistence/approved-public-projection.ts:388、tests/unit/awop-03-07-approved-public-projection.test.ts:262: 読み取り照合
- CASE|tests/unit/awop-03-07-approved-public-projection.test.ts|287|残す|未発行ProjectContextを受け付けると呼出側がProject読取範囲を偽装できる。|src/control-server/persistence/approved-public-projection.ts:325、src/app/api/projects/[projectId]/requests/route-implementation.ts:618: 読み取り照合
- CASE|tests/unit/awop-03-07-approved-public-projection.test.ts|293|残す|承認欠落、不正Evidence、保存層障害を混同すると欠落を公開または障害を正常扱いし得る。|src/control-server/persistence/approved-public-projection.ts:325、src/control-server/persistence/approved-public-projection.ts:412: 読み取り照合
- CASE|tests/unit/awop-03-07-approved-public-projection.test.ts|310|残す|projectionの失敗をRequest APIが誤分類したり外部例外の偽コードを信用したりすると障害応答が誤る。|src/control-server/request/request-api.ts:689、tests/unit/awop-03-07-approved-public-projection.test.ts:310: 読み取り照合
- CASE|tests/unit/awop-03-07-approved-public-projection.test.ts|320|残す|認可済みProjectContextが読取Portに渡らないと正しいProjectの公開情報を取得できない。|src/control-server/request/request-api.ts:689、src/app/api/projects/[projectId]/requests/route-implementation.ts:634: 読み取り照合
- CASE|tests/unit/awop-03-07-approved-public-projection.test.ts|342|残す|認可されたProject閲覧者へのGETで公開フィールド以外を返す、または承認済み情報を返せなくなる。|src/app/api/projects/[projectId]/requests/route-implementation.ts:607、src/app/api/projects/[projectId]/requests/route-serialization.ts:728: 読み取り照合
- CASE|tests/unit/awop-03-07-approved-public-projection.test.ts|424|残す|Project閲覧が拒否された場合にもprojectionを読み返すと権限外の情報取得につながる。|src/app/api/projects/[projectId]/requests/route-implementation.ts:618、requirements/12-acceptance-scenarios.md:13: 読み取り照合

## Findings

- 報告（未検証）: 観測: Requestの公開はRequesterによるTask Contract承認後であり、初期Task PlanとGroup／Taskはその後に作成される。要件はspecのrequirements/12-acceptance-scenarios.md:13、:19。実装は承認済みRequestとRequesterの承認を照合してからGroup作成へ進む（src/control-server/persistence/task-plan-repository-storage.ts:183、:208、:1190）。
- 報告（未検証）: 観測: 現行の本番compositionはサーバー所有のGroup表示元とproducerをPlan repositoryに渡す（src/control-server/request/request-production-composition.ts:507）。DashboardはTaskごとにGroup表示を読む（src/control-server/persistence/project-dashboard-read-model-reader.ts:221）。Plan操作の認可入口はsrc/control-server/request/request-plan-control.ts:2201。
- 報告（未検証）: 観測: RunnerのSupervisor proposalは提案として型検査され、最新のサーバー所有Request／Contract snapshotを検証してから永続化される。提案自体の受信はRequesterによるContract承認と同一ではない（src/control-server/request/supervisor/requester-runner-supervisor-result-ingress.ts:237、requirements/12-acceptance-scenarios.md:13）。
- 報告（未検証）: 提案: 201行と247行の削除は、それぞれ同ファイル838行と262行を保持することを前提とする。
- 報告（未検証）: 未解決: display sourceのアクセサ拒否について、現行の権限付き製品経路から当該入力に到達できる根拠が不足している。偽入力を直接渡すテストだけでは削除可否を確定しない。

## Follow-up

- 330行の判定には、表示元factoryへ渡される値の実際の生成元と、アクセサ付き値がその境界に到達し得るかの追加照合が必要。

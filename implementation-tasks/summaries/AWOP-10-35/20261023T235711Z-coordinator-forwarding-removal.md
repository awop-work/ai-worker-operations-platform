# 内部の再export中継ファイル除去

- Worker: coordinator
- Attempt: 全登録Repositoryの分割後中継を確認
- Outcome: 内部中継33ファイルの除去完了。追加DBの既存失敗と共通CLI受入は別記
- Execution Repository: control-plane / runner / web（protocol / specは走査）
- Updated At: 2026-10-23T23:57:11.435Z

## 変更

利用者の「分割後に再exportだけの中継ファイルは全部潰す」という依頼を、既存のCommit済み分割も含めて確認した。前回の変更中ファイルだけの確認から対象を広げ、1803の追跡・未追跡TS／JS Sourceを走査した。

| Repository | 削除 | 参照元の変更 | その他 |
| --- | ---: | ---: | --- |
| Control Plane | 30 | 99 | 削除済みrootのtsconfig記載とTurbopack alias1件を削除 |
| Runner | 2 | 3 | Gate／Distributionの実装元へ直接Import |
| Web | 1 | 0 | 未使用Browser API barrelを削除 |

新規Source、転送wrapper、見かけだけの型・実装は追加していない。公開契約を所有するProtocolの`index.ts`と`common/index.ts`、既存HTTP endpointを登録するControl Planeの`src/app/api/runner/v1/conversation/results/route.ts`は残した。これら3つ以外に、Importと再exportだけの内部中継は残っていない。公開package pathとHTTP URLは変更していない。

## 保持確認

Rootが変更前の全入力と比較した。Control Planeは1244入力、Runnerは405入力、Webは221入力がbyte単位で同一。変更した宣言・処理本体にも、Import／Import型／動的Importの参照先以外の差はない。tsconfigは削除対象の記載だけ、Next設定は指定したalias property1行だけが異なる。全388個の旧名前付き参照は、元と同じ定義へ解決された。型・alias・Error identity、module内のcache／prototype初期化と既存のNode更新・Package pin・他者差分を保持した。

- Control Plane残存入力SHA: `8e32945794d12f6be58d6cbb2dfd28c3be2184e0ba81c51911b728fb695dbad4`
- Runner残存入力SHA: `96a13c68bbb6b455d36ff561bf2351839c551168e9388773517a821f2a34b522`
- Web残存入力SHA: `abc9bf57b45afbcea955b9486b19212fa8e4642676542d801434ab579250003d`

## 検証

| 対象 | 結果 | 入力・制限 |
| --- | --- | --- |
| Control Plane static／build | strict compiler4target、変更SourceのLint、architecture／file-size／no-classes、最終Next webpack build成功 | 最終alias削除後のbuildも実施。73owner／903export、6alias identity、4Error prototypeとPlan POST読込を確認 |
| Control Plane通常 | 合算2223件、1965 pass／258件DB無効skip | 初回1943 pass／3件support fixture不足。無変更fixtureを補った23件再実行が全成功。重複pass1件を除いた合算であり、初回check成功とは扱わない。338test-fileの収集集合は同一 |
| Control Plane Critical | 22ファイル104 pass／0 fail・skip | CI共通のsource-loader DB actionと既存TAP guardを使用。Compiler準備は専用copyで成功済み |
| Repository所有権DB | 9 pass／0 fail・skip | 専用のローカルDBで確認 |
| Runner | Unit966件中965 pass／既存任意署名fixture1 skip。Integration243件の失敗を解消確認 | 初回Integration236 pass／7 failはsandboxのlisten・hdiutil・AppKit制限。Sourceと同じ生成物の失敗対象9件を制限外で再実行し全成功。全243件を制限外で再実行したとは扱わない |
| Runner production | 空の出力先でstrict tsc成功 | 削除した2moduleの生成物なし。NativeのSourceは無変更。今回の構造で正式配布物全体を再作成したとは扱わない |
| Web | strict型検査、既存API Client7件、関連Lint成功 | 他の全221入力は同一で、旧barrelの参照は0。無変更UIの全体Suite／Next buildは繰り返していない |

全Repositoryで残存参照と`git diff --check`を確認した。生成物は専有出力で確認し、他者の出力や成功済みの無変更Suiteは不要に上書き・反復していない。

## 追加DBゲートの既存不整合

追加7グループは変更後だけでなく、変更前の非環境入力1374件が一致するcopyでも実行した。両者の45件は21 pass／24 failで、失敗するTest名・件数・Error code／name・構築できない名前・外部キー制約名がすべて一致した。旧Testが型だけの`RequesterRunnerSupervisor`／`MockRequesterRunnerSupervisor`を`new`している点、AutomationSettingsを残したProject削除などを含む。元のbarrel経由でも両名の実行時exportはundefinedであり、今回の削除によるAPI変更ではない。

| Gate | ケース | pass | fail | 変更前後 |
| --- | ---: | ---: | ---: | --- |
| awop-03-03-r2-database-gate | 12 | 1 | 11 | 一致 |
| awop-04-03-r3-database-gate | 12 | 9 | 3 | 一致 |
| awop-04-03-r4-database-gate | 3 | 1 | 2 | 一致 |
| awop-04-12-workflow-fault-database-gate | 12 | 7 | 5 | 一致 |
| awop-05-11-c1-task-transport-database-gate | 1 | 0 | 1 | 一致 |
| awop-09-02-r1-database-gate | 4 | 3 | 1 | 一致 |
| awop-09-19-c24-taskless-baseline-confirmation-database-gate | 1 | 0 | 1 | 一致 |

この既存不整合は修正済み・成功と扱わず、今回のImport整理に紛れ込ませて振る舞いやTest期待値を変更していない。Critical成功から定期DB全体の成功を推定しない。各DBは専用Containerに隔離し、owner labelを確認して全Containerを削除した。生成するPrisma package／Clientも専有し、共有Clientは無変更。既存DB・外部サービスへの接続、Commit・Push・Merge・Deploy・署名公証は行っていない。

## 共通CLI上の状態

Rootの実装・検証判断と共通CLIの受入を区別する。

- `remove-forwarding-control-plane`: WAITING
- `remove-forwarding-runner`: WAITING
- `remove-forwarding-web`: WAITING

閾値未満の評価を通過へ書き換えていない。Runnerの完了Report引継ぎと、Control Plane／Webの共通CLI受入保留は、上記のSource除去と実行済み検証を取り消すものではない。Hosted CI、Release／DMG全体再作成、外部再installは今回行っていない。

## 削除一覧

### control-plane

- `src/app/api/projects/[projectId]/requests/[requestId]/plan/review/route-implementation.ts`
- `src/control-server/persistence/analysis-binding-repository.ts`
- `src/control-server/persistence/baseline-draft-map-persistence.ts`
- `src/control-server/persistence/baseline-draft-repository.ts`
- `src/control-server/persistence/command-outbox/index.ts`
- `src/control-server/persistence/contract-draft/index.ts`
- `src/control-server/persistence/map-constraints.ts`
- `src/control-server/persistence/repository-ownership/index.ts`
- `src/control-server/persistence/repository-ownership/repository-ownership.ts`
- `src/control-server/persistence/task-contract-approval/index.ts`
- `src/control-server/persistence/task-contract-version/index.ts`
- `src/control-server/request/clarifying-contract.ts`
- `src/control-server/request/specification-conflict-control.ts`
- `src/control-server/request/supervisor/index.ts`
- `src/control-server/request/supervisor/supervisor-contract.ts`
- `src/control-server/request/supervisor/worker-task-proposal/index.ts`
- `src/control-server/request/supervisor/worker-task-proposal/worker-task-proposal.ts`
- `src/control-server/task-contract/task-contract-schema.ts`
- `src/control-server/workflow/evaluator-input/index.ts`
- `src/control-server/workflow/evaluator-replan/index.ts`
- `src/control-server/workflow/evaluator-result/index.ts`
- `src/control-server/workflow/explore-result-acceptance/index.ts`
- `src/control-server/workflow/explore-worker-command/index.ts`
- `src/control-server/workflow/explore-worker-result/index.ts`
- `src/control-server/workflow/implementation-worker-command/index.ts`
- `src/control-server/workflow/implementation-worker-result/index.ts`
- `src/control-server/workflow/validation-command/index.ts`
- `src/control-server/workflow/validation-result-acceptance/index.ts`
- `src/control-server/workflow/validation-result/index.ts`
- `src/control-server/workflow/verification-snapshot/index.ts`

### runner

- `distribution/index.ts`
- `src/execution/task-execution-gates.ts`

### web

- `src/browser/index.ts`

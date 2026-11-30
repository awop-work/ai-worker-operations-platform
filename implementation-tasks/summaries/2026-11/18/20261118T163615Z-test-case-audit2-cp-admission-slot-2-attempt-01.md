# test-case-audit2-cp-admission 実行Summary

- Task: test-case-audit2-cp-admission
- Worker: slot-2
- Attempt: b16eee17-196d-4eb9-bb5d-621207d60da2
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-18T16:36:15.221Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の指定30宣言を判定した。18宣言を残し、12宣言を削除可能と判断した。判定は静的照合によるもので、テストやDB操作は実行していない。パラメータ化された宣言は、含まれる条件をまとめて判定した。

## 変更Path

- なし

## 検証

- CASE|tests/unit/awop-04-13-initial-plan-admission.test.ts|55|削除可|保存済みGraph、承認Contract、提案順がadmissionへ渡らないと別TaskにImpactが対応する。実DBの代替は保存済みTask、Contract、順序を検証する|tests/integration/awop-04-13-initial-plan-admission.test.ts:280、src/control-server/persistence/task-plan-repository-storage.ts:1352: 静的照合
- CASE|tests/unit/awop-04-13-initial-plan-admission.test.ts|64|削除可|admission失敗が伝播しないとPlanが部分保存される。実DBの代替が失敗後のGraph不在を検証する|tests/integration/awop-04-13-initial-plan-admission.test.ts:289、tests/integration/awop-04-13-initial-plan-admission.test.ts:292: 静的照合
- CASE|tests/unit/awop-04-13-initial-plan-admission.test.ts|70|削除可|再送を新規扱いするとQueueが重複する。実DBの代替は並行再送時のreplayed値と実Queueの重複防止を検証する|tests/integration/awop-04-13-initial-plan-admission.test.ts:312、tests/integration/awop-04-13-initial-plan-admission.test.ts:449: 静的照合
- CASE|tests/unit/awop-04-13-initial-plan-admission.test.ts|90|残す|Project、Request、Contract、Taskまたは順序の不一致・重複がproducerに渡ると別Graphへ影響する。各不整合をmutation前に拒否する必要がある|src/control-server/persistence/task-plan-workflow-admission.ts:53、tests/unit/awop-04-13-initial-plan-admission.test.ts:80: 静的照合
- CASE|tests/unit/awop-04-13-initial-plan-admission.test.ts|98|残す|PLANNING状態のPlanにadmissionを実行すると未確定Taskを投入し得る。READY以外を通さない境界を検証する|src/control-server/persistence/task-plan-workflow-admission.ts:48、tests/unit/awop-04-13-initial-plan-admission.test.ts:98: 静的照合
- CASE|tests/unit/awop-04-13-initial-plan-admission.test.ts|107|残す|不正なproducer設定を起動時に拒否できないとPlan保存時にadmissionが失敗する。構成境界での検出を検証する|src/control-server/persistence/task-plan-repository.ts:114、tests/unit/awop-04-13-initial-plan-admission.test.ts:107: 静的照合
- CASE|tests/unit/awop-04-13-initial-plan-admission.test.ts|113|残す|偽造ProjectContextが受理されるとProject境界を迂回し得る。producer実行前の拒否を検証する|src/control-server/persistence/task-plan-workflow-admission.ts:48、tests/unit/awop-04-13-initial-plan-admission.test.ts:113: 静的照合
- CASE|tests/unit/awop-04-13-initial-plan-admission.test.ts|122|残す|容量拒否のreasonとretryAtがrepository境界で失われると呼び出し元が再試行を判断できない|src/control-server/persistence/task-plan-repository-storage.ts:96、requirements/07-conflict-and-gates.md:186: 静的照合
- CASE|tests/unit/awop-04-13-initial-plan-admission.test.ts|162|残す|Supervisor入力でImpactが落ちる、未信頼Task IDを受理する、またはImpact未指定Planを解析できないと後続admissionが誤動作する|src/control-server/request/supervisor/supervisor-proposal-contract.ts:689、tests/unit/awop-04-13-initial-plan-admission.test.ts:162: 静的照合
- CASE|tests/unit/awop-04-13-initial-plan-admission.test.ts|173|残す|別Project Evidenceや不正access modeが通るとImpactの信頼境界を破る。アクセサ実行も入力処理時の副作用を生む|src/control-server/persistence/task-plan-workflow-impact.ts:23、tests/unit/awop-04-13-initial-plan-admission.test.ts:173: 静的照合
- CASE|tests/unit/awop-04-13-initial-plan-admission.test.ts|184|削除可|source欠落またはrequester不一致が通ると未認証sourceからadmissionされる。前者は実DBの代替、後者は複数source不一致の代替が検証する|tests/integration/awop-04-13-initial-plan-admission.test.ts:298、tests/unit/awop-04-13-initial-plan-admission.test.ts:265: 静的照合
- CASE|tests/unit/awop-04-13-initial-plan-admission.test.ts|265|残す|requester、Project、Request、Contract、PlanまたはTask数の異なるsourceを受理すると別の承認結果を適用し得る。DBアクセス前の拒否をまとめて検証する|src/control-server/persistence/task-plan-workflow-admission.ts:125、tests/unit/awop-04-13-initial-plan-admission.test.ts:269: 静的照合
- CASE|tests/unit/awop-04-13-initial-plan-admission.test.ts|293|削除可|Impact、Conflict、Queueの生成または再送の冪等性が壊れると実行候補が欠落・重複する。実DBの代替が保存結果と再送を検証する|tests/integration/awop-04-13-initial-plan-admission.test.ts:449、src/control-server/persistence/task-plan-workflow-admission.ts:197: 静的照合
- CASE|tests/unit/awop-04-13-initial-plan-admission.test.ts|310|残す|古いMap、失効Evidence、不完全な容量ポリシーを受理すると古い根拠または無制限のQueue投入が生じる。実DBの拒否群はEvidence失効を直接含まない|tests/unit/awop-04-13-initial-plan-admission.test.ts:310、tests/integration/awop-04-13-initial-plan-admission.test.ts:483、requirements/07-conflict-and-gates.md:186: 静的照合
- CASE|tests/unit/awop-04-13-initial-plan-admission.test.ts|324|残す|容量超過または内容を変えた再送が通ると上限違反や既存Impactとの不整合が生じる。実DBの容量ケースとEvidence変更再送は、提案Impact自体の変更を代替しない|tests/unit/awop-04-13-initial-plan-admission.test.ts:324、tests/integration/awop-04-13-initial-plan-admission.test.ts:477: 静的照合
- CASE|tests/unit/awop-04-13-initial-plan-admission.test.ts|340|削除可|workflowSourceをPlan入力から取り出せないとadmissionに到達しない。実DBの代替は同じ入力経路を通ってImpactとQueueの保存まで確認する|tests/integration/awop-04-13-initial-plan-admission.test.ts:390、tests/integration/awop-04-13-initial-plan-admission.test.ts:449、src/control-server/persistence/task-plan-repository-storage.ts:944: 静的照合
- CASE|tests/unit/awop-04-13-initial-plan-admission.test.ts|354|残す|membership喪失、Restore Generation変更またはBaseline不足を見逃すと無権限・復元前・不完全な根拠で投入される。permission無効時の現行挙動も併せて観測する|src/control-server/persistence/task-plan-workflow-admission.ts:140、tests/unit/awop-04-13-initial-plan-admission.test.ts:354: 静的照合
- CASE|tests/unit/awop-04-13-initial-plan-admission.test.ts|373|残す|意味状態が不明でもNO_CONFLICTを生成すると安全性未確認のTaskがQueueに入る|tests/unit/awop-04-13-initial-plan-admission.test.ts:373、requirements/07-conflict-and-gates.md:170: 静的照合
- CASE|tests/unit/awop-04-13-initial-plan-admission.test.ts|386|残す|兄弟Taskの書き込み競合を比較しないと競合Taskを投入する。診断にProject IDなどを含めない点も検証する|src/control-server/persistence/task-plan-workflow-admission.ts:197、tests/unit/awop-04-13-initial-plan-admission.test.ts:386: 静的照合
- CASE|tests/unit/awop-04-13-initial-plan-admission.test.ts|415|削除可|有効なCode Graph Evidenceと関連付けを拒否すると正当なPlanが停止する。実DBの代替は関連付けを備えたImpactの保存と再送を検証する|tests/integration/awop-04-13-initial-plan-admission.test.ts:371、tests/integration/awop-04-13-initial-plan-admission.test.ts:384、tests/integration/awop-04-13-initial-plan-admission.test.ts:449: 静的照合
- CASE|tests/unit/awop-04-13-initial-plan-admission.test.ts|426|残す|関連、Version、Repository、commit、Generation、statusの不一致を通すと古いGraph Evidenceを根拠にImpactを作成する。実DB群はこの全条件を同一Evidence境界で直接確認しない|src/control-server/persistence/task-plan-workflow-impact.ts:116、tests/unit/awop-04-13-initial-plan-admission.test.ts:425: 静的照合
- CASE|tests/unit/awop-04-13-initial-plan-admission.test.ts|440|残す|Repository所有のsemantic NodeをProject共有の意味Nodeとして受理すると横断Conflictの対象を誤る|tests/unit/awop-04-13-initial-plan-admission.test.ts:440、requirements/07-conflict-and-gates.md:122: 静的照合
- CASE|tests/unit/awop-04-13-initial-plan-admission.test.ts|448|削除可|確認済みsourceの内容変更後に旧Impactを再利用すると古い根拠で実行する。実DBの代替はEvidence digest変更後の再送拒否と既存件数を検証する|tests/integration/awop-04-13-initial-plan-admission.test.ts:477、src/control-server/persistence/task-plan-workflow-impact.ts:11: 静的照合
- CASE|tests/unit/awop-04-13-initial-plan-admission.test.ts|457|削除可|保存したConflict Decisionが最終Queue snapshotと異なると古い判定を使う。実DBの代替が各Taskの保存hashと読み直したsnapshotを比較する|tests/integration/awop-04-13-initial-plan-admission.test.ts:468、requirements/07-conflict-and-gates.md:178: 静的照合
- CASE|tests/unit/awop-04-13-initial-plan-admission.test.ts|471|残す|異なるsemantic NodeとScopeだけで物理的独立を推定するとFILE Impact欠落時に誤ってNO_CONFLICTになる。FILE Impact追加後の判定も対比する|tests/unit/awop-04-13-initial-plan-admission.test.ts:471、requirements/07-conflict-and-gates.md:172: 静的照合
- CASE|tests/integration/awop-04-13-initial-plan-admission.test.ts|101|削除可|テスト用診断がPrisma例外のprivate入力を含むとテスト失敗出力に漏れる。対象は同ファイル内のテスト補助診断であり製品経路の検証ではない|tests/integration/awop-04-13-initial-plan-admission.test.ts:89、tests/integration/awop-04-13-initial-plan-admission.test.ts:101: 静的照合
- CASE|tests/integration/awop-04-13-initial-plan-admission.test.ts|160|残す|保存Graphを同一transactionから読めない、失敗時にrollbackしない、並行再送や承認失効を再検証しない場合に部分保存や無効Planが残る。実producerの試験はcallback引数と承認失効後の呼出抑止を直接検証しない|tests/integration/awop-04-13-initial-plan-admission.test.ts:280、tests/integration/awop-04-13-initial-plan-admission.test.ts:312: 静的照合
- CASE|tests/integration/awop-04-13-initial-plan-admission.test.ts|422|削除可|現行BaselineからImpact、Conflict、Queueを保存できないと正当なPlanが停止する。同一fixtureを使う並行再送の代替は同じ件数と各Taskのsnapshot hashを検証する|tests/integration/awop-04-13-initial-plan-admission.test.ts:449、tests/integration/awop-04-13-initial-plan-admission.test.ts:468: 静的照合
- CASE|tests/integration/awop-04-13-initial-plan-admission.test.ts|449|残す|並行再送で重複Impact、Evidence、Queueや順序逆転が生じるとTaskが重複実行され得る。実DBで順序、snapshot、変更済みEvidenceの再送拒否まで確認する|tests/integration/awop-04-13-initial-plan-admission.test.ts:449、requirements/07-conflict-and-gates.md:128: 静的照合
- CASE|tests/integration/awop-04-13-initial-plan-admission.test.ts|485|残す|古いBaseline、無効な認可・承認、Generation、Impact不足、容量超過、競合や途中失敗でGraphの一部が残ると不正な実行状態になる。実DBで各拒否と全効果のrollbackを確認する|tests/integration/awop-04-13-initial-plan-admission.test.ts:483、tests/integration/awop-04-13-initial-plan-admission.test.ts:529、requirements/07-conflict-and-gates.md:186: 静的照合

## Findings

- 報告（未検証）: 削除可能の判定は記載した代替テストが維持されることを前提とする。
- 報告（未検証）: integration 101は製品仕様ではなくテスト用診断の検証である。削除するとテスト失敗時の診断漏えい防止の自動検証は失われる。
- 報告（未検証）: 実DB試験は環境条件によりskipされるため、静的な代替関係の確認は実行成功を意味しない。

## Follow-up

- なし

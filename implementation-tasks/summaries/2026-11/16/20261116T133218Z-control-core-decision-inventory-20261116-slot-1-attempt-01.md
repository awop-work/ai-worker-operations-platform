# control-core-decision-inventory-20261116 実行Summary

- Task: control-core-decision-inventory-20261116
- Worker: slot-1
- Attempt: 10d34257-236d-463f-b22b-8e26e06d54eb
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-16T13:32:18.389Z

## 実行結果

指定された2ファイルの条件を部分的に調査し、挙動を維持したまま判断の境界を明確化する候補を抽出した。出力の切り詰めにより全体を精査できていないため、網羅的な一覧ではない。

## 変更Path

- なし

## 検証

- 指定2ファイルと対象ディレクトリの指示ファイルを読み取り、条件式を検索: 読み取りのみ実施。長い出力が切り詰められたため、候補周辺を追加確認した。テストは実行していない。

## Findings

- 報告（未検証）: 候補: task-transport.ts:2046 waitingStopResultAuthorization。通常認可の結果、期限切れ待機停止の例外、Command/Resultの識別・世代・内容一致、Task/Queueの鮮度を組み合わせる。順序は通常認可→EXECUTION_MISMATCHとresult種別→再スコープ認可と期限→識別・内容→Task version→Queue version。例外条件を満たさなければ元の認可結果を返し、version advanceの例外判定はexpectedが存在し不一致の場合だけ呼ぶ制約がある。
- 報告（未検証）: 候補: task-transport.ts:2093 authorizeScopedMessage、特に2153–2182、2222–2235、2308–2325。メッセージ種別とTask/Execution状態で再送・停止種別を分類し、期限切れ停止の例外とLease状態を決める。順序は完了済みworkflowの完全一致確認→result/eventの状態別分類→期限切れ停止判定→状態の拒否→待機停止の完全再送確認→Lease選択・検証。非resultや対象外状態では完全再送の非同期照会を行わず、RELEASED Leaseを許す境界と期限切れ例外を維持する必要がある。
- 報告（未検証）: 候補: task-transport.ts:2657 runnerResultSafetyKind および2780 acceptResultInProduction、特に2847–2862、2936–2950。待機停止の認可、取消Commandの識別、安全停止Result、キュー有無に応じたLease解放という別の判断が連動する。分類は受理可能な待機停止を先にSAFE_STOPとし、それ以外は安全停止要約→CANCEL_STOP認可→STOP種別→取消Commandの順に判定する。受理処理では不適格な待機停止・取消を拒否し、キュー未設定かつ待機停止のときだけ直接Lease解放する順序を保つ必要がある。
- 報告（未検証）: 候補: task-transport.ts:2985 acceptEventInProduction、3071–3132。既存Eventの識別と内容一致による再送判断、新規Eventの現在のTask/Execution識別、状態遷移可否を扱う。既存Eventはevent ID側を優先し、識別不一致なら内容比較を省いて拒否、一致なら再送として戻る。新規Eventだけが現在状態の照会とWAITING遷移に進むため、これらの順序とトランザクション内の境界を維持する必要がある。
- 報告（未検証）: 候補: request-plan-control.ts:1148 dispatch処理の既存Operation判定、1160–1179。Requestとactorの識別、operation/versionの一致、payloadの完全一致を分けて扱う。対象Runnerの検証と既存Operationの読取後、Request識別→actor→operation/version→payloadの順に短絡し、一致時のみREPLAY、不一致時は既存Operation IDで拒否する。payload比較を早めたりRunner検証より先に再送を返したりしないことが挙動維持の条件。
- 報告（未検証）: 候補: request-plan-control.ts:1513–1542 のメッセージ処理。WEBかつreplyRecoveryが利用可能なら保存後にretryし、その結果を返す。それ以外ではRequestを読み、intake readerの有無→Request状態→Runner targetの可用性の順にintake snapshot読取を選ぶ。snapshotがnullなら認可拒否となる。保存済みメッセージ、回復経路、待機時にRunner Commandを作らない扱いを保持する必要がある。
- 報告（未検証）: 候補: request-plan-control.ts:2364–2436 acceptConversationResult。送信済みintake contextの存在・Command種別・現行snapshotの鮮度と、成功Resultのdecision適用・予約トランザクションのrollbackを扱う。context存在時はreader→operation→現行snapshotの有無→version互換比較の順、次にSUCCEEDED→decision存在の順で適用する。STALEとAUTHORIZATION_DENIEDはrollback後に別々のエラーへ変換され、適用と予約結果の原子性を維持する必要がある。
- 報告（未検証）: 一体の検証として扱える例: task-transport.ts:3118–3120のTask/Execution scope一致、request-plan-control.ts:2380–2382のsnapshot不在または不一致、同2643–2645の対象operation判定は、それぞれ単一の境界・対象を判断している。分割の必要性をオペランド数だけからは導けない。
- 報告（未検証）: 未精査: 両ファイルの全本文と全条件分岐、特にtask-transport.tsのclaim・artifact・provider処理およびrequest-plan-control.tsのplan作成・revision・review処理。対象外ファイル、正式要件、呼出先実装、テストは調査しておらず、候補は欠陥や仕様違反の断定ではない。

## Follow-up

- 未精査部分を範囲を区切って続けて読み、残りの候補と短絡順序を補完する。

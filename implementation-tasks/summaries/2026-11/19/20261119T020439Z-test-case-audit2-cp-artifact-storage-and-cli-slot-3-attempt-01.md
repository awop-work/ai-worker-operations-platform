# test-case-audit2-cp-artifact-storage-and-cli 実行Summary

- Task: test-case-audit2-cp-artifact-storage-and-cli
- Worker: slot-3
- Attempt: a4e8cc7d-1c03-40fe-964c-27377f575627
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T02:04:39.437Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の指定48宣言を判定した。Artifactの永続化・復旧とCLIの認証・権限・公開結果を検証するケースは残し、通常の製品入力で起きないgetterの読取順や、既存ケースと同じ結果を検証するケースは削除可能と判断した。削除提案はテストの実行結果ではなく、仕様・テスト本体・製品経路の静的照合に基づく。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 指定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f と一致。テストとDB操作は実行していない。
- CASE|tests/integration/awop-09-08-artifact-storage.test.ts|414|残す|正常保存時にMetadataと暗号化本文を別境界に保存し復号読取できなければ共有Artifactを利用できない|src/control-server/persistence/artifact-lifecycle/storage.ts:273; ../ai-worker-operations-platform/requirements/09-interface-and-artifacts.md:216: 静的照合
- CASE|tests/integration/awop-09-08-artifact-storage.test.ts|445|残す|本文書込前のSTAGING transaction失敗時にVolumeへ書くと回収記録のない孤児が残る|src/control-server/persistence/artifact-lifecycle/staging.ts:124; tests/integration/awop-09-08-artifact-storage.test.ts:470: 静的照合
- CASE|tests/integration/awop-09-08-artifact-storage.test.ts|491|残す|正常作成後の所有記録がCOMMITTEDにならなければ復旧対象に残り、正常本文が誤処理され得る|src/control-server/persistence/artifact-lifecycle/staging.ts:44; tests/integration/awop-09-08-artifact-storage.test.ts:503: 静的照合
- CASE|tests/integration/awop-09-08-artifact-storage.test.ts|530|残す|本文書込後のMetadata transaction rollback時に補償と完了記録が欠けると孤児本文が残る|tests/integration/awop-09-08-artifact-storage.test.ts:559; src/control-server/persistence/artifact-lifecycle/recovery.ts:333: 静的照合
- CASE|tests/integration/awop-09-08-artifact-storage.test.ts|581|残す|再起動時にSTAGING所有記録がありMetadataが存在しない場合、回収されなければ孤児本文が残る|tests/integration/awop-09-08-artifact-storage.test.ts:597; src/control-server/persistence/artifact-lifecycle/recovery.ts:357: 静的照合
- CASE|tests/integration/awop-09-08-artifact-storage.test.ts|638|残す|STAGING復旧時にMetadataが存在する場合、本文を削除すると確定済みArtifactが失われる。581行とはMetadataの有無が異なる|tests/integration/awop-09-08-artifact-storage.test.ts:654; src/control-server/persistence/artifact-lifecycle/recovery.ts:357: 静的照合
- CASE|tests/integration/awop-09-08-artifact-storage.test.ts|685|残す|別ProjectのTask参照やArtifact読取を許すとProject境界を越えて情報が漏れる|tests/integration/awop-09-08-artifact-storage.test.ts:695; ../ai-worker-operations-platform/requirements/13-decisions.md:27: 静的照合
- CASE|tests/integration/awop-09-08-artifact-storage.test.ts|717|残す|Project quota超過で保存または自動削除すると容量制限と既存Artifact保持の要件を破る|src/control-server/persistence/artifact-lifecycle/persistence.ts:380; ../ai-worker-operations-platform/requirements/09-interface-and-artifacts.md:210: 静的照合
- CASE|tests/integration/awop-09-08-artifact-storage.test.ts|764|残す|保持期限の記録を再起動後に失う、削除失敗時に本文を失う、または翌日より前に再試行すると保持・復旧を誤る|tests/integration/awop-09-08-artifact-storage.test.ts:792; ../ai-worker-operations-platform/requirements/09-interface-and-artifacts.md:212: 静的照合
- CASE|tests/integration/awop-09-08-artifact-storage.test.ts|863|残す|Volumeが本文を削除した後に応答だけ失敗した場合、取消でATTACHEDに戻すと存在しない本文を提供し、再試行で確定できなければ状態が残る|tests/integration/awop-09-08-artifact-storage.test.ts:891; src/control-server/persistence/artifact-lifecycle/retention.ts:191: 静的照合
- CASE|tests/integration/awop-09-08-artifact-storage.test.ts|1151|残す|削除失敗後の取消時にVolume読取が失敗した場合、本文の存在を確認せず復帰させると欠損を隠す。863行は本文不在を確認できる別条件|tests/integration/awop-09-08-artifact-storage.test.ts:1194; src/control-server/persistence/artifact-lifecycle/retention.ts:191: 静的照合
- CASE|tests/integration/awop-09-08-artifact-storage.test.ts|1228|残す|保持期間中に参照が復活して再び外れたとき起点を更新しないと、新しい参照終了から必要な期間より早く削除される|tests/integration/awop-09-08-artifact-storage.test.ts:1262; ../ai-worker-operations-platform/requirements/09-interface-and-artifacts.md:212: 静的照合
- CASE|tests/integration/awop-09-08-artifact-storage.test.ts|1295|残す|本文削除後のDB確定transactionが失敗した場合、再実行で不在を照合しMetadataを保持したまま削除確定できなければ状態が不整合になる|tests/integration/awop-09-08-artifact-storage.test.ts:1347; src/control-server/persistence/artifact-lifecycle/retention.ts:435: 静的照合
- CASE|tests/integration/awop-09-08-artifact-storage.test.ts|1393|残す|rollback後の補償削除失敗と、その後のDB確定失敗をまたいで再試行できなければ孤児本文や未完了記録が残る|tests/integration/awop-09-08-artifact-storage.test.ts:1458; src/control-server/persistence/artifact-lifecycle/recovery.ts:514: 静的照合
- CASE|tests/integration/awop-09-08-artifact-storage.test.ts|1542|残す|同一Artifact IDの回収処理が未完了の間に再共有を許すと新しい本文を古い回収処理が消し得る。また別Projectから回収を操作できてはならない|tests/integration/awop-09-08-artifact-storage.test.ts:1593; src/control-server/persistence/artifact-lifecycle/staging.ts:108: 静的照合
- CASE|tests/integration/awop-09-08-artifact-storage.test.ts|1623|残す|DELETE_FAILEDの回収対象に確定Metadataが存在する場合、本文を削除すると既存Artifactを失う。638行のSTAGINGとは異なる回収状態|tests/integration/awop-09-08-artifact-storage.test.ts:1643; src/control-server/persistence/artifact-lifecycle/recovery.ts:431: 静的照合
- CASE|tests/unit/awop-09-21-c12-d2/cli-availability.test.ts|56|統合後削除可|正常な現在Sessionの報告を返し、切断・古いSession・heartbeat・generationをUNKNOWNにする必要がある。136行に正常値と同じ各拒否条件を維持したうえで統合できる|tests/unit/awop-09-21-c12-d2/cli-availability.test.ts:136; src/control-server/persistence/runner-cli-availability-repository.ts:232: 静的照合
- CASE|tests/unit/awop-09-21-c12-d2/cli-availability.test.ts|102|残す|欠落・不正な識別子、時刻、Session、generation、payloadからAVAILABLEを推測すると利用不能なCLIを利用可能と表示し得る|tests/unit/awop-09-21-c12-d2/cli-availability.test.ts:103; src/control-server/persistence/runner-cli-availability-repository.ts:241: 静的照合
- CASE|tests/unit/awop-09-21-c12-d2/cli-availability.test.ts|128,158|統合後削除可|子テスト宣言自体はループを通常のassertionへ置き換えられるが、欠落・不正値と認証・binding・時刻境界の各入力と期待結果は親ケースに保持する必要がある|tests/unit/awop-09-21-c12-d2/cli-availability.test.ts:102; tests/unit/awop-09-21-c12-d2/cli-availability.test.ts:136: 静的照合
- CASE|tests/unit/awop-09-21-c12-d2/cli-availability.test.ts|136|残す|無効credential、Sessionやgenerationの不一致、heartbeat期限で古いCLI状態を表示すると実行判断を誤る。30秒前後と正常値も検証する|src/control-server/persistence/runner-cli-availability-repository.ts:286; ../ai-worker-operations-platform/requirements/09-interface-and-artifacts.md:87: 静的照合
- CASE|tests/unit/awop-09-21-c12-d2/cli-availability.test.ts|168,169,184,195,219,239,257,277,299,312|削除可|親と子はいずれもgetterの読取順・回数や読取途中で値が変化する人工的な入力を固定する。製品の投影はDB等から組み立てた値を使用し、通常入力の不正・切断・不一致・期限切れのUNKNOWNは102行と136行で検証される|src/control-server/persistence/project-settings-read-repository.ts:572; src/control-server/persistence/runner-cli-availability-repository.ts:241; tests/unit/awop-09-21-c12-d2/cli-availability.test.ts:102; tests/unit/awop-09-21-c12-d2/cli-availability.test.ts:136: 静的照合
- CASE|tests/unit/awop-09-21-c12-d2/cli-availability.test.ts|328|残す|Runner報告のupsertでSession・generationを失う、余分なraw出力を保存する、または保存失敗を成功扱いすると状態誤認や情報漏えいが起きる|src/control-server/persistence/runner-cli-availability-repository.ts:175; src/control-server/runner-transport/task-transport.ts:3425: 静的照合
- CASE|tests/unit/awop-09-21-c12-d2/cli-availability.test.ts|411|残す|Browser向けCLI状態の直列化時にlocalPath等の余分な情報を通すと内部情報が公開境界を越える|tests/unit/awop-09-21-c12-d2/cli-availability.test.ts:411; ../ai-worker-operations-platform/requirements/09-interface-and-artifacts.md:156: 静的照合
- CASE|tests/unit/awop-09-21-c12-d2/cli-availability.test.ts|481|残す|認証済みCLI報告を専用ingressに配送しない、またはhandler不在を成功扱いすると報告が失われ利用可能状態が更新されない|src/control-server/runner-transport/task-transport.ts:1207; src/control-server/runner-transport/task-transport.ts:3425: 静的照合
- CASE|tests/unit/awop-09-22-c2-d1-control-cli-task-read.test.ts|62|残す|認証済み本人のTask読取でrequestとprincipalをqueryに渡せない、または結果を返せなければCLIから担当Taskを参照できない|src/control-server/task-assignment/cli-task-read.ts:103; tests/unit/awop-09-22-c2-d1-control-cli-task-read.test.ts:71: 静的照合
- CASE|tests/unit/awop-09-22-c2-d1-control-cli-task-read.test.ts|79|残す|requestの本人と認証principalが異なる場合にqueryを実行すると他人のTask情報を読める可能性がある|src/control-server/task-assignment/cli-task-read.ts:103; ../ai-worker-operations-platform/requirements/09-interface-and-artifacts.md:113: 静的照合
- CASE|tests/unit/awop-09-22-c2-d1-control-cli-task-read.test.ts|102|残す|query例外をそのまま返すと内部DB情報が漏れ、成功扱いなら読取失敗を隠す|src/control-server/task-assignment/cli-task-read.ts:121; tests/unit/awop-09-22-c2-d1-control-cli-task-read.test.ts:102: 静的照合
- CASE|tests/unit/awop-09-22-c2-d1-control-cli-task-read.test.ts|119|残す|Bearer credentialと要求のRunner・Session・restore generationを認証境界へ渡さなければ別Sessionや復元前の要求を認証し得る|src/app/api/runner/v1/tasks/read/route-implementation.ts:60; ../ai-worker-operations-platform/requirements/13-decisions.md:34: 静的照合
- CASE|tests/unit/awop-09-22-c2-d1-control-cli-task-read.test.ts|156|残す|認証依存先の障害時にreadを実行または成功扱いすると未認証読取や誤った成功応答につながる|src/app/api/runner/v1/tasks/read/route-implementation.ts:60; src/app/api/runner/v1/tasks/read/route-implementation.ts:92: 静的照合
- CASE|tests/unit/awop-09-22-c2-d1-control-cli-task-read.test.ts|185|残す|claim認証がnullのときclaimを実行すると未認証のTask受領が成立し得る。202行のreadとは別route|src/app/api/runner/v1/tasks/claim/route-implementation.ts:64; ../ai-worker-operations-platform/requirements/09-interface-and-artifacts.md:115: 静的照合
- CASE|tests/unit/awop-09-22-c2-d1-control-cli-task-read.test.ts|202|残す|read認証がnullのときreadを実行すると未認証でTask情報を取得し得る|src/app/api/runner/v1/tasks/read/route-implementation.ts:70; tests/unit/awop-09-22-c2-d1-control-cli-task-read.test.ts:202: 静的照合
- CASE|tests/unit/awop-09-22-c2-d1-control-cli-task-read.test.ts|216|残す|不正な読取requestを受けた際に400を返せず認証へ進むと入力境界の拒否が失われる|src/app/api/runner/v1/tasks/read/route-implementation.ts:50; tests/unit/awop-09-22-c2-d1-control-cli-task-read.test.ts:230: 静的照合
- CASE|tests/unit/awop-09-22-c2-d1-control-cli-task-read.test.ts|241|統合後削除可|getter順は内部実装だが、Bearer欠落・不正値の401と認証済みprincipalのSession不一致の401は公開認証境界として残す必要がある。通常の依存オブジェクトで同じ入力と応答、およびread未実行を別ケースに移す|src/app/api/runner/v1/tasks/read/route-implementation.ts:60; tests/unit/awop-09-22-c2-d1-control-cli-task-read.test.ts:264: 静的照合
- CASE|tests/unit/awop-09-22-c2-d1-control-cli-task-read.test.ts|281|残す|復元世代、Runner、binding、Project権限が失効した場合にTask queryへ進むと権限外情報が漏れる。RepeatableReadと拒否時のtransaction中断も検証する|src/control-server/task-assignment/cli-task-read-production.ts:325; src/control-server/task-assignment/cli-task-read-production.ts:739: 静的照合
- CASE|tests/unit/awop-09-22-c2-d1-control-cli-task-read.test.ts|329|残す|production query中のDB例外が拒否へ変換されないと内部情報が漏れたり、失敗が正常読取に見えたりする|src/control-server/task-assignment/cli-task-read-production.ts:770; tests/unit/awop-09-22-c2-d1-control-cli-task-read.test.ts:329: 静的照合
- CASE|tests/unit/awop-09-22-c2-d1-control-cli-task-read.test.ts|353|残す|認可済みで担当Taskがない場合に空の成功結果を返せなければCLIは正常な空一覧と障害を区別できない|src/control-server/task-assignment/cli-task-read-production.ts:739; tests/unit/awop-09-22-c2-d1-control-cli-task-read.test.ts:353: 静的照合
- CASE|tests/unit/awop-09-22-c2-d1-control-cli-task-read.test.ts|372|削除可|Session失効によるgate拒否がtransactionを中断しSESSION_STALEを返すことは281行の同じgeneration欠落条件で検証済み。commit失敗を起こす人工clientは中断されれば到達せず、別の公開結果を検証しない|tests/unit/awop-09-22-c2-d1-control-cli-task-read.test.ts:281; src/control-server/task-assignment/cli-task-read-production.ts:774: 静的照合
- CASE|tests/unit/awop-09-22-c2-d1-control-cli-task-read.test.ts|402|残す|不正principalがproduction queryに到達した場合、DB queryを行わずIDENTITY_UNAVAILABLEを返す必要がある。79行は別のサービス層のidentity mismatchである|src/control-server/task-assignment/cli-task-read-production.ts:739; tests/unit/awop-09-22-c2-d1-control-cli-task-read.test.ts:402: 静的照合

## Findings

- 報告（未検証）: 「統合後削除可」は、各CASEに記載した入力と観測結果を代替先に実際に残すことが条件。128行と158行は親テスト内の動的子テスト宣言であり、単純に行だけ削除してはならない。
- 報告（未検証）: Artifact integrationケースは専用DBを使う構成の静的確認に限る。今回、DB接続や実行による検証は行っていない。

## Follow-up

- なし

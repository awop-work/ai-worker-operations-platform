# test-case-audit2-cp-request-plan 実行Summary

- Task: test-case-audit2-cp-request-plan
- Worker: slot-1
- Attempt: 1fb10a94-2033-4f3a-9273-58799cc0af29
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-18T17:05:34.652Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f を確認し、指定された39行をそれぞれ一度ずつ報告した。1宣言は代替テストとの照合により削除可、27行は残すと判定し、11行は製品経路または近い代替テストの照合が不足するため未判定とした。親テストとその子テストの行は、それぞれ判定対象として数えた。ファイル変更やテスト実行は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: e093d39b45979b5e05303a6bb7f6600b8e4b0c6f
- CASE|tests/unit/awop-09-21-c2-request-plan-control.test.ts|84|残す|認可済みで会話が空の場合に IDLE を返し、コマンドを作成しない。誤って送信待ち扱いになると復旧表示が壊れる|tests/unit/awop-09-21-c2-request-plan-control.test.ts:84、src/control-server/request/conversation-reply-recovery.ts:118、src/control-server/request/request-production-composition.ts:689: 判定
- CASE|tests/unit/awop-09-21-c2-request-plan-control.test.ts|91|残す|保存済みメッセージの Runner が使えない場合、未送信を保持し WAITING を返す。誤って送信済みになると再送機会を失う|tests/unit/awop-09-21-c2-request-plan-control.test.ts:91、src/control-server/request/conversation-reply-recovery.ts:140: 判定
- CASE|tests/unit/awop-09-21-c2-request-plan-control.test.ts|104|残す|所有者、権限、世代または対象メッセージが変化した復旧要求を拒否する。欠落すると古い会話や権限失効後の再送を許す|tests/unit/awop-09-21-c2-request-plan-control.test.ts:103、src/control-server/request/conversation-reply-recovery.ts:32: 判定
- CASE|tests/unit/awop-09-21-c2-request-plan-control.test.ts|114|残す|復旧コマンドの保存失敗を正常完了や stale と誤認せず、内部エラーを露出しない。障害時の誤分類や情報露出を検知する。ただし模擬 transaction のため実 DB ロールバックの証明ではない|tests/unit/awop-09-21-c2-request-plan-control.test.ts:114、src/control-server/request/conversation-reply-recovery.ts:118: 判定
- CASE|tests/unit/awop-09-21-c2-request-plan-control.test.ts|161|残す|復旧中に binding が消失・変更、または Request context が不一致になった場合に書き込みを拒否する。競合時に別 Runner への送信や古い context の使用を防ぐ|tests/unit/awop-09-21-c2-request-plan-control.test.ts:160、src/control-server/request/conversation-reply-recovery.ts:153: 判定
- CASE|tests/unit/awop-09-21-c2-request-plan-control.test.ts|197|残す|production runtime に C2 control のない Request bridge を渡すと構成を拒否する。欠落すると必要な制御を持たない runtime が起動し得る|tests/unit/awop-09-21-c2-request-plan-control.test.ts:197、src/auth/server-production-runtime.ts:181: 判定
- CASE|tests/unit/awop-09-21-c2-request-plan-control.test.ts|207|残す|既定の Request 構成が C2 control の主要入口を公開する。wiring の欠落で Request 操作が利用できなくなる|tests/unit/awop-09-21-c2-request-plan-control.test.ts:207、src/control-server/request/request-production-composition.ts:729: 判定
- CASE|tests/unit/awop-09-21-c2-request-plan-control.test.ts|224|未判定|固定ロールによる Plan review 認可の構成を扱うが、認可結果と他の近いテストの照合が不足している|tests/unit/awop-09-21-c2-request-plan-control.test.ts:224、src/control-server/request/request-production-composition.ts:548: 固定ロール、失効時の期待結果と代替テストを要確認
- CASE|tests/unit/awop-09-21-c2-request-plan-control.test.ts|306|未判定|production runtime の C2 bridge 公開を扱うが、207行の構成テストとの到達経路の違いを確認できていない|tests/unit/awop-09-21-c2-request-plan-control.test.ts:207、tests/unit/awop-09-21-c2-request-plan-control.test.ts:306、src/auth/server-production-runtime.ts:181: runtime の実際の構成経路と assertion を要照合
- CASE|tests/unit/awop-09-21-c2-request-plan-control.test.ts|541|残す|Web と CLI の開始要求が requester 所有の Runner に対応する entry point と actor を渡す。片方の経路が誤った主体で送信される故障を検知する|tests/unit/awop-09-21-c2-request-plan-control.test.ts:541、src/control-server/request/request-plan-control.ts:1571: 判定
- CASE|tests/unit/awop-09-21-c2-request-plan-control.test.ts|585|残す|Runner の offline、paused、busy、無効 binding と初期 text の有無に応じて WAITING と理由を返し送信しない。故障すると利用不能な Runner へ dispatch したり待機理由を誤る|tests/unit/awop-09-21-c2-request-plan-control.test.ts:580、src/control-server/request/request-plan-control.ts:519: 判定
- CASE|tests/unit/awop-09-21-c2-request-plan-control.test.ts|612|削除可|Runner owner が別人の場合に append を拒否しメッセージを保存しない。同じ条件・操作・認可エラー・未保存の検証は1964行の Runner owner 子ケースが包含し、さらに送信なしも確認する|tests/unit/awop-09-21-c2-request-plan-control.test.ts:612、tests/unit/awop-09-21-c2-request-plan-control.test.ts:1964、tests/unit/awop-09-21-c2-request-plan-control.test.ts:1972、src/control-server/request/request-plan-control.ts:496: 代替を具体的に照合
- CASE|tests/unit/awop-09-21-c2-request-plan-control.test.ts|642|残す|保存後の reply recovery が stale を返した場合、append は conflict 相当の stale を返し、retry は null を返す。保存済みメッセージを消したと誤認しない境界を確認する|tests/unit/awop-09-21-c2-request-plan-control.test.ts:642、src/control-server/request/request-plan-control.ts:1520: 判定
- CASE|tests/unit/awop-09-21-c2-request-plan-control.test.ts|659|残す|同一 idempotency key の会話・承認の再実行と異なる payload の拒否を確認する。欠落すると再試行で重複メッセージや承認コマンドが生じ得る|tests/unit/awop-09-21-c2-request-plan-control.test.ts:659、src/control-server/request/request-plan-control.ts:1496: 判定
- CASE|tests/unit/awop-09-21-c2-request-plan-control.test.ts|755|残す|保存済みコマンドの project、request、actor、operation、version または payload が一致しない場合に replay を拒否する。659行の同一 key 再送とは異なり、別 identity のコマンド流用を防ぐ|tests/unit/awop-09-21-c2-request-plan-control.test.ts:755、tests/unit/awop-09-21-c2-request-plan-control.test.ts:659、src/control-server/request/request-plan-control.ts:1117: 判定
- CASE|tests/unit/awop-09-21-c2-request-plan-control.test.ts|801|未判定|承認済み初期 Plan の scope と replay、および複数行 goal を扱うが、各 assertion と製品経路・近い replay ケースの照合が不足している|tests/unit/awop-09-21-c2-request-plan-control.test.ts:801、tests/unit/awop-09-21-c2-request-plan-control.test.ts:949、src/control-server/request/request-plan-control.ts:1814: scope、title、replay の各観測と代替を要照合
- CASE|tests/unit/awop-09-21-c2-request-plan-control.test.ts|913|未判定|ローカル Plan が不一致の際に dependency graph reader の失敗より conflict を優先するが、この優先順位が外部で必要な契約かを確認できていない|tests/unit/awop-09-21-c2-request-plan-control.test.ts:913、src/control-server/request/request-plan-control.ts:1868: エラー分類の要件と route での観測を要確認
- CASE|tests/unit/awop-09-21-c2-request-plan-control.test.ts|949,955|残す|初期 Plan の local、repository、作成競合時の replay で canonical kind、明示 ID、依存関係を比較する。誤判定は異なる Plan の再利用または正当な再試行の拒否につながる。955行は949行の表形式子テスト|tests/unit/awop-09-21-c2-request-plan-control.test.ts:949、tests/unit/awop-09-21-c2-request-plan-control.test.ts:955、src/control-server/request/request-plan-control.ts:1868: 判定
- CASE|tests/unit/awop-09-21-c2-request-plan-control.test.ts|1057|残す|内容が同じ過去 Task の順序と依存関係が異なる場合に replay を識別する。949行の通常の Task 比較では同一内容の複数 Task の曖昧さを扱わない|tests/unit/awop-09-21-c2-request-plan-control.test.ts:1057、tests/unit/awop-09-21-c2-request-plan-control.test.ts:949、src/control-server/request/request-plan-control.ts:832: 判定
- CASE|tests/unit/awop-09-21-c2-request-plan-control.test.ts|1098|残す|初期 Plan の提案外 Task への依存を拒否する。受け入れると Plan の依存グラフが提案内で解決できなくなる|tests/unit/awop-09-21-c2-request-plan-control.test.ts:1098、src/control-server/request/request-plan-control.ts:832: 判定
- CASE|tests/unit/awop-09-21-c2-request-plan-control.test.ts|1154|残す|仕様意図レビューの拒否理由を Request Plan のエラーへ変換し、成功時は解決処理へ渡す。誤分類は認可拒否や stale を別の障害として公開する|tests/unit/awop-09-21-c2-request-plan-control.test.ts:1154、src/control-server/request/request-plan-control.ts:2454、requirements/07-conflict-and-gates.md:94: 判定
- CASE|tests/unit/awop-09-21-c2-request-plan-control.test.ts|1216|残す|Runner result の stale session と重複 result ID を拒否する。古い実行結果の適用や同一結果の二重反映を防ぐ|tests/unit/awop-09-21-c2-request-plan-control.test.ts:1216、src/control-server/request/request-plan-control.ts:2312: 判定
- CASE|tests/unit/awop-09-21-c2-request-plan-control.test.ts|1281|残す|intake 結果の拒否・例外時に receipt 適用を中断し公開分類を保持する。結果を受信済みとして確定すると安全な再試行を妨げる。模擬 transaction であり実 DB ロールバックの証明ではない|tests/unit/awop-09-21-c2-request-plan-control.test.ts:1281、src/control-server/request/request-plan-control.ts:2396: 判定
- CASE|tests/unit/awop-09-21-c2-request-plan-control.test.ts|1344|残す|Plan review で承認済み scope 外への変更を Contract 再承認へ送る。故障すると未承認範囲の実行や不必要な拒否につながる|tests/unit/awop-09-21-c2-request-plan-control.test.ts:1344、src/control-server/request/request-plan-control.ts:2191、requirements/07-conflict-and-gates.md:224: 判定
- CASE|tests/unit/awop-09-21-c2-request-plan-control.test.ts|1434,1456|残す|review と revision で認可結果の user、project、operation が不一致なら Plan の読み取りや変更に進まない。1456行は1434行の表形式子テスト。認可境界が壊れると他人や他 Project の Plan に作用し得る|tests/unit/awop-09-21-c2-request-plan-control.test.ts:1434、tests/unit/awop-09-21-c2-request-plan-control.test.ts:1456、src/control-server/request/request-plan-control.ts:2081、src/control-server/request/request-plan-control.ts:2197: 判定
- CASE|tests/unit/awop-09-21-c2-request-plan-control.test.ts|1547,1567|残す|Plan 表示時に認可 identity が不一致または認可処理が失敗した場合、レビュー可能表示を false にする。1567行は1547行の表形式子テスト。操作側の1434行とは表示側の失敗時挙動が異なる|tests/unit/awop-09-21-c2-request-plan-control.test.ts:1547、tests/unit/awop-09-21-c2-request-plan-control.test.ts:1567、src/control-server/request/request-plan-control.ts:2017: 判定
- CASE|tests/unit/awop-09-21-c2-request-plan-control.test.ts|1608|残す|Requester と Task assignment が混在する Plan で、revision の表示可否と実行時認可を照合する。差異があると実行できない操作を表示したり権限外の revision を許し得る|tests/unit/awop-09-21-c2-request-plan-control.test.ts:1608、src/control-server/request/request-plan-control.ts:2044、src/control-server/request/request-plan-control.ts:2056: 判定
- CASE|tests/unit/awop-09-21-c2-request-plan-control.test.ts|1785|残す|production の Runner lookup で binding 不在と別 requester を区別する。誤分類すると正当な利用者が認可拒否と扱われ、または不正な主体が可用性エラーとして扱われる|tests/unit/awop-09-21-c2-request-plan-control.test.ts:1785、src/control-server/request/request-production-composition.ts:177、src/control-server/request/request-production-composition.ts:223: 判定
- CASE|tests/unit/awop-09-21-c2-request-plan-control.test.ts|1817|残す|Runner 不在を HTTP 503、認可拒否を 403 に変換する。1785行は内部分類であり HTTP 変換を検証しない|tests/unit/awop-09-21-c2-request-plan-control.test.ts:1817、tests/unit/awop-09-21-c2-request-plan-control.test.ts:1785、src/app/api/projects/[projectId]/requests/route-implementation.ts:151: 判定
- CASE|tests/unit/awop-09-21-c2-request-plan-control.test.ts|1828|残す|別のエラーが予約済み文言を持つ場合も元の分類を保つ。文言だけで認可エラーと判断すると実際の not found や障害を誤った HTTP 応答にする|tests/unit/awop-09-21-c2-request-plan-control.test.ts:1828、src/app/api/projects/[projectId]/requests/route-implementation.ts:151: 判定
- CASE|tests/unit/awop-09-21-c2-request-plan-control.test.ts|1844|残す|production Request 認証が session を route の有効な主体へ変換する。構成が壊れると正当な session が拒否される、または主体が欠落する|tests/unit/awop-09-21-c2-request-plan-control.test.ts:1844、src/control-server/request/request-production-composition.ts:550: 判定
- CASE|tests/unit/awop-09-21-c2-request-plan-control.test.ts|1888,1899|残す|Plan の revision または review 時、承認状態・Project・Request・Contract が現在の context と異なれば Runner や書き込みに進まない。1899行は1888行の表形式子テスト。古い承認を使った変更を防ぐ|tests/unit/awop-09-21-c2-request-plan-control.test.ts:1888、tests/unit/awop-09-21-c2-request-plan-control.test.ts:1899、src/control-server/request/request-plan-control.ts:2116、src/control-server/request/request-plan-control.ts:2223: 判定
- CASE|tests/unit/awop-09-21-c2-request-plan-control.test.ts|1940|未判定|不正な Project context や generation を永続化前に拒否するが、公開入口からその値に到達する条件と、近い入力検証テストの代替範囲が未確認|tests/unit/awop-09-21-c2-request-plan-control.test.ts:1940、src/control-server/request/request-plan-control.ts:1571: route 入力検証と他テストを要照合
- CASE|tests/unit/awop-09-21-c2-request-plan-control.test.ts|1964,1972|残す|Project、Requester、Runner owner、binding の Project または Runner の不一致で会話保存・送信を止める。1972行は1964行の表形式子テスト。欠落すると他主体の Runner へ情報が送信され得る|tests/unit/awop-09-21-c2-request-plan-control.test.ts:1964、tests/unit/awop-09-21-c2-request-plan-control.test.ts:1972、src/control-server/request/request-plan-control.ts:496: 判定

## Findings

- 報告（未検証）: 指定39行のうち、削除可は612行。1964・1972行の Runner owner ケースが同じ入力条件、操作、認可エラー、未保存を確認し、送信なしも確認する。
- 報告（未検証）: 親テストと子テストを別行として報告した。子テスト単独の削除は親の表形式の実行範囲にも影響するため、親子を同じ判断として記録した。
- 報告（未検証）: 模擬 transaction を用いる114行と1281行は制御側の挙動を検証するが、実 DB におけるロールバックや競合を証明しない。

## Follow-up

- 224、306、801、913、1940行について、各テスト本体の残り、公開入口からの到達可能性、および近いテストの assertion を照合する。
- 要件との対応と製品経路の確認を未完了の判定についてさらに精査し、必要に応じて結論を更新する。

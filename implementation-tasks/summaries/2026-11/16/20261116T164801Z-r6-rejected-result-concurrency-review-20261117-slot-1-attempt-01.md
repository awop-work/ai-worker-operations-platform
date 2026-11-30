# r6-rejected-result-concurrency-review-20261117 実行Summary

- Task: r6-rejected-result-concurrency-review-20261117
- Worker: slot-1
- Attempt: d77b16a4-68a4-4faf-8d3a-95c60e703a51
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-16T16:48:01.777Z

## 実行結果

Binding-rejected Resultが先に受理されると、同じ操作の後続SUCCEEDED Resultは受理されない。条件を満たす場合はResult conflictとしてHTTP 503になり、期限切れやdispatch identity不一致ならstaleとしてHTTP 409になる。候補パッチのRemote確認は並行実行がその後に完了する可能性を排除しない。Task・Reservation終端処理の詳細は指定読取範囲外の呼出先にあるため未確認。

## 変更Path

- なし

## 検証

- 指定されたソース、要件、Ticket、未適用パッチの読み取り: 静的調査のみ。制約に従い、テスト、DB、サービス、外部接続は使用していない。

## Findings

- 報告（未検証）: 観測事実: Result routeはResultをparseし、assignedRunnerIdでcredentialを認証してtransportへ渡す。成功は204、staleは409、その他のrepository errorは503となる（src/app/api/runner/v1/remote-cancel/results/route.ts:21、src/control-server/runner-transport/remote-cancel-transport.ts:223）。
- 報告（未検証）: 観測事実: transactionはprojectとhandoff IDで行をロックして読み、operation、Task、Snapshot、binding、action、sequence、payload digest、dispatch attempt、claimed Runner、claim期限を検査する。保存済みSession・Restore Generationを使った現在のRunner authorityとResultのbinding fieldsも照合する。期限判定はclaimExpiresAt < receivedAtであり、等しい時刻はこの条件だけでは失効しない（src/control-server/persistence/remote-cancel-handoff-repository.ts:100、:114、:624）。
- 報告（未検証）: 観測事実: REJECTEDにはobservationがなく、server-owned EvidenceはSUCCEEDEDの場合のみ作成される。REJECTEDはresult ID、status、sequence、Result digestを保存してRECONCILIATION_REQUIREDとし、completed_atをnullにする。成功時だけのfollow-upは呼ばれず、この経路自体はTaskをCANCELEDにせずReservationも解放しない（protocol/runner-api/remote-cancel-transport.ts:138、:510、control-plane/src/control-server/persistence/remote-cancel-handoff-repository.ts:214、:463、:476、:667）。要件はRemoteを確認できるまでCANCELINGとReservationの維持を求める（spec/requirements/07-conflict-and-gates.md:325、:333）。
- 報告（未検証）: 観測事実: 保存済みResultがある場合、result ID、status、sequence、serialized Result digest、Evidence ID・digestの全一致だけがduplicateとして返る。先にREJECTEDが保存された後のSUCCEEDEDは、同じresult IDでもstatusとdigestが異なるためconflictとなる。SUCCEEDED用EvidenceのINSERTは先に試みられるが、conflictは同一transactionを失敗させるためコミットされない。RECONCILIATION_REQUIREDは通常のclaim候補からも外れる（control-plane/src/control-server/persistence/remote-cancel-handoff-repository.ts:91、:463、:517、:667、:728）。
- 報告（未検証）: 並行シナリオ: 有効な同じdispatch attemptと現在のauthorityを保った別実行がRemoteを完了しSUCCEEDEDを送っても、先行REJECTEDとのResult conflictで503となる。claimが期限切れ、別attemptに更新、または他のidentity・authority条件が失われた場合は、それ以前にstale等として拒否され得る。つまり後続成功は204で黙って受理されるのではなく、Remoteの実成功がhandoffの成功Evidenceとして記録されない。Runner loopは送信完了後だけ通知済みにし、例外時は再接続する（control-plane/src/control-server/persistence/remote-cancel-handoff-repository.ts:642、:650、:656、:463、runner/src/runtime/remote-cancel-loop.ts:145、:227）。
- 報告（未検証）: 候補パッチの安全性: 保存済みREJECTED replayは、保存したserialized commandとJournal intentの両方を現在のcommandと完全一致させ、Closeは対象PRが一致するOPEN、Deleteは期待OIDのPRESENT、Revertは対象統合一致かつrevert request ABSENTを確認してから元のREJECTEDを返す（runner-r6-binding-replay-v5-20261117.patch:25、:64）。これは別commandの誤再送や観測時点ですでに完了した操作に対する再送を抑えるが、他実行の停止やRemoteの固定を証明しない。観測後、REJECTED受理前または受理後に別実行がClose、Delete、Revertを完了すれば、上記の成功Result喪失が起こり得る。また初回binding failureのREJECTED送信には、このreplay時のRemote確認は適用されない（同patch:94、:102）。
- 報告（未検証）: 候補パッチのliveness: binding復旧不能、Remoteが既に変化、観測不能、または旧JournalにrejectedCommandがない場合はreplayがnullとなり、通知は保留される。claim期限後は完全一致replayもstaleとなるため、このパッチだけではserverへの収束を保証しない。提示されたCoordinatorの実DB結果は期限前の完全一致replay受理と期限後staleを示すが、並行Remote実行の安全性を検証したものではない。
- 報告（未検証）: 既存Journal並行性との区別: 提示されたfake-port試験は別Journal instanceで同一操作を開始できることを示すが、実server claimやSessionでその並行条件が成立する証明ではない。今回の結論は、契約が指定する「別実行が既にin flight」という条件の下でのResult authorityと観測後の競合に限定する。候補パッチの並行テストもRemote完了後に再観測する順序であり、観測後にRemoteが変化する順序を検証していない（runner-r6-binding-replay-v5-20261117.patch:202、:262）。
- 報告（未検証）: 提案: REJECTEDを確定する前に同一操作の実行が収束したことを保証する仕組み、または受理済みREJECTED後の実Remote結果を安全に取り込む明示的なreconciliation経路を設計し、実claim・Session・期限を含む順序制御テストで検証する。単なるRemote事前確認の追加だけでは競合窓を閉じられない。

## Follow-up

- 指定読取範囲外のremote-cancel-handoff-authority.tsおよびterminal transactionの実装を確認できれば、成功時のTask・Reservation遷移とreconciliationからの復旧可能性を入口からDB mutationまで確定できる。

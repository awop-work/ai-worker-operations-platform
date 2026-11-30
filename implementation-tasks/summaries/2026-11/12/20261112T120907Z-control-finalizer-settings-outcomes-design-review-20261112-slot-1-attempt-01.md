# control-finalizer-settings-outcomes-design-review-20261112 実行Summary

- Task: control-finalizer-settings-outcomes-design-review-20261112
- Worker: slot-1
- Attempt: b1347d77-029e-4c61-9a29-5645bc9b4f73
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-12T12:09:07.969Z

## 実行結果

指定範囲の失敗経路、トランザクション、HTTP応答、継続処理を追跡した。失敗値への置換では、トランザクション内でロールバックを維持し、呼び出し側ごとの既存応答を明示的に保存する必要がある。指定範囲外の直接利用者は調査できないため、呼び出し元の網羅性は未確認。

## 変更Path

- なし

## 検証

- 指定ファイルの読み取りおよび該当箇所の検索: 完了。契約に従い、テスト、DB、Git、外部サービスは使用していない。

## Findings

- 報告（未検証）: 【確認事実：要件】正式Ticketの対象・受入条件は、各自動段階で正本設定を読み直し、設定障害やProject／Task不一致、古いSnapshotを外部書込み前に拒否することを要求する。手動も共通の安全境界を通す（ai-worker-operations-platform/implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-19-C11-D2-control-plane-finalizer.md:59）。
- 報告（未検証）: 【確認事実：失敗の発生元】finalizer-settings-execution.ts:187、:222、:252、:257、:269、:298 は、入力レコードの形状・許可キー・データプロパティ、必須項目、operation、mode／trigger、Project Contextの不正を INPUT_INVALID とする。settings readerの例外と読取値の検証失敗は SETTINGS_UNAVAILABLE に統一する（同:459）。Active ExecutionはTask ID欠落、reader例外、Project・Task・指定Execution・Restore Generation・Snapshot Executionの不一致を ACTIVE_EXECUTION_UNAVAILABLE とする（同:397）。reader呼出し内の transaction／restoreGeneration 欠落も、そのcatchにより ACTIVE_EXECUTION_UNAVAILABLE になる。
- 報告（未検証）: 【確認事実：順序】createCommand／executeは外側の入力、operation、Project Context、commandInputを検査し、commandInputの形状とmodeの後に設定を読み、正本設定でcommandを生成する。Guard refusalまたはautomatic disabledはexecute側mode照合やActive Execution読取より先に返る。その後にmode照合、Active Execution読取、必須のsafety入力構築、safety実行となる（finalizer-settings-execution.ts:446）。command契約やsafety境界の別種の例外、生成時のTypeErrorはこのError familyに含まれない。
- 報告（未検証）: 【確認事実：トランザクション】Task実行と自動各stageは、それぞれ transaction callback内で execution.execute を呼び、現在はsettings familyのthrowがcallbackを拒否してロールバックする（finalizer-production-composition.ts:723、:980）。設定読取自体にはtransactionが渡されていない一方、Active Execution読取には渡される。既存の失敗が必ず書込み後に起こるとは指定範囲から断定できないが、値をcallbackから普通に返せばtransactionは成功扱いとなり、先行または将来の書込みをロールバックできない。
- 報告（未検証）: 【提案：置換境界】createCommandとexecuteの戻り値に既存の3 codeと任意fieldを持つ区別可能な失敗variantを追加し、既存のGuard refusal、disabled、safety結果や他familyの例外を混同しない。transaction callback内でこのvariantを検出した場合は、外部公開しない専用rollback sentinelをthrowし、transaction完了後にそのsentinelだけを失敗値へ戻す。直接execute利用者にも、渡したtransactionの所有者が失敗時にロールバックすべきことを契約として明示する。別のtransaction障害をsentinelやメッセージだけで誤分類しない。
- 報告（未検証）: 【確認事実：Task経路】通常のTask executeでは settings unavailableが503／FINALIZER_TASK_ROUTE_SETTINGS_UNAVAILABLE、active unavailableが409／FINALIZER_TASK_ROUTE_SAFE_STOP、input invalidが400／FINALIZER_TASK_ROUTE_REQUEST_INVALIDに変換される（route-implementation.ts:256、:416）。Browser startはexecuteTaskの例外を捕捉して状態を再読込し、成功なら更新済みviewを返し、再読込失敗ならsafe stopとする（finalizer-production-composition.ts:760）。失敗値を通常結果として扱うとremoteResult参照や応答が変わるため、両経路で同じ挙動を明示的に保持する。
- 報告（未検証）: 【確認事実：自動・HTTP・継続】自動stageはsettings familyを再throwし、triggerとaccepted-verification callerもそのまま伝播する（finalizer-production-composition.ts:980、finalizer-automatic-trigger.ts:302）。Runner HTTPは3 codeすべてを同じcodeの503にする（src/app/api/runner/v1/finalizer/route.ts:313）。値化後はtriggerの既存失敗code表の未登録フォールバックに流さず、同じcode／503を返す分岐が必要。継続処理では失敗が伝播するか、triggerの失敗値ならownerがthrowし、queueが捕捉してhandledにせず後で再試行する（src/auth/server-runtime-owner.ts:633、runner-finalizer-command-queue.ts:781）。成功値やDISABLEDに誤変換すると再試行が失われる。
- 報告（未検証）: 【提案：重点検証】3 failure codeそれぞれについて直接createCommand／executeのvariantとfield、reader例外・不正設定・全Active Execution不一致、複合不正時の現在の優先順位、Guard／disabledの早期返却を確認する。Taskの通常経路とBrowser start、Runner HTTPのcode・status、各自動stageでの停止と後続stage非実行、継続の未handled・再試行を検証する。専用Test DBではcallback内の先行書込みを含む失敗を注入し、rollbackとqueue／auditの部分永続化なしを確認する。既存integration testは設定障害の503とremote未呼出しを確認するが、先行書込みのrollbackは証明しない（tests/integration/awop-09-19-c11-finalizer-settings-execution.test.ts:1010）。

## Follow-up

- 指定範囲外のcreateCommand／execute直接利用者を含む全呼び出し元の網羅確認が必要な場合は、調査対象の読み取り範囲を拡張する。

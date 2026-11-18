# integration-evidence-done-fence-review-20261104 実行Summary

- Task: integration-evidence-done-fence-review-20261104
- Worker: slot-2
- Attempt: bd5db6fc-11aa-46e4-a1eb-86191b75dd8e
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-04T06:36:37.322Z

## 実行結果

静的な制御フロー上、外側の resultSequence が負数で拒否された Result の CONFIRMED Evidence は、その後の Confirmation と DONE 判定に使用され得る。後続処理に、同じ Operation Result が正常に受理されたことを要求するフェンスは確認できなかった。ただし、これだけで Remote 照合や認可の要件違反が成立するとは断定できない。権限失効競合と実際の DONE 到達は専用 DB で未再現であり、Web 認可入口は指定された読取範囲外である。

## 変更Path

- なし

## 検証

- 指定されたソース、テスト、要件、Ticket、既存レビュー Summary の静的読取: 実施。テスト、DB、ネットワーク、外部サービスへの接続は制約により実行していない。

## Findings

- 報告（未検証）: 【観察：Result 受理前の Evidence】src/control-server/runner-transport/task-transport.ts:2694 は対象 Command を識別し、:2702 は内部 integrationConfirmation を抽出する。:2867-2886 では recordRunnerResult が完了した後に外側 status と sequence を検査し、:1901-1908 は負数を拒否する。src/control-server/persistence/integration-confirmation-evidence-repository.ts:472-487, :511-534 は CONFIRMED Evidence を独立した Serializable transaction で確定するため、先行レビューの REVIEW／RUNNING の具体例では、負数による拒否後も Evidence が残り、後段の Operation Result 保存 transaction は開始されない。
- 報告（未検証）: 【観察：Evidence 保存前のフェンス】task-transport.ts:2080-2137, :2235-2342 は現在の Session、Project／Repository／Task／Execution、Claim・Lease、Runner Binding、Repository Binding、ACTIVE かつ未退出の membership、TASK_EXECUTE を検査する。:2362-2393 は Command の Project／Task／Execution／Session／generation と保存済みパラメータを照合する。Evidence repository :262-380 は IMPLEMENT の WAITING／REVIEW、現行 generation と承認済み Contract、Execution の Runner／Session と状態、CONNECTED Session、ACTIVE Runner Binding、ALLOWED Repository Binding、最新の CONFIRMED VERIFIED_IMPACT Snapshot、および内部 Result を検査する。WAITING Task／WAITING Execution には別途 safe-stop 検査があるため、負数の具体例をその状態に一般化できない。
- 報告（未検証）: 【観察：保存後から DONE】src/control-server/workflow/integration-confirmation-production-composition.ts:310-320, :380-434 は現行 generation の CONFIRMED Evidence と最新 VERIFIED_IMPACT を取得し、:201-245 は Project／Task、REMOTE_BASE／CONFIRMED、Snapshot／Repository／base branch の一致から Evidence ID を候補にする。Operation Result の受理との結合はない。:293-307, :436-455 は現在 Execution の Runner 状態と ACTIVE Project Runner Binding から online 状態を判定するが、ここでは Session の CONNECTED 状態や Repository Binding を再照合しない。
- 報告（未検証）: 【観察：Confirmation と更新】src/control-server/workflow/integration-confirmation-web-operation.ts:559-628 は Task version、WAITING／REVIEW、Runner online、候補と Evidence を検査し、再評価した CONFIRMED を writer に渡す。src/control-server/workflow/integration-confirmation-contract.ts:750-822, :1124-1169 は Project／Task、Remote source、統合方法、Snapshot／Repository／branch／対象、Commit と Remote の content・digest、および DONE 条件と必要 Artifact を照合する。これは Runner が報告した照合情報の検証であり、外部 Git への再接続や、正常受理された Operation Result の検索ではない。
- 報告（未検証）: 【観察：DONE writer】src/control-server/workflow/integration-confirmation-production-composition.ts:537-547 は transaction 内で同じ state reader を再実行する。src/control-server/task-assignment/implementation-done-fact-repository.ts:575-716 は現 Assignee、version、状態、WAITING 理由、Execution ID、Runner 状態、未解決 Human Gate、候補・Evidence・Confirmation と DONE 条件を再確認する。:719-817 は条件を CAS 更新し、必要なら WAITING→REVIEW→DONE と遷移する。src/control-server/task-assignment/task-state-repository.ts:981-1039, :1100-1136, :1227-1245 は Execution、状態・version、DONE 条件と Artifact を再検査する。これらの経路には該当 Operation Result の正常受理照合が見当たらない。したがって他のフェンスが満たされれば、拒否 Result の Evidence による DONE は静的に可能な経路であるが、実 DB での到達は未確認。
- 報告（未検証）: 【観察：権限失効】Evidence commit 後に Runner 所有者の membership または TASK_EXECUTE が失効すると、task-transport.ts:2890-2893 の再認可は :2321-2342 により Result を拒否する一方、先行 Evidence transaction は戻らない。DONE writer 自体は現 Assignee を確認するが、上記の範囲では membership／TASK_EXECUTE を再読取しない。Web 認可入口は指定読取範囲外であり、失効した本人の Confirmation が外部入口を通過できるか、別の正当な Assignee による Confirmation が可能か、競合の最終状態は断定できない。
- 報告（未検証）: 【要件との区別】requirements/04-workflow.md:216-228 は Assignee の Runner による Remote 照合と Evidence 記録、:232-238 と :251 は DONE 条件を定める。implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-21-C8-control-manual-integration.md:40-42 は権限外・古い Version・未照合／不一致で DONE に進まないことと、一致した Remote 統合だけを DONE 条件へ渡すことを要求し、:59 は無検証 Payload の Evidence 昇格を禁じる。負の外側 sequence は内部照合が不一致、または Evidence 保存時点で権限外だったことをそれ自体では示さない。全 Result と Evidence の単一 transaction も引用要件から明示的には導けず、要件違反は未確証。
- 報告（未検証）: 【既存挙動とテスト】提示された先行 Summary は HEAD でも Evidence 保存が status／sequence 検査および再認可より前で、独立 transaction だったと記録しており、この順序は今回のリファクタリング以前から存在する。tests/integration/awop-04-13-continuity-validation.test.ts:995-1022 は正常受理された Result の Evidence から DONE への経路を示すが、拒否 Result のケースを証明しない。

## Follow-up

- 【提案】受理境界の整合を修正する場合は、外側 status／sequence を Evidence 保存前に検証し、再認可、Command Result の認可・保存、Evidence 保存と必要な safety queue 処理を同じ Serializable transaction に置く。既存の重複、Snapshot、Binding、状態、認可フェンスを維持する。独立 transaction だけを根拠に仕様違反とは扱わない。
- 【未解決】Web Confirmation の認証・Project membership・操作権限の入口と、権限失効時に Assignee がどう変更されるかを確認するには、指定読取範囲の拡張が必要。
- 【必要な検証】専用テスト DB で負の sequence、Evidence commit 後から Result 再認可前の権限失効、後段保存失敗、再送・並行処理を制御し、Evidence／Operation Result／Audit と Confirmation・DONE を確認する。正常経路と既存の認可・Snapshot・Binding・状態フェンスも回帰確認する。

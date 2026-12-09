# review-c3-reapproval-audit-repair 実行Summary

- Task: review-c3-reapproval-audit-repair
- Worker: slot-1
- Attempt: 0a076c12-e05b-4e27-a67f-1a45b86b053f
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-04T16:05:34.586Z

## 実行結果

固定旧版と現行Rustの再送経路を照合した。全監査欠落時の差は確認できたが、18組の記録は集計のみで、部分欠落時のContract監査の重複処理は許可された読取範囲だけでは確定できない。

## 変更Path

- なし

## 検証

- git show 26d9455、rg、sed、nl による指定範囲の読取: 旧版の再送処理、Rustの永続化、既存試験と要件を照合。テスト、DB操作、ネットワーク接続は実行していない。

## Findings

- 報告（未検証）: 観測: 指定の比較記録は、18組中、全監査がそろうケースでは両版成功、別版の待機監査を引き継いだ6組では両版拒否、全監査が空のケースでは旧版が3件記録しRustが競合したと報告する。部分欠落の個別結果は記載されていない。根拠: ai-worker-operations-platform/implementation-tasks/summaries/2026-12/03/20261203T064749Z-map-reapproval-generation-and-evaluator-parity.md。
- 報告（未検証）: 観測: 旧版26d9455の src/control-server/request/reapproval.ts:224 と :254 はProjectロック、最新承認版、同じRequest・Root・Requester・内容のpending版を検査する。:330 以降は現在IN_PROGRESSの対象Taskを再取得し、各Taskの決定的IDの待機監査を照合する。reapproval-default-ports.ts:90 は既存行の主体、Task、結果、digest、復元世代、actorを検査し、一致なら再利用、不一致なら競合、欠落なら追加する。
- 報告（未検証）: 観測: Rustの crates/awop-control-plane/src/request_contract_reapproval.rs:84 はProjectロック、現在membershipと復元世代、最新承認版、pending版のRoot・digest・actorを検査する。:288 のreplayはContract監査のaffectedTaskCountと同版待機監査の行数だけを比較し、欠落行を追加しない。全監査欠落はNoneと0の比較で競合し、件数が偶然一致しても対象Taskの集合や各行のdigest一致は証明しない。
- 報告（未検証）: 条件別の提案: 対象Taskが2件で全監査が欠落し、既存の承認・復元世代・版の検査を通る場合、同版の各Taskに待機監査2件とContract監査1件を追加する。既存Request、承認済み版、pending版、Approval、Taskおよび既存監査行は更新しない。監査IDとdigestの形式は crates/awop-control-plane/src/request_contract_reapproval_audit.rs:48 にある。
- 報告（未検証）: 条件別の観測と提案: 一部待機監査が欠落する場合、旧版は一致する待機行を再利用し、欠落Taskの待機行を追加した上でContract監査appendを呼ぶ。既存Contract監査がない場合は追加候補となるが、既存Contract監査がある場合のappendの重複・競合結果は今回の読取範囲では確定できない。逆に全待機監査が一致しContract監査だけ欠落する場合、旧版は既存版かつ全TaskがREPLAYならContract監査appendを呼ばない。対象Taskが0件でも同じ条件になるため、旧版が常にContract監査を補うとは言えない。
- 報告（未検証）: 条件別の観測と提案: 別版の待機監査を現在版として再利用せず、同一決定的IDに不一致行があれば競合として全変更を巻き戻す。別版の行や既存行を更新・削除しない。別版の独立したIDの行があるだけで常に拒否されるとは、集計記録からは断定できない。監査はappend-onlyである。根拠: prisma/migrations/00000000000010_awop_09_10_audit_append_only/migration.sql:146。
- 報告（未検証）: 公開経路: Rustでは crates/awop-control-plane/src/runner_conversation_delivery.rs:340 から request_specification_intent_question.rs:82、request_specification_change.rs:75 を経て同一transactionのprepareへ到達する。直接の公開関数 propose も transaction を所有する。修正案はreplay内で対象Taskを正規のTask Plan関係から取得し、IDと内容を個別に照合し、必要な監査だけを同一transaction内で追加すること。既存の認可・承認・復元世代・版の検査を先に維持する。
- 報告（未検証）: 検証提案: tests/integration/awop-03-08-reapproval.test.ts:375 の2 Task実DB fixtureと同:532 の初回・再送検証が旧版の比較入口となる。Rust側は crates/awop-control-plane/tests のDB・HTTP試験基盤を使い、公開配送経路と直接proposeの両方で、全欠落、一部待機欠落、Contractのみ欠落、完全一致、別版・同ID不一致、対象Task集合が異なる同数、0 Taskを確認する。並行する同一再送と不一致再送では、監査の重複がなく、衝突時に部分追加がrollbackされ、Request・版・Approval・既存監査が不変であることを確認する。append-only制約を避けるため、欠落状態は隔離fixtureの初期構築で作る。
- 報告（未検証）: 未解決: 比較記録は18組の個別条件を示さず、旧版Contract監査appendの重複時挙動は指定読取範囲外の永続化実装に依存する。したがって一部欠落全組の旧版実測結果や既存Contract監査がある場合の成功を断定できない。

## Follow-up

- 部分欠落時の旧版結果を確定するには、18組の個別比較記録または旧版の監査append永続化実装を読取対象に追加する。

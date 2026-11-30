# test-audit-cp-r7-lifecycle-followup 実行Summary

- Task: test-audit-cp-r7-lifecycle-followup
- Worker: slot-1
- Attempt: b924e4fe-8639-4f67-b2fe-70427c9a7e0d
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T07:14:56.268Z

## 実行結果

21 nominal nodesを静的に再評価した。独立した安全上の振る舞いがあるケースはA、親や比較・到達性の証拠が不足するケースはUとした。FはDB制約だけから推定していない。テスト実行・変更・外部接続はしていない。

## 変更Path

- なし

## 検証

- 静的調査のみ: テスト・コマンド実行なし。対象ソース、対応ticket、schema、migrations、比較unit、CI定義を読み取り。

## Findings

- 報告（未検証）: 共通根拠: 以下の行番号はすべてcontrol-planeのtests/unit/awop-04-03-r7-reserved-reconciliation.test.ts。親301・386・429は子を生成する集約で独立した挙動がないためU。309、393、442は生成元であり、各パラメータを別ノードとして数える。全21ノード。
- 報告（未検証）: 301 親: U。4子の集約のみ。309 RESERVED: A。7種類の不正reasonを拒否し無書込み、正常reasonでproject/status/versionを含むCASとIN_DOUBT遷移を検査する。237行のrestart例は結果を検査するが、同じ公開メソッドのreason境界やCAS引数を同じ観測で検査しない。309 IN_DOUBT: U。7種類の不正reason拒否と有効reasonで変更なしを検査するが、この直接メソッドの理由検証に実利用契約があるか不明。494行のrestart再試行は同じ入力境界ではない。309 COMMITTED: U。reason拒否と終端状態の無変更を検査するが直接呼出しの利用実態・契約が不明。309 RELEASED: U。同様にreason拒否と終端維持を検査するが同一境界の利用実態・契約が不明。各子の不正reasonはundefined、null、空文字、先頭空白、改行、257文字、数値7。
- 報告（未検証）: 360: U。UNKNOWNと有効／空reasonの組合せで拒否・無書込み・無変更を検査する。reason getterが読まれないという順序自体はC相当の私的実装詳細だが、未知状態を安全に拒否する結果とは別。DBのstatus制約は実DB行を制限するが、unknown入力と注入repository境界を除外できずFにはしない。
- 報告（未検証）: 386 親: U。3子の集約のみ。393 RESERVED with Task: U。Task付きRESERVEDを受け付け、Task IDを消してIN_DOUBTへCASする。再起動時にこの入力が実際に生じるか、Task証拠の消去が契約かは未確定。393 IN_DOUBT with Task: U。有効reasonでIN_DOUBTを維持し変更しない。restart再試行テストはTask付き行の同一入力ではない。393 RELEASED with Task: U。有効reasonでRELEASEDとTask IDを維持する。R6のreadProposalテストは別入口なので同等とは断定できない。schemaはRELEASEDがTaskを持つ実例を明示する（prisma/models/worker-task-proposal.prisma:12）。
- 報告（未検証）: 429 親: U。9子の集約のみ。442 COMMITTED without Task: U。442 COMMITTED without commit time: U。442 COMMITTED with release time: U。442 RELEASED without release time: U。442 RELEASED with commit time: U。442 RESERVED with commit time: U。442 RESERVED with release time: U。442 IN_DOUBT with commit time: U。442 IN_DOUBT with release time: U。各子は対応する不整合行を拒否し、書込み・transactionなし・元行不変を検査。reason getter非読取の順序はC相当だが、拒否・無変更という安全結果は別。tests/unit/awop-04-03-r6-task-handoff-integrity.test.ts:373-384には類似の不整合行があるもののreadProposalという別入口・別mapperであり、同じfaultを必ず検出すると証明できない。制約・migration・注入境界を考慮しても動的参照や旧データ由来の到達性は確定できずFにしない。
- 報告（未検証）: 703: A。独立closureの片方だけstartしたとき他方のfenceが閉じたままであり、それぞれ開始後に開くこと、構成不足時の失敗で閉じたままであることを検査する。再起動前に外部書込みを止める安全要件に関係する（spec: implementation-tasks/04-workflow/tickets/AWOP-04-03-R7-pr18-reserved-reconciliation.md:36-52）。receiver保持、関数同一性、同時start promise同一性の一部は私的実装・mock順序に近く、fence結果と分けて評価する。
- 報告（未検証）: 実装・互換境界: src/control-server/persistence/worker-task-proposal-reservation-reconciliation.ts:548-619は直接メソッドでmap後にreason検証しCASまたは既存状態を返す。実際のreconcileは同ファイル:815-837でmarkInDoubtDirectを呼び、公開markInDoubtProposalを経由しない。静的検索では後者の直接呼出しは対象unit test以外に見つからず、同ファイル:110-117の注入repository用同名hookは別の経路。list結果やcurrent readは同ファイル:386-410,437-441,506-545でmapされる。外部・動的参照や互換用途が存在しない証明にはならない。
- 報告（未検証）: DBと移行: prisma/migrations/00000000000034_awop_04_03_durable_proposal_reservation/migration.sql:27-31はstatus・状態別timestampを制約し、00000000000035_awop_04_03_task_handoff_integrity/migration.sql:4-27は既存COMMITTED欠損Taskと存在しないTask参照を移行前に拒否、同:30-47はTask ID必須と複合FKを追加する。非COMMITTEDのTask IDを一律禁止しない。schema、migration、通常のDB到達性はfake入力・注入repository・互換利用の不存在を証明しない。
- 報告（未検証）: D軸: 対象unitはtsconfig.control-plane-tests.json:69に含まれ、package.json:43-45,51-53、scripts/quality/run-compiled-tests.ts:44-60,83-85,98-125、.github/workflows/ci.yml:18-39から通常CIでcompiled testとして実行される設計。静的確認であり実CI結果ではない。対象はassertを持ち一律Dとは判断しない。専用DB integrationは.github/actions/run-workflow-database-gates/action.yml:62、.github/workflows/ci.yml:158-195によりworkflow_dispatchのworkflow gate側で、PR critical gateとは別。
- 報告（未検証）: 限界: fakeClientの$transactionは単にcallbackを呼ぶ（対象test:107-109）。rollback、分離、実DB競合や原子性を証明しない。比較は静的検索であり実行・mutation testing・外部consumer・動的プロパティ参照・過去deployデータを確認していない。提示された開始時statusはbaseline短縮IDと一致するが、完全SHAの実測検証はしていない。

## Follow-up

- Uを削除候補に確定する前に、直接メソッドと注入repositoryの所有者に互換・動的利用とTask付き／不整合行の入力契約を確認する。Bとする場合は同じ入口、入力、観測、故障を検出する代替テストを示す。

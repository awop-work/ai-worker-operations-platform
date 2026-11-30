# refactor-claim-replay-fence-review 実行Summary

- Task: refactor-claim-replay-fence-review
- Worker: slot-2
- Attempt: fbe7e9fb-ecd2-44f8-8926-447eb7463945
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-10-28T08:24:12.365Z

## 実行結果

指定された replay と contract fence の全行を確認し、独立した判断軸が混在する保守上の候補を2件特定した。編集対象の transaction 実装は指定どおり読んでいないため、実際の呼出順序と本番配線の確認は未完了。

## 変更Path

- なし

## 検証

- shasum -a 256 on the two target files: replay は 8712d14ab416f99e19624a46f0d386201013eeb0d13fd93c0cef0edf8bcd602f、fence は ea465d32f6384c50557776b0c03f6a5bd941071f0a45a02d46cfb7399b8f63df。指定値と一致。
- Read-only inspection: 対象2ファイル全体、requirements/06-task-assignment.md、requirements/03-request-contract.md の関連箇所、関連テストと指定スキルを確認。テスト、DB、ネットワークは使用していない。

## Findings

- 報告（未検証）: Replay の照合軸: claim-reservation-replay.ts の SHA 8712d14ab416f99e19624a46f0d386201013eeb0d13fd93c0cef0edf8bcd602f、302–358行では、command は identity・payload・version に分けられている一方、execution、claim、lease、reservation は各行単位で identity、restore generation、contract version、attempt、reservation 内容を混在させている。例えば generation や contract version の照合方針を変更すると複数の行別 predicate を横断して確認する必要があり、照合漏れの危険がある。最小案は同ファイル内で独立して変わる不変条件を名前付き predicate に整理し、既存の比較をすべて維持すること。これは現在の不具合の断定ではない。存在・完全性検査は221–300行の persistence error、INVALIDATED と入力不一致は365–367行の replay conflict という優先順を維持し、照合を transaction 外へ移さない。既存テスト tests/integration/awop-06-03-same-task-concurrency.test.ts:892–966 は同一再送と payload・execution・version の変更を、969–1046行は並行再送を、1050–1113行は応答消失後の snapshot 再送を扱う。generation や reservation 内容を各軸として変更した場合の網羅性は今回確認できていない。
- 報告（未検証）: Contract fence の検証境界: claim-reservation-contract-fence.ts の SHA ea465d32f6384c50557776b0c03f6a5bd941071f0a45a02d46cfb7399b8f63df、70–177行は各 DB read の結果に対して存在・shape・project／record identity と、Request の APPROVED 状態や最新承認 Version の業務判断を同じ guard に混在させる。独立して変わる row projection と承認・version 規則の変更時に、各 guard の安全条件を同時に読み直す必要がある。最小案は同一関数内で各 read 直後の shape／identity 検証と承認状態・最新 Version の判断を意味単位に分けること。DB read の順序、Project lock 後かつ書込み前という意図、最新承認の検索条件・順序、INELIGIBLE、競合例外の伝播とその他の PERSISTENCE 変換を維持する。requirements/03-request-contract.md:189–191 は承認済み Version の不変性を定める。tests/unit/awop-06-02-claim-reservation-transaction.test.ts:305–316 は競合と読取失敗の error mapping を検査するが、確認範囲では各 fence guard の成功・拒否を直接検証するケースは見つけていない。既存の実 DB テストを確認し、不足する場合は再承認前後の受領拒否と部分書込みなしを検証する必要がある。
- 報告（未検証）: 区別すべき現状: replay の完全性検査にある各 null 検査は永続 row の存在・完全性という同じ軸であり、分岐数だけを理由に分割する必要はない。snapshot 更新は claim-reservation-replay.ts:385–410 にあり、同一 outbox row・同一 transaction への保存を維持する必要がある。fence の45–54行は delegate 不在で検査を省略するテスト double 向けの経路であり、本番 Prisma に同じ欠落が起きる証拠は確認していない。この経路の削除や fail-closed 化は挙動変更なので、上記の挙動維持リファクタリングとは別に評価すべきである。
- 報告（未検証）: 認可の不変条件: requirements/06-task-assignment.md:33–43 は再送による二重受領防止、解除済み受領の復活防止、現在の権限確認と原子性を要求する。tests/integration/web-self-task-receipt.test.ts:220–225、246–255 は解除後の古い操作と権限失効後の replay を扱う。これらのテストは読取のみであり、実行結果ではない。

## Follow-up

- transaction 実装の編集完了後、呼出元で authoritative replay、認可再確認、Project lock、contract fence、書込みの順序と production wiring を確認する。
- 実 DB の fence 成功・再承認後拒否、replay の generation／reservation 不一致、および不完全 snapshot と INVALIDATED が重なる場合の error priority を既存テストで保護できるか確認する。

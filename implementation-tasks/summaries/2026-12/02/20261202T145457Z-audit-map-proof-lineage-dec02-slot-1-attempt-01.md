# audit-map-proof-lineage-dec02 実行Summary

- Task: audit-map-proof-lineage-dec02
- Worker: slot-1
- Attempt: 5aad732d-2b02-45f6-8caf-6ec49b5f0663
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T14:54:57.493Z

## 実行結果

固定版の旧 26d9455 → Rust 81a55d6 を製品原典で照合した。不変コピーと承認適用の通常の新規作成経路は対応するが、旧関数の既存対象への再試行・修復と、全ノード・辺の同一性を検証する境界はRustで同じ形には移植されていない。DBを使った動作・競合検証と、通常データで辺の省略条件が成立し得るかは未確認。

## 変更Path

- なし

## 検証

- git show / git grep: 26d9455 と 81a55d6 の対象ソース・呼出し元を照合: 読取専用で確認。実装、再ビルド、DB操作、外部接続は行っていない。
- requirements および docs/migrations/rust/2026-11-30-parity の関連箇所を検索: 要件と既存のケース索引・比較状況を確認。既存表は本対象を部分照合としており、6条件のRustとの個別副作用比較を完了した証拠にはならない。

## Findings

- 報告（未検証）: 【要件】requirements/03-request-contract.md:86,90 は、同一Snapshot・Restore Generationの確定済み根拠を別Repositoryの確定による繰り上げ後も保持し、変更された未確認内容を自動確定しないことを要求する。
- 報告（未検証）: 【全呼出し元】旧 map-snapshot-confirmed-evidence.ts:55,74 の製品呼出しは、不変コピーが baseline-draft-map-transaction.ts:459、initial-impact-baseline.ts:156、map-change-set-apply-repository.ts:1411、承認適用が同:1403。試験からの直接呼出しは tests/unit/map-snapshot-confirmed-evidence.test.ts と tests/integration/awop-08-04-baseline-draft-persistence.test.ts:3610,3622。Rustの初期確定は baseline_draft_edit.rs:358-369 → baseline_map_publish.rs:461-465、増分適用は map_incremental_application.rs:62-93 → map_incremental_application_write.rs:83-113。後者は lib.rs:50 の公開ライブラリであり、配布ソース内の製品サーバーからの呼出しは確認できない。既存 standalone-capabilities.md:45 も旧新とも通常サーバーからの自動適用呼出しを確認できないと記載する。
- 報告（未検証）: 【不変コピーの選択】旧 map-snapshot-confirmed-evidence.ts:29-43,55-70 は異なる版、sourceがCURRENTまたはSUPERSEDED、targetがCURRENT、project・repository・generation・kind・base commit・source digestと整列済み全ノード・全辺の一致を要求し、source版・同世代のCONFIRMED evidenceのみコピーする。Rust初期確定は baseline_map_publish.rs:34-62,154-173,461-465 で対象外RepositoryのCURRENT版をロック・SUPERSEDED化し、その属性から新CURRENT版を作り同世代のCONFIRMED evidenceを選ぶ。Rust増分適用は map_incremental_application_write.rs:23-47,70-112,265-285 で対象外のCURRENT Code Graphを同様に繰り上げる。いずれも生成によって版属性を揃えるが、既存の任意targetを比較する旧関数の汎用境界はない。
- 報告（未検証）: 【ノード・辺】旧は map-snapshot-confirmed-evidence.ts:9-14,40-43 でノードのID、表示名、責務、親、状態、統合先と、辺の両端、関係、状態、evidence IDを全件比較する。Rust増分の不変コピーは map_incremental_application_write.rs:234-261 で両集合をそのままINSERT SELECTする。Rust初期確定は baseline_map_publish.rs:117-150,165-166 でノード全件をコピーする一方、辺は両端が新版のノードに存在するものだけをコピーし、競合はDO NOTHINGとする。そのため旧の全件同一性検証とは同一ではなく、該当する元データでは辺が省かれた版にも根拠を付け得る。通常の有効データでその条件が成立するかは、DB制約・実データを確認しておらず未確定。
- 報告（未検証）: 【承認適用】旧 map-change-set-apply-repository.ts:1321-1362,1403-1407 は変更セットとIntegrationを検証したうえで、旧 map-snapshot-confirmed-evidence.ts:74-90 がCURRENT target、同project・repository・kind・generationのsourceに属する指定taskのCONFIRMED INTEGRATIONを要求する。Rust map_incremental_application.rs:96-125、map_incremental_application_proof.rs:22-53,202-243,246-275、map_incremental_application_write.rs:83-108,265-287 はCURRENTの同一対象から新targetを生成し、指定task・source版・世代の該当Integrationを選択する。承認とIntegrationの個々の全判定が旧版と完全一致するかは、この照合では未検証。
- 報告（未検証）: 【保存項目】旧 map-snapshot-confirmed-evidence.ts:107-140 と Rust baseline_map_publish.rs:175-193、map_incremental_application_write.rs:289-315 は、所有種別、task、execution、contract version、artifact、evidence/source種別、generation、作成者を保持し、新ID・target版・作成時刻を設定する。元summaryにoperation、source版、source evidence ID、source digestを含む provenanceを設定し、新digestを計算する。summaryがobjectでなければ失敗する。Rust baseline_publish_digest.rs:123-170,207-216 は旧JSON順序を再現する専用エンコードを持つが、全JSON値について同一digestになることは実行比較していない。
- 報告（未検証）: 【再試行・修復】旧 map-snapshot-confirmed-evidence.ts:45-52,119-129 はtargetとsource evidence IDで既存行を探し、status・generation・所有と関連ID・種別・digestが一致すれば追加せず、不一致なら失敗する。Rust両書込み箇所は新targetを生成してから証拠をINSERTし、既存targetのlineage照合や修復入口は見当たらない。通常の確定・適用が同一版を二重作成しないよう版状態とtransactionで保護されることと、旧の同一target修復・不一致検出を提供することは別である。通常操作で修復が必要となる頻度や影響は未確認。
- 報告（未検証）: 【transaction・lock】旧 map-snapshot-confirmed-evidence.ts:94-102 はsource/target MapをID順FOR UPDATE、sourceのCONFIRMED evidenceをID順FOR SHAREでロックし、呼出し元のtransactionに参加する。旧増分適用は map-change-set-apply-repository.ts:1577-1581 でSerializable。Rust初期確定は baseline_draft_edit.rs:358-369,411 と baseline_map_publish.rs:34-43,167-173 により同一transaction内でMapをFOR UPDATE、選択証拠をFOR SHAREしてcommitする。Rust増分適用は map_incremental_application.rs:76-92,100-117 と map_incremental_application_write.rs:23-28,273-277 によりSerializable、projectおよびMapのロック、選択証拠のFOR SHAREを使う。旧の任意既存targetを含む再試行ロックと同一ではなく、競合時の実際の結果は未検証。
- 報告（未検証）: 【既存表】docs/migrations/rust/2026-11-30-parity/remaining-assertion-batches.tsv:90 は旧6ケースに個別の機能比較リンクがないとし、source-units.tsv:364 はRust担当を個別確定していない。case-oracles.tsv:2674-2679 は試験条件の索引であり、移植の成功結果としては扱えない。

## Follow-up

- 専用Test DBを使える別の検証工程で、両経路の保存項目・digest、既存targetへの一致／不一致再試行、証拠失効との競合、辺の両端欠落時のロールバックまたは保存結果を固定版同士で比較する。
- 通常運用で既存targetの証拠修復が必要か、また辺の両端欠落を永続化制約が排除するかを、許可されたschema・運用範囲で確認する。

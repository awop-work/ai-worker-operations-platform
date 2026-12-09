# g2-protocol-legacy-contract-coverage 実行Summary

- Task: g2-protocol-legacy-contract-coverage
- Worker: slot-1
- Attempt: 53c35f91-e509-43e2-b4fa-e49896a91e61
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-12-05T08:45:41.397Z

## 実行結果

11c5bc6 の旧 TypeScript テスト 25 件を現在の Rust JSON 境界と照合した。実行したケースでは不一致は見つからなかったが、一部の個別条件は未実行のため、全件の互換性確認は完了していない。追跡対象ファイルは変更していない。

## 変更Path

- なし

## 検証

- cargo test --offline --locked -j 2 -p awop-protocol --lib scope_tests: 成功。2 passed、0 failed。共有 fixture 6 件と参照整合性テストを実行。
- cargo run --offline --locked -j 2 --manifest-path [local path omitted] --bin scope_check: 成功。合成 JSON で参照、承認待ち、unavailable reason、影響分析、大容量境界を実行。50,000 graph nodes と 100,000 relations、200,000 total nodes、64 MiB を受理し、200,001 nodes と 64 MiB + 1 byte を拒否。
- cargo run --offline --locked -j 2 --manifest-path [local path omitted] --bin scope_extra: 成功。合成 JSON で assessment の不備、directory と scope、旧 context、path、impact、承認待ち操作を追加確認。

## Findings

- 報告（未検証）: 以下の分類は旧テストの名前ごとの結果。確認済みは記載した JSON 条件についての実行結果であり、そのテスト内の全 assertion を実行したことを意味しない。
- 報告（未検証）: 1. assessment prose: 確認済み — 複数行を受理し制御文字を拒否。identifier と path の改行は未実行。
- 報告（未検証）: 2. unavailable Maps: 確認済み — 3 種の reason を保持し、truncated を拒否。各 reason の nodes 混入と context 経由の保持は未実行。
- 報告（未検証）: 3. legacy Maps: 確認済み — omitted unavailableReason を補わず保持。
- 報告（未検証）: 4. invalid unavailable reason: 確認済み — 未知、空、null、数値、object、利用可能 map での指定を拒否。extra field は未実行。undefined、Symbol、accessor は TypeScript object-only 境界。
- 報告（未検証）: 5. A-only and B reference-only: 確認済み — draft を受理。Object.freeze は TypeScript object-only 境界。
- 報告（未検証）: 6. B without necessity: 確認済み — B の追加を拒否。
- 報告（未検証）: 7. awaiting approval draft: 確認済み — 新規 draft を拒否。
- 報告（未検証）: 8. A+B with necessity: 確認済み — 両 repository の変更と対応 scope、map 参照を受理。
- 報告（未検証）: 9. uncertainty and missing rationale: 確認済み — UNCERTAIN、空の理由、空の unchangedImpact、範囲外 criterion、assessment 欠落を拒否。
- 報告（未検証）: 10. missing, stale, fabricated and cross-repository references: 確認済み — null version、古い version、他 repository の node、架空 path を拒否。利用不能 map と allowedRepositoryIds の欠落は未実行。
- 報告（未検証）: 11. contained file and exact scope: 確認済み — directory 配下の新規ファイルを受理し、異なる scope を拒否。
- 報告（未検証）: 12. unsafe paths and objects: 確認済み — 別の canonical path ケースで絶対・遡上・環境ファイル等を拒否。重複 assessment と旧テストの 513 nodes は未実行。accessor は TypeScript object-only 境界。
- 報告（未検証）: 13. legacy contexts and contracts: 確認済み — assessment のない contract と v1/v2 context、両 draft を受理。v2 に v3 の maps を付加した拒否は未実行。
- 報告（未検証）: 14. 50,000 graph nodes and 100,000 relations: 確認済み — map で全 graph を保持し、末尾の架空参照を拒否。context 経由の保持、末尾 impact、各件数の超過は未実行。
- 報告（未検証）: 15. 200,000 nodes: 確認済み — 200,000 を受理し 200,001 を拒否。単一 kind の 50,001 と repository 数の超過は未実行。
- 報告（未検証）: 16. 64 MiB: 確認済み — serialized JSON が 67,108,864 bytes の場合に受理し、1 byte 超過を拒否。
- 報告（未検証）: 17. UTF-8 bytes across maps: 未実行 — 複数 map と Unicode を組み合わせた旧ケースは実行していない。
- 報告（未検証）: 18. array hooks, tail accessors and secrets: TypeScript object-only 境界 — array hooks と accessor。共有 Rust テストで secret と環境ファイル path の拒否を確認したが、旧ケースの末尾位置では未実行。
- 報告（未検証）: 19. canonical planning paths: 確認済み — 4 種の許容 path と旧テストの 10 種の拒否 path を path parser で実行。map 経由の許容は未実行。
- 報告（未検証）: 20. manual impact and contract authority: 確認済み — 有効な参照と command/result を受理し、result 内の draft authority を拒否。旧ケースの graph node 自体を引用した command/result は未実行。
- 報告（未検証）: 21. invented, foreign, stale and unrelated impact evidence: 確認済み — repository、version、node、path の不正と PLANNING actor を拒否。環境ファイル impact path と graph relation の foreign node はこのケースでは未実行。
- 報告（未検証）: 22. empty and reference-only findings: 確認済み — 空の findings、limitation、REFERENCE_ONLY を受理し、65 findings と private path limitation を拒否。
- 報告（未検証）: 23. impact while awaiting approval: 確認済み — impact command/result を受理し、REQUEST_MESSAGE と REQUEST_ANSWER を拒否。
- 報告（未検証）: 24. impact list accessor: TypeScript object-only 境界 — JSON には accessor を表現できないため未実行。
- 報告（未検証）: 25. invented directory descendants: 確認済み — 実在 directory に架空 descendant を追加した impact を拒否。
- 報告（未検証）: 実行した JSON ケースに mismatch はない。English message や error enum の差は互換性変更として数えていない。Consumer への影響は今回の実行結果からは特定していない。
- 報告（未検証）: 開始前から複数の未コミット変更が存在し、その現在のスナップショットを検証した。旧 TypeScript 25 件の実行自体は今回再実行していない。

## Follow-up

- 未実行と明記した JSON 条件、特に Unicode の複数 map にまたがる 64 MiB 境界、graph 超過と context 経由の末尾参照を追加実行して完全な分類を行う。

# g2-protocol-legacy-contract-coverage 実行Summary

- Task: g2-protocol-legacy-contract-coverage
- Worker: slot-1
- Attempt: 41280d89-d399-4570-bd43-204a58f5e471
- Outcome: completed
- Execution Repository: protocol
- Updated At: 2026-12-05T09:03:01.212Z

## 実行結果

r4 attempt 53c35f91-e509-43e2-b4fa-e49896a91e61 の未実行 JSON 条件は、指定された Coordinator の実行証拠と補足 probe の内容に対応する。指定された試験マトリクスに残る未検証 JSON 条件はない。旧 Node baseline は 25 件成功。追跡対象ファイルは変更していない。

## 変更Path

- なし

## 検証

- git hash-object crates/awop-protocol/src/rules/browser/mod.rs crates/awop-protocol/src/rules/runner/request_intake.rs: 成功。順に 990ebbd96fa5e362b31f91a57984edd772db44e4、c5cde1343bcbce5d8e7cc8853a287a35d5c1c96b。指定された補足実行の source blob と一致。
- git diff --check: 成功。
- 指定された Coordinator 記録、前回 Worker mapping、scope_check・scope_extra・scope_followup・scope_edges の source 照合: 完了。契約で指定された Coordinator の旧 Node 25 passed と、独立した scope_followup・scope_edges の compiled/probe exit-zero 結果を実行証拠として使用した。成功済みの大規模 probe は再実行していない。

## Findings

- 報告（未検証）: scope_followup の assertion は、Unicode を含む複数 map の UTF-8 byte 上限、各 unavailable reason の Context3 保持と nodes 混入拒否、extra field と v2 の maps 混入拒否、canonical path の map 経由の受理、513 個の重複 nodes と末尾の不正 path の拒否、identifier/path の改行拒否に対応する。
- 報告（未検証）: scope_edges の assertion は、assessment の保持と重複拒否、利用不能 map・許可 repository 欠落、末尾の secret と unsafe path の拒否、Context3 の全 graph 保持と末尾 node の impact、graph・単一 kind・repository 数の上限超過、manual impact command/result、unsafe impact path と foreign graph relation の拒否に対応する。
- 報告（未検証）: scope_check と scope_extra の実内容も確認した。旧 scope/impact の主要な許容・拒否条件と legacy context、path、承認待ち操作の比較に対応する。Coordinator 記録には 50,000 nodes・100,000 relations、200,000 nodes、64 MiB と上限超過の実行結果が記録されている。
- 報告（未検証）: アクセサと getter の非実行、Symbol・undefined・array hooks、Object.freeze による immutable object は TypeScript の object semantics として既存 TypeScript 試験に残る。JSON/Rust の probe とは別の検証対象である。
- 報告（未検証）: 既存の未コミット差分は保持した。

## Follow-up

- なし

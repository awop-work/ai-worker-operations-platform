# g2-protocol-legacy-contract-coverage 実行Summary

- Task: g2-protocol-legacy-contract-coverage
- Worker: slot-1
- Attempt: 1aa8666c-4916-4761-a0bd-5d393c0115f5
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-12-05T08:55:12.315Z

## 実行結果

r4 の未実行条件を補足 probe のソースとコンパイル済み artifact に照合した。指定された Coordinator の成功結果を前提とすると JSON 条件はカバーされるが、Coordinator の比較 summary と実行ログを確認できなかったため、独立した実行証拠の照合は完了していない。追跡対象ファイルは変更していない。

## 変更Path

- なし

## 検証

- git hash-object crates/awop-protocol/src/rules/browser/mod.rs crates/awop-protocol/src/rules/runner/request_intake.rs: 成功。順に 990ebbd96fa5e362b31f91a57984edd772db44e4、c5cde1343bcbce5d8e7cc8853a287a35d5c1c96b。指定された補足実行時の blob と一致。
- git diff --check: 成功。
- 既存 probe のソース、依存情報および実行ファイルの文字列検査: 4 ソースを読み、scope_followup と scope_edges の各実行ファイルに対応する assertion と成功メッセージが含まれることを確認。実行ファイルの存在と内容だけでは実行成功やソース blob の同一性を独立して証明できない。重い probe は再実行していない。

## Findings

- 報告（未検証）: r4 attempt 53c35f91-e509-43e2-b4fa-e49896a91e61 の partial report を確認した。旧 Node baseline 25 passed と二つの補足 probe の exit zero はタスク契約に記載された Coordinator の証拠として扱い、今回再実行していない。
- 報告（未検証）: r4 で未実行だった identifier/path 改行、各 unavailable reason の nodes 混入と Context3 経由の保持、extra field、v2 への maps 混入、重複 assessment と 513 nodes、末尾の secret/path、map 経由の canonical path は補足ソースの assertion に対応する。
- 報告（未検証）: 利用不能 map と許可 repository 欠落、Context3 経由の全 graph と末尾 impact、graph の各上限超過、単一 kind と repository 数の超過、Unicode を含む複数 map の UTF-8 byte 上限も補足ソースに対応する。
- 報告（未検証）: manual impact の graph node を含む command/result、unsafe impact path、foreign graph relation も scope_edges の assertion に対応する。契約に記載された成功結果がこれらのソースと実行 artifact に対応することを前提とすれば、r4 が列挙した未実行 JSON 条件は解消される。
- 報告（未検証）: accessor と getter の非実行、Symbol や undefined、array hooks、Object.freeze による immutable object は TypeScript の object semantics であり、JSON/Rust probe による確認とは別に扱う。
- 報告（未検証）: 既存の多数の未コミット変更を保持した。Coordinator の protocol-scope-and-impact summary は指定の summaries 内検索で見つからず、個別コマンドの実行ログと旧 Node baseline の独立検証はできなかった。

## Follow-up

- Coordinator の protocol-scope-and-impact summary または両 probe の実行コマンドと exit-zero 記録の所在を提示し、ソース blob・artifact と実行結果の対応を最終照合する。

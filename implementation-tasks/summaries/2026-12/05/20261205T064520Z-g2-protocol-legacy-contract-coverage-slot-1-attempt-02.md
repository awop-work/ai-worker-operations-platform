# g2-protocol-legacy-contract-coverage 実行Summary

- Task: g2-protocol-legacy-contract-coverage
- Worker: slot-1
- Attempt: 2bd301b4-0841-4436-835d-3d71141b0b0d
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-12-05T06:45:20.511Z

## 実行結果

指定された Rust セレクターは両方成功した。固定コミット 11c5bc6 の旧テストと実装、および現行 Rust 実装を照合したが、共有 fixture に含まれない JSON 入力の合成プローブはコンパイル完了前に中断したため、全 assertion の実行結果と差分の確定には至っていない。既存差分と共有 fixture は変更していない。

## 変更Path

- なし

## 検証

- cargo test --locked --offline -p awop-protocol --lib progress_order_and_replay: 成功。1 passed、40 filtered out。
- cargo test --locked --offline -p awop-protocol --lib digest_excludes_only_root_fields: 成功。1 passed、40 filtered out。
- cargo run --offline --manifest-path [local path omitted] --target-dir target --quiet: 合成 Rust プローブのコンパイル中に中断。終了コード 130、入力ごとの実行結果は得られていない。

## Findings

- 報告（未検証）: 旧 Progress テストの endpoint 定数は /api/runner/v1/initial-analysis/progress。Rust の対応は parse_initial_analysis_progress と compare_initial_analysis_progress。共有 fixture は ANALYZING、FAILED、FAILED の reason 欠落、成功時の reason 追加を含むが、今回は既存の成功証拠として読み取りのみ行った。
- 報告（未検証）: progress_order_and_replay は同一内容を replay、sequence 1 の PUBLISHING を new、逆順を stale エラー、同一 sequence で phase を変更した場合を replay changed content エラーとして実行確認した。同一 phase の sequence 増加は旧テストに assertion があるが、今回の Rust セレクターでは個別に実行していない。
- 報告（未検証）: 旧 Progress テストの RESOLVING・PUBLISHING の受理、各空白・不正 ID、負の restoreGeneration・sequence、安全整数上限超過、未知 phase、追加 rawLog の拒否は Rust の分岐を静的に照合したが、個別の実行証拠は未取得。FAILED の不正 reason も同様。
- 報告（未検証）: 旧 Proposal テストの正常値と重複 relationship は共有 fixture に存在する。parse_initial_impact_supervisor_proposal の静的照合では、追加 taskId、空 nonce、パス由来 feature identity、重複 relationship は拒否する分岐があるが、追加の個別実行証拠は未取得。
- 報告（未検証）: 旧 digest テストはメンバー順を変えても一致、schemaVersion の変更で不一致、root の initialImpactProposal 除外を要求する。Rust の compute_initial_impact_supervisor_input_digest はキーを並べ替え、root の initialImpact と initialImpactProposal を除外する実装。指定セレクターは root initialImpact の除外と nested initialImpact の保持を実行確認したが、旧テストの残る digest assertion は今回個別実行していない。
- 報告（未検証）: 旧 TypeScript 固有の assertion は proposal.nodes の freeze、accessor を呼ばず拒否、Proxy の length 例外伝播と配列検証順、疎配列の digest 拒否。これらは JSON の serde_json::Value では表現できず、TypeScript 側の coverage として保持する必要がある。
- 報告（未検証）: 実行証拠が不足しているため、error string 以外の差分が存在しないとは結論できない。JSON の孤立サロゲートについては、旧 TypeScript digest が文字列として扱う一方、Rust の serde_json::Value 境界での受理可能性に差がある疑いがあり、実行確認が必要。固定コミットのテスト assertion とソースは読んだが、履歴版 TypeScript の実行可能なツリーは確認できていない。
- 報告（未検証）: グローバル G2 件数は変更していない。

## Follow-up

- オフライン合成プローブのコンパイルを完了し、旧テストの未実行ケースと孤立サロゲートを含む JSON 入力について、現行 Rust の出力を確定する。
- 履歴版 TypeScript の実行可能なツリーが用意できる場合は同じ合成入力で比較する。用意できない場合は固定コミットの assertion とソースを履歴側の証拠として明記する。

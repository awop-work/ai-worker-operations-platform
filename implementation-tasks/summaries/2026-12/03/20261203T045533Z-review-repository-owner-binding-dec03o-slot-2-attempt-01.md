# review-repository-owner-binding-dec03o 実行Summary

- Task: review-repository-owner-binding-dec03o
- Worker: slot-2
- Attempt: 1b31664d-0cd2-4e75-8248-bf93ef3559db
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-03T04:55:33.007Z

## 実行結果

固定版 26d9455 と 81a55d6 の通常の登録・読取・解除を、既存の照合結果とソースで確認した。通常ケースには一致する観測がある一方、所有リポジトリ登録の入力と拒否監査に差がある。両対象の全公開関数と端末解除について、製品入口から永続結果までの網羅的な対応付けは完了していない。

## 変更Path

- なし

## 検証

- git show / git grep（固定版の対象ソース）および既存 parity 記録の閲覧: 読み取りのみ。テストの実行や外部サービスへの接続は行っていない。

## Findings

- 報告（未検証）: 所有リポジトリ — 永続書込み: 通常登録は旧 src/control-server/persistence/project-repository.ts:849 から registerInTransaction に入り、旧 repository-ownership-repository.ts:963,993,1010 は所有権行と監査を同一取引で作成する。Rust crates/awop-control-plane/src/browser_repository_register.rs:134,149,165,180 も登録・監査を取引で処理する。既存 docs/migrations/rust/2026-11-30-parity/repository-registration.md と repository-registration-http.tsv は通常登録201、重複409、解除200、解除再送404、再登録201、監査失敗時のロールバックを両版で観測している。ただし連続する2個のピリオドを含むリポジトリ名は旧201・保存後の設定GET 503に対しRustは登録400で保存しない。また保存段階で権限または復元世代が失効した場合、旧 repository-ownership-repository.ts:1128,1140,1155,1168 は別取引で拒否監査を試みるが、Rustは監査前に拒否する経路がある。後者は既存記録でもソース上の差であり、競合の実測ではない。旧 unit/control-server/repository-ownership/repository-ownership.test.ts:412,498,570 は解除・履歴、stale時の拒否監査、監査失敗時のロールバックを扱う。未確認: register、move、reassign、isSameProjectRepositoryScope の全製品呼出しと、失効競合時のRustの実DB監査結果。
- 報告（未検証）: Runner紐付け — 読取: 旧 repository-runner-binding.ts:608 はスナップショットを読み、owner不一致をnullにする。Rust browser_runner_bindings.rs:164,235 は関連行を読み、紐付けなしまたはowner不一致を404にする。既存 repository-runner-binding-states.tsv は定義済み状態の投影13項目を比較して一致と記録し、旧 tests/unit/repository-runner-binding.test.ts:552,700 は読取とowner不一致を扱う。永続書込み: 旧同ファイル:626,857 と旧 runner-transport/runner-repository-setup.ts:119 は通常のauthorize/revokeおよび端末所有者の設定を処理し、Rust browser_runner_bindings.rs:280,354,373 と runner_repository_setup.rs:126,150,165,196 は対応する取引を実装する。既存 lifecycle-comparisons.tsv:39-40 は解除後REVOKED/v1、再許可後ALLOWED/v2が両版一致と記録する。旧 tests/unit/repository-runner-binding.test.ts:579,757,774 は版付き遷移、失敗時ロールバック、利用不能な端末設定対象を扱う。端末解除ではRust runner_revocation.rs:40,70,79 がRunner割当とリポジトリ割当を失効させる。未確認: 旧 revokeProject と revokeProjectRunnerBindingsInTransaction の全呼出し・結果、端末解除試験の旧側の具体的DB結果とRust側の同一入力での比較、並行更新や異常な保存行の観測。

## Follow-up

- 残る公開関数と端末解除について、固定版の製品呼出元、旧入力、Rustの戻り値とDB・監査状態を、既存登録・解除試験の該当ケースに対応付ける。特に権限・復元世代失効の競合、revokeProject、端末解除の複数紐付けを確認する。

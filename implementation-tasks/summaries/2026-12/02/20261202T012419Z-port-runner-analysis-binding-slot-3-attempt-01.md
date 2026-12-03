# port-runner-analysis-binding 実行Summary

- Task: port-runner-analysis-binding
- Worker: slot-3
- Attempt: 2e0aa47e-a53f-49e0-b4d5-25680c6bf329
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-02T01:24:19.647Z

## 実行結果

84ab9b8 と f25d5bc の指定 TypeScript ファイルに差分はない。f25d5bc の Rust 実装と登録・解決・解除をソースで照合した。保存値、再登録時の扱い、選択キー、baseCommitSha の利用は確認した範囲で対応している。実行時の同等性は未検証。

## 変更Path

- なし

## 検証

- git diff 84ab9b8 f25d5bc -- src/initial-analysis/repository-binding.ts: 差分なし。読み取り時に Git の一時キャッシュ作成警告が出たが、コマンドは成功した。
- git show / git grep による指定版のソース照合: 登録、解決、解除と通常の利用経路を確認。テストや実行プロセスは起動していない。

## Findings

- 報告（未検証）: 登録の観察: TypeScript は src/runtime/runner-repository-setup.ts:260 から src/initial-analysis/repository-binding.ts:86 を呼び、承認情報とローカル Git の一致確認後に保存する。Rust は crates/awop-runner/src/main.rs:180,213 と runtime/app.rs:228 のセットアップ経路から identity/repository_setup.rs:319,360,372,382 を通る。両方とも binding ID、project、repository、runner、owner、localRoot、normalizedRemote、baseBranch と version を保存する。TS の公開結果は localRoot を含まない。Rust のセットアップ結果は同じ登録オブジェクトを返す API ではない。
- 報告（未検証）: 再登録の観察: src/cancel/remote-cancel-repository-binding-state.ts:307 と crates/awop-runner/src/identity/repository_binding.rs:262 は、同一 binding ID で全保存値が一致すれば成功し、異なる場合は既存値を上書きせず失敗する。競合した同時作成も既存値を読み直して比較する。
- 報告（未検証）: 解決の観察: TypeScript の通常経路は src/runtime/remote-cancel-production-host.ts:1228,1239 と :1405 を経て repository-binding.ts:140、store の remote-cancel-repository-binding-state.ts:329 に至る。Rust は runtime/initial_analysis.rs:92,220 の所有者確認と analysis/binding.rs:45,62 の認可から identity/repository_binding.rs:293 を使う。両 store は analysisBindingId を検証するが選択キーとして保存・照合せず、repositoryRunnerBindingId、projectId、repositoryId、runnerId の完全一致を一件要求する。旧 ID が見つからない場合に同じスコープの別登録へフォールバックしない。
- 報告（未検証）: baseCommitSha の観察: TypeScript は src/initial-analysis/runner.ts:340 と repository-binding.ts:172,183 でコマンド値を解決結果へ渡し、runner.ts:483 で比較する。Rust は保存 binding へ追加せず、認可済みコマンドから analysis/supervisor.rs:48 で取り出して同 :53 の Git snapshot に渡す。analysis/draft.rs:38 でも snapshot とコマンドを比較する。両者とも登録時の永続値ではない。
- 報告（未検証）: 解除の観察: TypeScript の repository-binding.ts:189 と store の remote-cancel-repository-binding-state.ts:367、Rust の identity/repository_binding.rs:403 は、4 項目の identity が一致する場合に consent を先、binding を後に削除し、対象がなければ成功する。指定版の通常本体内では TS の解除 wrapper に直接呼出を確認できず、Rust の unregister 呼出は availability/installed.rs:359 などのテストで確認した。通常起動からの解除経路が存在するとまでは確認できない。
- 報告（未検証）: 既存検証の参照: tests/unit/initial-analysis/repository-binding.test.ts:70,170,244,295,322 は登録・解決・解除、厳密な binding ID 選択、変更登録の拒否、登録拒否を扱う。Rust の analysis/binding.rs:118 は session、期限、scope、remote の認可条件を扱う。これらはテスト内容の確認であり、今回の実行結果ではない。source-behavior-index.tsv:713 も対象を部分照合と記録している。

## Follow-up

- なし

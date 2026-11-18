# current-error-runner-fixtures-review-20261109 実行Summary

- Task: current-error-runner-fixtures-review-20261109
- Worker: slot-2
- Attempt: 301f15ee-abef-45ba-b52b-f7de654c6c13
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-09T01:41:39.742Z

## 実行結果

共通の tagged Error ヘルパーは削除可能ですが、各 catch で信頼する失敗と未知の例外を区別する制御フローの変更が必要です。name や code だけによる判定へ置き換えると、安全な診断や既存のエラー識別を弱めます。調査は読み取りのみで行い、検証コマンドは実行していません。

## 変更Path

- なし

## 検証

- rg による指定された各リポジトリの読み取り範囲内の参照検索、および対象コード・要件・テストの確認: 実施。Runner では3つの fixture と functional-boundary-identity test が共通ヘルパーを import。指定された control-plane、web、protocol の各ソース範囲には同名参照なし。
- テスト、Git・native・browser の実行: タスク契約に従い未実行。成功は確認していない。

## Findings

- 報告（未検証）: 観察: src/tagged-error.ts:2 は WeakMap に発行済み Error と種類を記録し、15行の判定は書き換え可能な name ではなくオブジェクト同一性を使う。tests/unit/functional-boundary-identity.test.ts:7 は偽の name を拒否する契約を検証する。指定された登録リポジトリの読み取り範囲では、他の import は tests/fixtures/awop-12-02-runner/index.ts:1、tests/fixtures/awop-05-11-c6-macos-task-boundary/index.ts:1、同 synthetic-worktree-driver.ts:1 の3件。
- 報告（未検証）: 観察: tests/fixtures/awop-12-02-runner/index.ts:907、973、1001、1040 の catch は発行済みエラーを再送し、未知の例外を固定メッセージとコードに置換する。cleanup は FIXTURE_CLEANUP_FAILED の同一エラーを維持する。tests/integration/awop-12-02-runner-fixture.test.ts:22 はその同一性と、cleanup 失敗時にハンドルを保持し確認後に消す挙動を明示的に検証する。
- 報告（未検証）: 観察: tests/fixtures/awop-05-11-c6-macos-task-boundary/synthetic-worktree-driver.ts:307 は発行済み driver エラーの詳細コードを維持し、未知の例外を DRIVER_REPOSITORY_PREPARATION_FAILED に置換する。同 fixture の index.ts:623 は発行済み probe または driver エラーの code を結果の reasonCode に投影し、未知の例外を FIXTURE_PROBE_FAILED にする。index.ts:999 にも identity に依存する分岐がある。エラー family と偽装拒否は tests/integration/awop-05-11-c6-macos-task-boundary.test.ts:97 で検証される。
- 報告（未検証）: 提案: 未知の例外を受ける境界では固定値の失敗結果に変換し、fixture 自身が検出した失敗は catch の外で直接 built-in Error にするか、内部の明示的な結果値として伝える。C6 の reasonCode は固定候補から生成し、外部例外の message、code、path、raw log をそのまま出力しない。共通ヘルパーと3つの factory／guard の削除は、これらの呼び出し元およびテストを同時に更新した後に行う。
- 報告（未検証）: リスク: instanceof Error と name／code の一致だけで未知の例外を再送すると、偽装された例外のメッセージやパスを外へ出し得る。C6 の factory は現在 string 型の任意 code を受け付けるため、発行済み判定だけでも code の内容自体は固定候補に制限されていない。単純な name 判定に置き換える案ではこの境界を維持できない。
- 報告（未検証）: 提案: 12-02 の cleanup では失敗を固定の安全な Error に正規化しつつ、失敗時のハンドル保持と後続 cleanup を維持する。既存テストの「同一 Error を返す」という期待を変える場合は、コード・安全なメッセージ・保持状態を確認するテストへ意図的に更新する。安全な Error の同一性維持も必要なら、その識別手段を残す必要がある。
- 報告（未検証）: 提案: tests/integration/awop-12-02-runner-fixture.test.ts:22、79、115 と tests/integration/awop-05-11-c6-macos-task-boundary.test.ts:97、118、183、514、583 を変更後に確認する。追加ケースとして、偽装された name／code と秘密値を含む未知の Error が固定診断へ変換されること、C6 の既知の失敗コードが維持されること、cleanup 失敗後に状態を保持することを検証する。12-02 の testOnly 必須、余分な入力の拒否、FAKE 既定、明示 MACOS 選択も直接確認する。参照された旧 tests/unit/awop-12-02-runner-fixture.test.ts は現在の読み取り範囲に存在しない。
- 報告（未検証）: 観察: tests/unit/functional-boundary-identity.test.ts:17 の lifecycle 検査はエラーヘルパーとは別の能力検証。src/repository/task-worktree-lifecycle.ts:159、618、635 は発行済み lifecycle だけを repository binding に受け付けるため、この WeakSet と偽装拒否テストは残す。C6 の process 停止確認後のみ cleanup する制御、test-only activation、実行 gate も変更対象に含めない。
- 報告（未検証）: 未確認: 提案した結果値への変更が既存のすべての詳細コードと呼び出し側の期待を維持するかは、実装差分と対象テストの実行後に確認が必要。package.json は unit と integration を別コマンドに分けており、.github/workflows/ci.yml:111 には integration 実行があるが、本レビューでは CI を実行していない。

## Follow-up

- なし

# runner-fixture-errors-final-review-corrected-20261109 実行Summary

- Task: runner-fixture-errors-final-review-corrected-20261109
- Worker: slot-1
- Attempt: cf803219-48bb-4a0d-a763-51212efd31d6
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-09T03:11:30.996Z

## 実行結果

静的レビューで2件の回帰を確認した。前回の再入時の分類漏れと、observe の実行中の置換・復元による分類漏れは、通常のメソッド呼び出しでは修正されている。

## 変更Path

- なし

## 検証

- candidate.patch、前回 report.json、before/after の6ファイルの SHA-256 確認: 指定値および manifest と一致。
- 候補差分、スナップショット、前回報告、指定 Ticket・要件、関連参照の静的確認: 実施。指示に従いテスト、実 Git 操作、native build、ネットワーク、DB は実行していない。

## Findings

- 報告（未検証）: [P2] after/tests/fixtures/awop-12-02-runner/index.ts:792、989 — 取得したメソッドを method.call(...) で実行するため、関数自身に設定された call プロパティが実際に呼ばれる。例えば fixture.cleanup.call を成功値を返す関数に置き換えると、run は originalCleanup と同一と判断した後、本来の cleanup を実行せず CLEANED の成功結果を返し、Repository と Worktree を残せる。before の this.cleanup() はその call プロパティを参照しない。同様に disposed 済みの元 observe の call を例外を投げる関数に置き換えると、実際の失敗元は置換関数なのに CLEANED と分類される。取得した関数自体を確実に呼び出す方法を使い、cleanup の実行と失敗分類を検証する必要がある。
- 報告（未検証）: [P2] after/tests/fixtures/awop-12-02-runner/index.ts:94、919 — 固定メッセージへの置換により、従来の例外の name と code が失われる。例えば初期化前の probe は before では code が FIXTURE_ATTEMPT_NOT_INITIALIZED の RunnerFixtureError だが、after は code のない通常の Error を返す。公開されていた判定関数も削除され、呼び出し元の分類動作が変わる。カスタム Error factory の削除とは別に、動作を変えないという条件との整合が必要。
- 報告（未検証）: 観測事項: probeResult は呼び出しごとに結果を返すため、入れ子の probe の失敗を observe 側が捕捉しても外側の失敗分類に共有状態が残らない。observe の getter が元関数を返す前に dispose した場合は CLEANED、置換関数が dispose と復元の後に失敗した場合は Git failure となる。
- 報告（未検証）: 観測事項: 通常の cleanup 失敗は固定メッセージに正規化され、参照は保持される。run は失敗後に cleanup を再試行し、再試行の失敗は元の安全な分類を維持する。初期化が run の try の外にある点は before と共通。
- 報告（未検証）: テスト範囲: 新規テストは再入失敗、observe の復元と getter、dispose 後の分類、秘密を含む例外の正規化を扱う。関数の call プロパティの変更、run 中の cleanup 失敗と再試行、旧例外の name・code の互換性は検査していない。テスト自体は実行していない。

## Follow-up

- メソッド呼び出しと cleanup の完了確認を修正し、call プロパティ変更を含む回帰テストを追加する。
- 例外の name・code を含む既存の分類契約を維持するか、動作変更として明示的に判断する。
- 実 Git と macOS native の検証は指定どおり最終 combined pass で実施する。

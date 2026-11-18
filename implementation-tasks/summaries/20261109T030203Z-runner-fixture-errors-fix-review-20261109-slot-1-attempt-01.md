# runner-fixture-errors-fix-review-20261109 実行Summary

- Task: runner-fixture-errors-fix-review-20261109
- Worker: slot-1
- Attempt: 65bacb98-6f10-4fca-a751-749401d3d47f
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-09T03:02:03.293Z

## 実行結果

v2 は前回指摘された、dispose 済み adapter による通常の run() の CLEANED 分類を修正している。ただし、再入と実行中のメソッド変更によって、別の失敗を CLEANED または ALREADY_PROBED と誤分類できる。静的レビューのみを行った。

## 変更Path

- なし

## 検証

- shasum -a 256 candidate.patch と v1 report.json: 両方とも指定された SHA-256 と一致した。before/after の6ファイルも manifest のハッシュと一致した。
- 候補差分、before/after、前回報告、指定された Ticket・要件の静的確認: 実施。テスト、実 Git、macOS native、ネットワーク、ブラウザー、DB は実行していない。

## Findings

- 報告（未検証）: [P2] after/tests/fixtures/awop-12-02-runner/index.ts:848、991 — probeFailureMessage は呼び出しごとではなく fixture 全体で共有されるため、再入した probe() の分類が外側の別の失敗に流用される。例えば変更可能な adapter.observe が、内側の probe を一度成功させて state を PROBED にし、次の probe の ALREADY_PROBED 例外を捕捉した後、通常の例外を投げると、外側の probe は Git failure に正規化するが、run は残った probeFailureMessage を採用して ALREADY_PROBED を返す。before は外側の通常例外を Git failure にしていた。秘密を含む例外自体は転送されないが、その失敗を別の分類に偽装できる。分類を各 probe 呼び出しに結び付け、再入時の値を外側へ持ち越さない必要がある。
- 報告（未検証）: [P2] after/tests/fixtures/awop-12-02-runner/index.ts:873、877 — observe の信頼性を例外発生後の descriptor だけで判定している。変更された observe の getter または関数が adapter を dispose し、observe を元の関数に戻してから通常の例外を投げると、実際には変更された処理が失敗したにもかかわらず CLEANED と分類され、run もその分類を返す。before は通常例外を Git failure としていた。呼び出した処理の信頼性と実際の失敗を結び付ける必要がある。
- 報告（未検証）: 観測事項: 前回 finding 1 の例では、元の initialize 後に adapter を dispose すると、元の observe と disposed 状態を確認して CLEANED を返し、run の失敗後 cleanup で状態を消去する。NEW、CLEANED、PROBED の直接の状態判定も固定メッセージで表す。上記の再入・変更がない経路では前回の回帰は解消されている。
- 報告（未検証）: 観測事項: run は元の probe と cleanup の関数同一性を確認し、捕捉した例外そのものを再送しない。cleanup の通常の失敗では固定メッセージへ正規化し、参照を保持する。run の失敗後は this.cleanup() を再度呼び、二度目の失敗は抑止する。initialize は run の try の外で呼ばれる点、および initialize 中の root 削除失敗を抑止する点は before にも存在する。
- 報告（未検証）: テスト範囲: after/tests/integration/awop-12-02-runner-fixture.test.ts:20 は activation の例外と状態、43 は run の NOT_INITIALIZED・CLEANED と置換 probe の秘密を含む例外、64 は前回指摘の dispose 後 run と cleanup、82 は cleanup 失敗後の handle 保持、置換 observe の例外、直接 probe の CLEANED を検査する。run の ALREADY_PROBED、probe の再入、observe の実行中の復元、run 中の cleanup 失敗・再試行、偽装された旧 tagged error は検査していない。テストは実行していない。

## Follow-up

- probe ごとの分類と実際に呼び出した observe の信頼性を結び付け、再入と実行中のメソッド変更を含む回帰テストで確認する。
- 実 Git と macOS native の確認は指定どおり最終 combined pass で行う。

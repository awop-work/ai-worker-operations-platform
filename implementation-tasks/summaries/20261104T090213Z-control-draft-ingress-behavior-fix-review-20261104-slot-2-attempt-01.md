# control-draft-ingress-behavior-fix-review-20261104 実行Summary

- Task: control-draft-ingress-behavior-fix-review-20261104
- Worker: slot-2
- Attempt: aa751e40-6cf7-487b-a88a-602252d0e022
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-04T09:02:13.999Z

## 実行結果

読み取り専用で現行差分、HEAD、要件、過去の指摘とテストのアサーションを照合した。以前の生成時失敗と malformed ingress の transport 分類は復元され、scope・binding・重複・競合後の分類も確認した。nullable 入力の冗長な条件が残っている。

## 変更Path

- なし

## 検証

- git diff / git show HEAD（指定された Draft ingress、transport、および関連範囲）: 静的に照合。契約に従いテスト、実 DB、socket、ネットワークは実行していない。

## Findings

- 報告（未検証）: [P3] src/control-server/runner/initial-analysis-runner-draft-ingress.ts:220 と :228 の nullable 値の一致判定は、それぞれ null と非 null の分岐を OR で並べているが、厳密不等価の単一比較と同じ判定になる。単一比較でも入力プロパティは各判定で一度だけ読み取られるため、現在の評価順と失敗順を維持できる。これは今回の条件整理の受け入れ条件に残る項目であり、HEAD からの新たな動作不具合ではない。
- 報告（未検証）: 観測: 同ファイル:161-168 は不正な repository または now を生成時に安全な Error で拒否する。tests/baseline-analysis-api/initial-analysis-runner-transport.test.ts:465-475 は各設定不備の生成時例外とメッセージを検証する。
- 報告（未検証）: 観測: ingress の INPUT_INVALID と UNAVAILABLE は src/control-server/runner/initial-analysis-runner-transport.ts:812-842 で UNKNOWN に変換され、SCOPE_DENIED と CONFLICT はそれぞれ scope denied と result mismatch に変換される。例外の任意の code は参照しない。テスト:295-308 は偽装 code、予期しない例外、malformed payload を検証する。
- 報告（未検証）: 観測: ingress:89-123、:232-252、:282-327 の識別子、scope、binding、および通常時・create 失敗後の分類は HEAD と同じ順序を保つ。通常の既存 Draft は内容不一致で CONFLICT、create 失敗後は同一識別子で内容不一致または再読込で見つからなければ UNAVAILABLE となる。この違いは既存挙動である。
- 報告（未検証）: 観測: テスト:273-285、:310-315、:477-530 は identity・scope 拒否、保存と重複成功、各既存 Draft 識別子の不一致、同一内容の競合、異なる内容の競合、競合後の識別子不一致、再読込失敗、再読込で未検出を fake で確認する。異なる内容の既存 Draft を最初の読込で取得するケースや、binding の status・commit・nullable base 値の各不一致は、この対象テストでは直接確認していない。
- 報告（未検証）: 未検証: fake による競合は実 DB transaction の競合を証明しない。実 DB、socket、および実行対象外の tests/unit/runner-availability-module-boundary.test.ts は確認していない。過去の Worker 報告の成功結果も再実行していない。

## Follow-up

- nullable 入力の冗長な比較を、プロパティの読取回数と判定順を変えずに整理する。
- 必要な最終検証で専用テスト DB と socket を用いた対象 Gate、および実行対象外だったテストを確認する。

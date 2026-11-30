# transport-bounded-whole-file-review-20261101 実行Summary

- Task: transport-bounded-whole-file-review-20261101
- Worker: slot-1
- Attempt: 297ffd06-ca16-496e-a5d7-05c40f2e7d91
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-10-31T22:06:48.994Z

## 実行結果

指定された SHA-256 と全 3,481 行を確認した。認可の再確認と永続化の間に競合がある箇所、結果の副作用が再認可より先に実行される箇所、独立した判断軸をまとめた条件を報告する。正式要件と以前のレビュー結果は指定された読取範囲に含まれず、照合できなかった。

## 変更Path

- なし

## 検証

- shasum -a 256 src/control-server/runner-transport/task-transport.ts; wc -l src/control-server/runner-transport/task-transport.ts: SHA-256 は d7c046ed70ea977325df0e82c62d50098640b374169575dd2055da0ff4f606b8 に一致。3,481 行。
- 各 250 行以下の sed による分割読取: 確認範囲: 1–250、251–500、501–750、751–1000、1001–1250、1251–1500、1501–1750、1751–2000、2001–2250、2251–2500、2501–2750、2751–3000、3001–3250、3251–3481。未確認行なし。

## Findings

- 報告（未検証）: 【認可競合】src/control-server/runner-transport/task-transport.ts:3350–3370 では event、artifact、Git report の認可を別トランザクションで終えてから、それぞれの永続化処理を呼ぶ。たとえば認可後、event の書込み前に membership や Runner binding が失効しても、書込み側のトランザクションはそれらを再確認しない（同ファイル:2916、:1607、:3102）。そのため失効後の状態遷移や記録が成立し得る。提案: 各 mutation のトランザクション内で現在のスコープを再認可し、外部 Artifact storage の補償との境界も維持する。
- 報告（未検証）: 【結果の副作用】同ファイル:2712 および :2754–2780 では Provider audit、通常結果では integration confirmation evidence も、:2719 または :2784 の mutation 内再認可より先に記録する。認可後に権限が失効した場合や、後続の結果処理が失敗した場合でも先行する記録が残り得る。提案: これらの記録が結果受理と不可分であるべきか正式要件と保存先を照合し、必要なら再認可と結果確定に結び付ける。
- 報告（未検証）: 【独立した判断軸】同ファイル:2709–2710 は、safe-stop の例外判定と、発行済み Workflow Command または入力に Workflow があるかというルーティング判定を一つの条件にまとめている。両者は変更理由が異なり、例外の拡張時に通常結果の検証経路を見落としやすい。提案: safe-stop の経路選択と Workflow の検証要否を別の名前付き判断として表す。挙動変更を伴う必要はない。
- 報告（未検証）: 【一体として判断できる条件】同ファイル:2077–2113 の各条件は、特定の状態におけるリプレイや遷移例外をそれぞれ定義している。:2820–2821 は Queue を使わない場合の待機 Lease 解放という一つの分岐である。これらや同じ結果に対する短い代替条件を、機械的な分割対象とは判断しなかった。上記以外に、読取範囲内で報告すべき未整理の独立判断は確認できなかった。

## Follow-up

- 正式要件・ADR・対象 Ticket と以前のレビュー 9d26603f を提示するか、対象箇所の読取を許可してほしい。現在の指摘との重複および受入条件への適合は未確認。

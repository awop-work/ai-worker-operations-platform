# transport-full-decision-completeness-review-20261101 実行Summary

- Task: transport-full-decision-completeness-review-20261101
- Worker: slot-1
- Attempt: 8b7deac4-5a12-4834-b106-0cfc95a09f72
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-10-31T18:36:33.561Z

## 実行結果

現行ファイルの SHA-256 は指定値と一致した。条件式の掃引では、少なくとも cancellation shape と状態許可条件に整理対象が残る。nested ternary にも判断を明示するとよい箇所があるが、いずれも確認した範囲では実行時不具合と断定する根拠はない。先行レビューの結論は直接検証できないため、現行ソースに基づいて評価した。

## 変更Path

- なし

## 検証

- shasum -a 256 src/control-server/runner-transport/task-transport.ts: d224d8cec338922a47775f871c8d57cc61344e228ff7f1e374dfdcdc8dc570b1。指定されたレビュー対象と一致。テスト、DB、ネットワークは使用していない。
- 読み取りによる条件式、decision-state-maintainability の規則、関連 requirements の照合: 実施。テストや呼出先の実装は指定 read scope 外のため確認していない。

## Findings

- 報告（未検証）: 整理対象 — src/control-server/runner-transport/task-transport.ts:819–831: cancellation 候補の判定と、action／operation の排他・キー数・値の検証が重複した OR 式に混在する。各フィールドに別の値や明示的 undefined がある場合の扱いを追いにくい。最小の改善は、候補判定を維持したうえで action 形と operation 形を順に検証し、それぞれの値と排他条件を明示すること。既存の keys.length、許可キー、repositoryId の読み取り、プロパティ評価順を保ち、hasExactStringKeys への単純な置換で own property の扱いを変えない。canonicalCommandPayload の大文字・小文字と形状の扱いも維持する。
- 報告（未検証）: 整理対象 — src/control-server/runner-transport/task-transport.ts:2080–2116、2132–2141: WAITING、CANCELING、STARTING、workflow replay の判定自体は名前付きで、それぞれ message kind と状態に依存する一つの意味を持つ。一方、特に execution の許可条件は通常 RUNNING と複数の異なる例外を否定の連鎖でまとめ、新たな例外追加時に task 側の fence や lease 選択との対応を追う必要がある。局所的な状態許可判断として、現在の task fence、execution fence、例外の対応を明示するのが最小の改善。replay の DB 照会と expiredWaitingStopCandidate の短絡・実行順、WAITING event の parse と catch、terminal／assignee／session／generation の検証、lease 検索条件と released lease の exact replay 制約を移動・緩和しない。WAITING と CANCELING の単独 guard は既に意味が明確で、機械的な分割は不要。
- 報告（未検証）: 整理対象 — src/control-server/runner-transport/task-transport.ts:317–325: failureDiagnostic の code 選択は transport error の REJECTED と未知 object の code 取得を nested ternary に圧縮している。局所的な code 分類として優先順位を明示すれば、fallback と continuation cause の診断規則を確認しやすい。transport error を先に扱い、Reflect.get の呼出条件・回数、failureCode の allowlist と fallback、continuation の場合だけ causeCode を出す挙動を維持する。単なる nested if への書き換えだけでは改善は限定的。
- 報告（未検証）: 整理対象 — src/control-server/runner-transport/task-transport.ts:3071–3078: Git report の outcome は同一 status 軸の三分類なので、混在した独立条件ではない。ただし業務 outcome を nested ternary で決めており、status 追加時の分類が見落とされやすい。局所的な switch または明示的な分類関数で SUCCEEDED／COMPLETED→ACCEPTED、FAILED／TIMED_OUT→FAILED、それ以外→UNKNOWN を維持する。queue と直接 audit の両経路、および既存 audit の safeMetadata 比較に同じ outcome を渡す必要がある。
- 報告（未検証）: 同種の nested ternary — src/control-server/runner-transport/task-transport.ts:728–733: CLI receipt の client→command は同一フィールドの選択であり、複数の独立した条件を混ぜた guard ではない。未知値を undefined 経由で拒否する現在の分類は、局所的な switch で CODEX、CLAUDE_CODE、未知値を明示できる。:765 の Web receipt は別の検証済み provenance を使うため、同じ規則だと仮定して統合せず、未知値の現在の扱いと検証境界を確認する。
- 報告（未検証）: その他 — src/control-server/runner-transport/task-transport.ts:2715–2719 の workflow failure は error と cause の transaction conflict／persistence error を同じ unavailable 判定にまとめている。原因ごとの独立判定を読む負担はあるが、同一の error mapping に属する局所的な代替であり、直ちに分割が必要とは判断しない。変更する場合は isTransactionConflict と型ガードの短絡順、continuation cause の取得条件、unavailable と ingress rejection の優先順位を維持する。
- 報告（未検証）: 不要な分割の例 — src/control-server/runner-transport/task-transport.ts:1259–1268 の metadata は field.type ごとに候補値を検証する依存した選択肢、:2002–2006 は version が存在し不一致の場合に例外を確認する一つの stale 判定、:2562–2565 は cancellation の排他的な二形状である。いずれも式の長さだけを根拠に分割する必要はない。
- 報告（未検証）: 検証上の制約 — requirements/06-task-assignment.md:82–100 は WAITING 中の停止、実行枠解放と明示的な再開を定める。上記は現行挙動を保つ構造改善の提案であり、仕様変更の提案ではない。実装修正時は既存テストを確認したうえで cancellation の両形状・不正な混在、STARTING／WAITING／CANCELING、exact replay と altered replay、期限切れ lease、Git outcome と診断 fallback の重要境界を必要最小限で検証する。

## Follow-up

- なし

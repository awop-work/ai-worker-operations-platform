# refactor-decision-workflow-review-20261116 実行Summary

- Task: refactor-decision-workflow-review-20261116
- Worker: slot-2
- Attempt: 8682a6c9-eb1b-409f-af77-1046d2cc8e3b
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-16T12:42:31.735Z

## 実行結果

読み取り専用で workflow、request、runner transport、API の候補を調査し、意味上の境界を明確にできる混在判定を5件確認した。いずれも現時点で動作不具合と断定するものではない。対象範囲が広く全ファイルを調査できていないため、網羅的な結果ではない。

## 変更Path

- なし

## 検証

- ソースと condition inventory の読み取り: 候補を現在のソースと照合した。テスト、DB、外部サービスは使用していない。

## Findings

- 報告（未検証）: 【Request／再承認】src/control-server/request/reapproval.ts:276 は既存 Contract の内容差分と project・request・requester・root の識別子不一致を同じ conflict 判定にまとめている。内容の同一性と所有関係は別の不変条件なので、既存 version が対象に属するか、内容が一致するかを順に表すと再利用条件を追いやすい。現状どちらも failStateConflict で、分類処理は先に例外を failInvariant に変換する。最小変更ではその評価順とエラーを維持し、各不一致と完全一致の再試行を検証する。
- 報告（未検証）: 【Request／再承認の遷移結果】src/control-server/request/reapproval.ts:319 は mutation の返却値について識別子、期待する状態、version 増分を一括検査する。対象の同一性と遷移後の状態・version を別の名前付き検査にすると、状態遷移の契約を識別子の契約から独立して確認できる。すべて failInvariant に集約し、後続の WAITING event 作成より前かつ同じ transaction 内で検査する順序を維持する。各軸を単独で不一致にした場合と正常遷移を検証する。
- 報告（未検証）: 【子 Task の再計画】src/control-server/request/supervisor/worker-task-proposal/child-task-replan-production-state.ts:903 は Task Plan の存在・識別子、SUPERSEDED 状態、Execution と承認済み Contract の version 一致を一つの stale 判定にまとめている。存在と対象の確認後に、plan の有効性と version fence を分けると、別々の失効条件を追いやすい。null を先に扱う短絡評価、同じ STATE_STALE エラー、scope の正規化より前の検査を維持する。欠落、識別子不一致、superseded、version 不一致、および正常例を検証する。
- 報告（未検証）: 【Supervisor Result】src/control-server/request/supervisor/requester-runner-supervisor-result-ingress.ts:247 は proposal の project・request の識別子と Request version、DRAFT に限る Contract version を一括比較する。対象の同一性と snapshot の鮮度を別の検査にすると、Result の出所と古さの両方が必須であることが明瞭になる。DRAFT のみ Contract version を評価する条件、同じ INVALID 応答、server snapshot の読み取り・検証より前という順序を維持する。CLARIFYING／DRAFT の各軸の不一致と一致例を検証する。
- 報告（未検証）: 【Workflow Result の再送】src/control-server/workflow/task-workflow-production.ts:280 は continuation Evidence の Result・Task・Execution の識別子、restore generation、Contract version を同じ再送判定で照合する。Evidence の対象同一性と世代・version fence を別の検査として表すと、再送の安全条件を確認しやすい。既存 Result の照合、Evidence 保存と読み取りの順序、同じ transaction 内での例外と rollback を維持し、各軸が異なる再送と完全一致の再送を検証する。
- 報告（未検証）: 除外例：src/app/api/projects/[projectId]/requests/[requestId]/plan/route-implementation.ts:85 の文字列の型・長さ・文字種の条件は、同じ入力の妥当性検証であり混在判定として扱わなかった。src/control-server/runner-transport/task-transport.ts:2297 以降の存在、binding、membership の個別 guard も、そのまま単純な安全 guard と扱った。

## Follow-up

- 未調査の src/control-server と src/app の残り、および該当する正式要件・Ticket を確認して、候補の網羅性と仕様上の制約を補完する。src/control-server/persistence は指定どおり対象外。

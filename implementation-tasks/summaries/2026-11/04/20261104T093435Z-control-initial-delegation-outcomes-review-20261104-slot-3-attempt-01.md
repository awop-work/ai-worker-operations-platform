# control-initial-delegation-outcomes-review-20261104 実行Summary

- Task: control-initial-delegation-outcomes-review-20261104
- Worker: slot-3
- Attempt: d175355a-0c72-42ae-9744-1379f6e00d00
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-04T09:34:35.775Z

## 実行結果

読み取り専用レビューの結果、重複する委譲処理が受付済みの本番 Binding を失効させる競合を確認した。また、永続 IN_FLIGHT を再送可能とする既存動作が残っており、重複送信の防止は確認できない。

## 変更Path

- なし

## 検証

- git diff および git show HEAD: 対象差分と変更前の実装を確認。テスト、実 DB、socket、実 Runner、外部接続は契約に従い実行していない。

## Findings

- 報告（未検証）: [P1・今回の変更] 重複委譲と完了記録が競合すると、受付済み Binding を安全停止として失効させる。src/control-server/analysis/initial-analysis.ts:843 は IN_FLIGHT を受けても delegate を呼ぶ。先行処理が completeDelegation で ACCEPTED にした後、後続の本番 delegate が src/control-server/runner/initial-analysis-production-transport.ts:121 で状態不一致を SAFE_STOP と返すと、後続処理は initial-analysis.ts:853 で invalidate を呼ぶ。src/control-server/persistence/analysis-binding-repository-store.ts:487 の更新条件には委譲状態の条件がなく、ACTIVE の受付済み行も REVOKED／FAILED にできる。先行処理が成功を返した後でも Runner の claim が対象を取得できなくなる。条件付き失効または claim の所有権を含めて競合を防ぎ、実 DB で再現を確認する必要がある。
- 報告（未検証）: [P1・既存動作が残存] src/control-server/persistence/analysis-binding-repository-snapshot.ts:241 は既存 claim を IN_FLIGHT と返し、src/control-server/analysis/initial-analysis.ts:845 は新規 CLAIMED と同様に delegate する。この分岐は HEAD にも存在した。UNKNOWN や完了記録失敗後の明示的な再呼び出し、別プロセスの競合では、送信型 adapter への再送を排除できない。src/control-server/runner/initial-analysis-runner-transport.ts:849 の共有は同一 adapter の処理中だけに限られる。自動処理の src/control-server/analysis/automatic-initial-analysis.ts:100 は既存 claim を検出して再試行を抑止するが、すべての呼び出しを保護する証拠ではない。Runner 側の重複排除は今回の範囲外であり、外部送信が重複しないとは結論できない。
- 報告（未検証）: [観察] 送信 adapter はメッセージ生成前の失敗を SAFE_STOP、send の例外や不正な応答を UNKNOWN、正常な void 応答または検証済み結果を ACCEPTED とする。検証済み SAFE_STOPPED は SAFE_STOP となる（src/control-server/runner/initial-analysis-runner-transport.ts:656）。claim 所有側は例外の任意 code を参照せず UNKNOWN として扱い、完了記録失敗時も失効せず unknown 記録を試みる（src/control-server/analysis/initial-analysis.ts:847）。
- 報告（未検証）: [観察] 本番 delegate は Project、Repository、Repository Runner Binding ID、Runner、Analyst、状態、期限、接続を順に確認する（src/control-server/runner/initial-analysis-production-transport.ts:102）。追加された Binding ID の比較は Ticket の認可済み ID の維持と一致する。Session と Generation は別の currentPrincipal で検証される（同:75）。ただし delegate の connected 判定は null の有無にとどまり、実接続や失効との競合は未検証。既存行の互換性は実 DB で確認していない。
- 報告（未検証）: [観察] tests/unit/automatic-initial-analysis.test.ts:104 は UNKNOWN 後の自動再実行抑止、同:128 は偽造例外と完了記録失敗での IN_FLIGHT 保持、同:140 は SAFE_STOP の失効を fake で確認する。tests/baseline-analysis-api/initial-analysis-runner-transport.test.ts:535 は送信結果の分類、同:552 は本番 delegate の Binding ID を含む不一致を確認する。これらは上記の複数所有者間の競合を検証していない。
- 報告（未検証）: [観察] Draft ingress の ACCEPTED／DUPLICATE、scope 拒否、競合、利用不能の対応は src/control-server/runner/initial-analysis-runner-transport.ts:826 にある。Project／Repository、envelope、operation／result ID の複合条件を分割した箇所は同じ拒否結果と評価順を維持している（同:776）。テストは個別の不一致と永続化結果を確認するが、複数条件が同時に不正な場合を網羅していない。

## Follow-up

- 重複 claim と ACCEPTED 更新／SAFE_STOP 失効の競合を修正し、専用テスト DB で並行実行を検証する。
- UNKNOWN および完了記録失敗後に同じ Binding を再呼び出しするケースを、複数 adapter またはプロセスを含めて検証する。
- 許可された後続検証で実 socket と実 Runner を用いた配送、再送、Session／Generation 失効を確認する。

# verify-runner-reported-resource-holds-dec03t 実行Summary

- Task: verify-runner-reported-resource-holds-dec03t
- Worker: slot-1
- Attempt: 4a36a3ae-a432-4a07-b1f9-20b7303e3957
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-03T07:03:22.621Z

## 実行結果

固定版の保存済み出力112組を検算した。内部の解放観測と保持一覧は両側で一致したが、保持対象がある106組のRust Runnerの外部返却はR10の保持対象返却条件に一致しない。

## 変更Path

- なし

## 検証

- python3 [local path omitted] 成功。112組の結果、3資源の解放観測、Host制御状態を突合し、保持あり106組、完全解放6組、完全解放時のSTART_REJECTEDのstarted差1組を確認。

## Findings

- 報告（未検証）: 112組で旧・Rustの内部completionとstop観測は一致し、内部保持一覧も同一だった。
- 報告（未検証）: 保持あり106組では、旧RunnerはRELEASE_BLOCKERと保持対象一覧を返す。Rust RunnerはFAILED、transport状態UNKNOWN、started=falseを返し、保持対象一覧を外部に返さない。R10の「Guest／Host helperの停止・共有解除が確認できない場合はRELEASE_BLOCKERと保持対象を返し、Task完了にしない」という受入条件のうち、状態と保持対象の返却が一致しない。
- 報告（未検証）: 完全解放の6組は両側の状態が一致する。そのうちSTART_REJECTEDの1組ではstartedが旧Runnerでtrue、Rust Runnerでfalseだった。これは保持対象返却の差とは別の差異である。
- 報告（未検証）: 検証は既存の合成出力に基づく。実VMや現在の実行環境における動作は検証していない。

## Follow-up

- なし

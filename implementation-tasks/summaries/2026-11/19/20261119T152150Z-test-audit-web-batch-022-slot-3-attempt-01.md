# test-audit-web-batch-022 実行Summary

- Task: test-audit-web-batch-022
- Worker: slot-3
- Attempt: 6ba91192-2389-4785-b80c-c38b46164e05
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-19T15:21:50.847Z

## 実行結果

静的調査による独立分類。対象は4宣言・実行時4ケース、動的登録なし。主分類はA=2、B=0、C=0、D=0、E=0、F=0、U=2。テスト実行やファイル変更はしていない。実行状況とテストの価値は別軸であり、実行されるテストにも価値上の問題や不確実性はあり得る。

## 変更Path

- なし

## 検証

- 静的確認: 対象テスト、実装、CI、tsconfig、関連テストおよびB-05要件: 完了。テスト実行は禁止されているため未実施。

## Findings

- 報告（未検証）: tests/project-settings/logic.test.ts:23 — A: 「B-05 keeps the three creation defaults independent」。標準・Demo用の値配列がそれぞれ全OFF・全ONで、設定キーがCommit／Push／Draft PRの3件であることを検査。requirements/13-decisions.md:102-110 の決定に対応する。ただしprojectKindと値の対応を直接検査せず、個別変更の独立性も実際には検査していない。独立性全体の保証とは扱わない。
- 報告（未検証）: tests/project-settings/logic.test.ts:37 — A: 「permission view fails closed for operations absent from the read model」。PROJECT_VIEWが有効、欠落したTASK_EXECUTEが無効、matrixが存在しない、automationの各現在値がnullであることを検査。欠落permissionによる誤った操作表示を防ぐ重要な安全側のUI判断。サーバー認可の検証ではない（src/app/project-settings/project-settings-logic.ts:333-350,398-406、AGENTS.md）。matrix不在は内部形状寄りであり、全assertionが同じ価値を持つわけではない。
- 報告（未検証）: tests/project-settings/logic.test.ts:52 — U: 「project settings hides disconnected repositories without mutating the read data」。ACTIVEとDISABLEDの混合入力からACTIVEだけを返し、入力配列の長さが変わらないことを検査。tests/project-settings/render.integration.test.ts:1720-1743も同じ混合入力をcreateProjectSettingsViewに渡して表示を確認するためフィルタ漏れの一部は重複するが、元配列長の変更は検査しておらず、入出力境界・観測結果が完全一致しない。配列長以外の入力内容の変更も検出できない。完全な代替や独自の重要性は断定できない。
- 報告（未検証）: tests/project-settings/logic.test.ts:68 — U: 「a disconnected-only repository list is empty and available」。DISABLEDのみを渡し、結果がavailableのまま空配列になることを検査（実装はsrc/app/project-settings/project-settings-logic.ts:380-385）。混合リストを扱うtests/project-settings/render.integration.test.ts:1720-1743は全件除外後の空状態・statusを検査しないためBとは断定できない。空状態の利用者向け影響と同一境界の代替について証拠不足。
- 報告（未検証）: 展開パラメータ: なし。4件ともトップレベルのtest呼び出しで、ループ・データ駆動登録はない。関数内のmap・filter・everyはケース生成ではない。
- 報告（未検証）: CI静的経路: package.json:16-17のnpm run testはTypeScriptでtests/**/*.tsをコンパイルするが、Nodeの直接指定はdist-test/tests/*.test.jsのみなので本ファイルを直接実行しない。続く.github/workflows/ci.yml:59-71は同じdist-testからmindepth 2の*.test.jsをfindしてNode test runnerに渡すため、先行コンパイルと各ステップの成功を前提に対象が含まれる。tsconfig.test-render.json:10の追加コンパイル対象はtsxのみだが、先行出力を消す設定は確認されない。CI発火はpull_requestとmainへのpush（同:3-8）。実際のCI成功や実行結果は未確認であり、Dを裏付ける不達条件は認めていない。
- 報告（未検証）: 指定baseline 5583733c9cd364f7ea29028c2b09e6de6e3f7992に対する差分は、この環境ではGitコマンドを利用できず検証していない。提示された開始時statusは先頭コミット5583733・cleanを示すが、現在のファイル内容と完全なcommit一致の証明ではない。

## Follow-up

- なし

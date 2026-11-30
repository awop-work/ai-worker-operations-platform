# runner-core-leftover-decision-review-20261116 実行Summary

- Task: runner-core-leftover-decision-review-20261116
- Worker: slot-2
- Attempt: f717c815-f775-4b40-a7f8-02c442042fba
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-16T14:15:21.654Z

## 実行結果

4ファイルの複合条件を検索し、主要な候補を限定範囲で確認した。候補は可読性の改善提案であり、条件の長さだけを根拠に不具合とは判定していない。全行の精読は完了していない。

## 変更Path

- なし

## 検証

- 指定4ファイルの複合条件検索と該当箇所の範囲指定読み取り: 読み取り専用で実施。テストは実行していない。

## Findings

- 報告（未検証）: 確認済み候補: src/runtime/remote-cancel-production-host.ts:1520 — initialAnalysisConfigured は transport の送信能力と、repository binding・resolver・analyzer・clock の明示設定を左から OR で評価し、最初の真値で以降を省略する。いずれかが真なら initial analysis の構成を作る。能力の検出と明示的な構成の有無を別々の名前付き判定にすると判断根拠を追いやすい。
- 報告（未検証）: 確認済み候補: src/runtime/main.ts:1093 — coordinator 未設定、session 存在の順に確認した後、CLI の種類、answer/finalizer port、明示 options、復元 state のいずれかがある場合に構成を選ぶ。前段が偽なら後段は評価されない。構成可能性と構成が必要な理由を分ける際は、この評価順と既存の OR 条件を維持する必要がある。
- 報告（未検証）: 確認済み候補: src/runtime/main.ts:1216 — host 不在、conversation 開始でない、shared host の順に OR 評価し、いずれかなら通知購読後に CLI を実行し finally で購読解除する。それ以外は専用 conversation host の経路に進む。host の所有形態とコマンド種別による分岐を明示すると、cleanup 経路を把握しやすい。
- 報告（未検証）: 確認済み候補: src/finalizer/git-finalizer.ts:1059 および :1077 — PR 作成失敗後と成功後の照合で、それぞれ一致件数が1件かを先に確認し、その場合だけ PR の受入可否を確認して成功とする。前者の不一致時は creation.reason、後者は複数件なら REMOTE_STATE_UNKNOWN、それ以外は REPOSITORY_STATE_CHANGED を使う。件数と状態の判断を分ける場合も、この失敗分類の違いを維持する必要がある。
- 報告（未検証）: 確認済み候補: src/transport/task-transport-http.ts:545 — cancel の action 形式の許可キー、operation 形式の許可キー、両形式の同時指定を左から順に確認し、最初の不一致で同じ invalid response を返す。形式ごとのキー検証と排他性を分離する余地があるが、hasOnlyRecordKeys の呼び出し順と短絡を保持する必要がある。
- 報告（未検証）: 確認済み候補: src/transport/task-transport-http.ts:929 — claim 失敗時、abort を先に処理した後、session failure code か現在 session の不正を左から評価し、いずれかなら RECOVER、そうでなければ POLL を選ぶ。前者が真なら現在 session は確認しない。失敗コードと現在状態を別の判断として示す際も、この短絡と後続の recovery・sleep 順序を維持する必要がある。

## Follow-up

- 未確認: 4ファイル全体を連続した bounded sections で精読していない。複合演算子検索と選択箇所の確認に依存しており、検索結果の対象外となる条件、周辺の全実行経路、仕様・受入条件との照合は未検証。全候補の網羅を主張できない。

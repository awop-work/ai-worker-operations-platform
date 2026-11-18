# request-plan-replay-applied-review-20261101 実行Summary

- Task: request-plan-replay-applied-review-20261101
- Worker: slot-1
- Attempt: f7007048-a144-4045-88e0-ff10b8f4e155
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-10-31T16:17:37.820Z

## 実行結果

指定された修正前スナップショットと現行コードを比較した。永続化済みグラフの照合とRunner結果のトランザクション経路は追加されているが、ローカルfallbackに同一グラフを拒否する経路がある。保守性にも修正対象がある。

## 変更Path

- なし

## 検証

- 指定4ファイルのSHA-256照合と修正前スナップショットとの差分確認: 提示されたSHAと一致。テストは依頼どおり実行していない。

## Findings

- 報告（未検証）: [P2] src/control-server/request/request-plan-control.ts:1864 と :1872 — matchesDependencyGraphを持たないrepositoryでは、ローカルfallbackが入力Task IDのdigestを比較する。明示ID付きの依存なしTaskを作成後、同じTaskのIDを省略して再送すると、属性とグラフが同じでも導出IDが異なるためCONFLICTになる。永続repository側は一意に対応付けられる旧IDを許容しており、同じサービスの経路間で結果が異なる。ローカルでも永続Taskへの一意な対応付けを使ってグラフを比較し、この再送をunit testで確認する必要がある。
- 報告（未検証）: [P2] src/control-server/request/request-plan-control.ts:854 と src/control-server/persistence/task-plan-repository-storage.ts:851 — Taskの同一性をtitle、kind、goal、scope、IDの連続したguardで二重に判定している。これは複雑なguard chainを避ける指定に反し、同一性条件の変更時にサービスと永続化側の更新漏れを生む。classを導入せず、同一性の判断とID対応付けの責務を整理し、既存のreplay・競合テストで振る舞いを維持することを提案する。

## Follow-up

- 実Runner結果の追加テストは既存Planへの逐次再送、依存変更拒否、件数不変、APPLIED有無を確認しているが、並行Runner結果は対象に含まれない。並行テストは非workflow経路であり、実トランザクション経路の競合とrollbackは実行結果として未確認。
- 追加のclassは確認範囲にない。不要になった旧経路の削除を断定できる証拠はなく、ファイル分割だけを理由とする変更は推奨しない。

# request-plan-impact-candidate-v3-independent-review-20261101 実行Summary

- Task: request-plan-impact-candidate-v3-independent-review-20261101
- Worker: slot-1
- Attempt: b3e06248-1aa8-42b0-aa98-bc264c42f831
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-01T01:43:03.619Z

## 実行結果

読み取り専用レビューを完了しました。指定された3件の SHA-256 はすべて一致しました。候補は Task・依存行と Impact を索引化し、既存の admission による証拠、認可、現行 Map、Transaction 内の再検証を維持しています。一方、一意に対応付け可能な再送を安全側に拒否する経路と、順序テストの検出力不足が残ります。不正な受理は確認していません。DB テストは実行していません。

## 変更Path

- なし

## 検証

- shasum -a 256 指定の現行 storage・候補 source・候補 test: 3件とも契約で指定されたハッシュと一致。
- 候補と現行ファイルの差分、関連 admission・Impact・呼び出し元・CI 設定の静的確認: 完了。DB、ネットワーク、インストール、実装実行は禁止されているため、型検査やテストは実行していない。

## Findings

- 報告（未検証）: [P2] source evidence だけが異なる同属性 Task は一意に対応付けられていても拒否される。候補 request-plan-impact-candidate.ts:896-906 は Map、操作、状態を比較するが draft.evidence を比較しないため、両候補が残り :969 で失敗する。既存 task-plan-workflow-impact.ts:78-88 は後段で draft と proof を含む digest を検証するため、これは不正受理ではなく安全側の誤拒否。保存済み evidence の source 情報を候補絞り込みに利用できるか確認し、証拠だけが異なる2 Task の再送を実 DB で検証する。
- 報告（未検証）: [P2] 候補 request-plan-impact-candidate.ts:929-964 は依存先が未解決でも Impact で唯一になった候補を確定し、その後の候補から除く。後で依存関係が解決して不一致となった場合は :973-981 で拒否するが、別の一対一対応なら成功する場合でも再探索しない。また、Task 自身が同じ Impact を持ち、後続 Task の依存先によってのみ区別できる場合も :969 で拒否される。安全側の拒否であり、対応を保証する範囲を明示するか、上限を保った対応解決と回帰テストを検討する。
- 報告（未検証）: [P2] workflowSource がない既存 fallback は Planned Impact を参照しない。src/control-server/request/request-plan-control.ts:1934-1965 と src/control-server/persistence/task-plan-repository.ts:258-262 は source なしで graph 照合するため、今回の Impact 情報でのみ識別できる履歴 Task は引き続き拒否される。権限・証拠の検証を省いて受理する問題ではない。対象経路でこの制約を許容するかを明確にし、必要なら安全な入力と証拠を渡す設計を別途検討する。
- 報告（未検証）: [P2] 候補 test の request-plan-impact-positive-candidate.test.ts:613-618 は片方の Impact を逆順にすると両 Task の Impact 列が同じになるため、順序を無視する不具合を残しても曖昧な候補として拒否され得る。また任意の例外を受け入れる。候補を一意に選べる状態で順序だけを変更し、期待する conflict と副作用の不在を検証すると、順序検証の回帰を検出できる。
- 報告（未検証）: 観察: rowsByTask と dependenciesByTask は繰り返しの全行走査を除き、Impact は一度取得して Task・ID 別に索引化される。入力配列は supervisor-proposal-contract.ts:302 および task-plan-repository-input.ts:173 で256件に制限されるが、候補照合や依存照合は線形時間ではなく、保存済み Impact の取得件数もこの入力上限だけでは制限されない。
- 報告（未検証）: 観察: 候補照合は最終的な証拠検証を代替しない。task-plan-workflow-impact.ts:39-88 は承認済み evidence、現行 Map・世代・proof と保存済み digest を検査し、task-plan-workflow-admission.ts は Membership と Request の状態、競合、Queue、世代を同じ admission 内で再確認する。候補の変更はこの経路を削除していない。
- 報告（未検証）: 互換性と保守性: 候補自体に Schema・保存形式の変更はない。既存の決定的 Impact ID を前提とするため、異なる形式の過去データは曖昧な照合で安全側に拒否される可能性があり、対象データの存在と移行要否は未確認。storage は現行1428行から候補1487行に増えるが、今回の索引と照合は同じ再送判断に属する。分割を必須とする具体的欠陥や、今回の差分で不要になった旧経路は確認していない。
- 報告（未検証）: テスト限界: 新規ケースは実在する追加承認済み evidence、SUPERSEDED Map、2件ずつの Impact を用いる。ただし拒否ケースの snapshot は Plan・Task・Group・依存・Queue の件数に限られ、既存 Impact、Evidence、Decision の内容や rollback 全体は確認しない。CI の対象は専用 DB を使う必須 intake gate であり、今回の静的レビューを実行成功の証拠にはできない。

## Follow-up

- 候補を適用した環境で、専用 Test DB を用いて必須 intake integration gate、対象の型検査・lint を実行する。
- source evidence のみの差、依存関係による一意性、Impact 順序の単独変更について、期待する再送契約を決め、必要な実 DB 回帰テストで確認する。
- 既存永続データに決定的 initial-impact ID を持たない対象があるか、リリース・移行条件を確認する。

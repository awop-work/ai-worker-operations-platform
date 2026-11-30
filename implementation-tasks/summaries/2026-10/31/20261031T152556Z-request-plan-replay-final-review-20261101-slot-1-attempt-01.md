# request-plan-replay-final-review-20261101 実行Summary

- Task: request-plan-replay-final-review-20261101
- Worker: slot-1
- Attempt: c8be7eb0-868b-4f7f-a269-7e613e6be0bc
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-10-31T15:25:56.105Z

## 実行結果

修正前スナップショットと指定された SHA-256 の現行実装を読み取り専用で照合し、再実行時の誤った競合と、指定された保守性条件に反する新規コードを確認しました。前回 attempt aca9c5f2 の2件の指摘本文が提供されていないため、それぞれの解消確認は完了していません。

## 変更Path

- なし

## 検証

- shasum -a 256 src/control-server/request/request-plan-control.ts src/control-server/persistence/task-plan-repository.ts: 両ファイルともタスク契約の指定値と一致。テストは指示に従い未実行。
- diff -u <指定された修正前スナップショット> <現行ファイル>: サービス、repository、repository contract、storage、および指定された unit／integration test の差分を確認。

## Findings

- 報告（未検証）: [P1] 同じ属性を持つ複数 Task の ID を省略した再送が、同一グラフでも conflict になる。src/control-server/persistence/task-plan-repository.ts:274-283 では、title、goal、kind、scope が同じ永続 Task が2件あると、各候補の candidates.length が2となり、依存関係を比較する前に false を返す。入力側は同一属性の Task を禁止しておらず、ID 省略時は index から別 ID を生成するため、最初の作成は可能。再起動後または実 repository を使うローカル再送では同じ proposal が拒否される。生成済み ID を使える場合はそれを優先し、必要な場合のみ一対一の対応を決定する方式を検討し、同一属性の Task を含む再送を実 DB ケースで確認する。
- 報告（未検証）: [P2] 新規コードに独立条件の分割が未完了で、複雑な guard chain を避けるという明示条件にも抵触する。src/control-server/request/request-plan-control.ts:850-855 と src/control-server/persistence/task-plan-repository.ts:274-281 は、Task identity、属性、scope を一連の return false に分散している。特に同じ対応規則がサービスと repository に別々に存在し、ID 省略時の扱いを含めて変更時に判断がずれるリスクがある。Task の対応と属性一致という意味単位に整理し、class を導入せずに同一・変更グラフの結果を維持することを推奨する。
- 報告（未検証）: 確認できた事実: repository の実 conflict code は TASK_PLAN_REPOSITORY_VERSION_CONFLICT の alias であり、サービスはその code のみを再読込対象とする。指定された integration test は、両者が未作成を読んだ後の同一／異なるグラフの競合と行数を検証する構成だが、実行結果は未確認。Project、Request、Contract の条件は新しい graph query に含まれる。
- 報告（未検証）: 確認できた事実: restoreGeneration を伴う transaction 経路は新しい graph matcher を通らず、storage の既存再送判定を利用する。その判定は project row lock の後に Task ID と依存先を比較する。指定 integration test の競合ケースは restoreGeneration を付けずに createInitialTaskPlan を直接呼ぶため、この transaction 経路の競合を検証していない。

## Follow-up

- attempt aca9c5f2 の REQUIRED_FIX 2件の本文または参照可能な対象ファイルを提供してください。現行コードの観察だけでは、両指摘を個別に再確認したとは判断できません。
- 上記の同一属性 Task の再送を修正し、実 DB で再起動後の同一グラフ再送と変更グラフの拒否を検証してください。

# control-persistence-remaining-conditions-review-20261116 実行Summary

- Task: control-persistence-remaining-conditions-review-20261116
- Worker: slot-1
- Attempt: 93833458-ac9f-4b37-a408-201d8346b83f
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-16T14:48:16.541Z

## 実行結果

指定一覧の46件を確認し、意思決定の軸が混在する読みやすさ上の候補を5件抽出した。いずれも不具合の断定ではなく、分離する場合は既存の短絡評価と fail-closed の結果を維持する必要がある。未確認の一覧項目はない。この一覧は変更された4オペランド以上の if 条件に限定され、リポジトリ全体を対象としない。

## 変更Path

- なし

## 検証

- 指定一覧と関連する persistence ソースの読み取り: 46件を確認。指示に従いテスト、DB操作、外部接続は実行していない。

## Findings

- 報告（未検証）: [project-list-read-model.ts:252](../../[local path omitted] セッションの利用者ID、restore generation、idle／absolute expiry の整合性が混在する。左からID、generation、idle期限、absolute期限の順に OR が短絡し、最初の不一致で空リストを返す。直前にセッション読取があり、後続の current generation と membership の読取は実行されない。軸ごとにガードを分けてもこの順序と空リストを維持できる。
- 報告（未検証）: [project-settings-read-repository.ts:828](../../[local path omitted] runner ID の形式、重複、binding status の妥当性が混在する。ID検証、seen.has、statusの二値チェックの順に短絡し、失敗時は同じ例外を投げる。成功時だけ seen.add、ACTIVE の場合だけ connected.add が続く。分離時はこれらの集合更新より前に全検証を保つ。
- 報告（未検証）: [map-change-set-draft.ts:326](../../[local path omitted] 複数の識別子と apply status の型検証が同じ条件にある。mapChangeSetId、baseMapVersionId、taskId、applyStatus の順に短絡し、失敗時は同じ invariant 例外となる。後続の proposal と日時の検証、レコード作成より前に終了する。識別子と状態の検証を分けると判断の対象が明確になる。
- 報告（未検証）: [remote-cancel-target-binding-repository-storage.ts:269](../../[local path omitted] evidence の種別と source kind の許容集合が混在する。evidenceKind が INTEGRATION でなければ source kind は評価されず、一致時のみ RUNNER、SERVER、PROVIDER の順に否定比較する。失敗時は同じ mismatch 例外で、後続の evidence status と関連IDの検証へ進まない。分離する場合もこの順序と失敗結果を維持する。
- 報告（未検証）: [task-impact-workflow-mapping.ts:251](../../[local path omitted] validation evidence の project／evidence ID の整合性と evidence kind が混在する。evidence が null なら内部を評価せず、存在する場合は project ID、evidence ID、kind の順に短絡し、失敗時は invariant 例外を投げる。先行して evidence の要否と存在の整合性が検査され、成功後に task ID の解析と値の構築が続く。分離時は null ガードと例外を維持する。

## Follow-up

- なし

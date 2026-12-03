# review-artifact-cleanup-normal-states-dec02 実行Summary

- Task: review-artifact-cleanup-normal-states-dec02
- Worker: slot-1
- Attempt: e42bd729-6039-4579-84ef-31fb74866db6
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-02T10:52:28.100Z

## 実行結果

固定ソース比較の結果、旧版26d9455はProject単位の公開Repository操作として復旧を提供するが、指定された製品コードの読取範囲では周期的な呼出元を確認できなかった。旧結合試験は操作を直接呼ぶ。配布Rust版81a55d6は条件を満たす行を15秒周期で走査する。以下は通常の選択と遷移であり、機能の合否はCoordinatorが実測と合わせて判断する。

- STAGING：旧版は一覧から時刻条件なしで選択し、メタデータがあればCOMMITTED、なければPENDINGへ進み、同じ呼出しで削除を試みる。Rustはscheduled_atから1分以上経過した行を選択し、一致するメタデータがあればCOMMITTED、メタデータがなければPENDINGにして確定する。削除は後続の走査で行う。旧 recovery.ts:514、staging.ts:223、258；Rust artifact_recovery.rs:12、130、145。
- PENDING：旧版はretryAtが到来した行を選び、PENDINGに更新して削除を試み、成功または本文不存在ならCOMPLETED、削除等の失敗ならDELETE_FAILED。Rustも期限到来後、対象のfailure_reasonがNULL、COMPENSATION_DELETE_FAILED、VOLUME_DELETE_FAILEDの行を選び、メタデータがなければ削除を試み、成功ならCOMPLETED、失敗ならDELETE_FAILED。旧 recovery.ts:224、333、514；Rust artifact_recovery.rs:12、130、164。
- DELETE_FAILED：旧版はretryAt到来後にPENDINGへ更新し、同じ呼出しで削除を再試行する。Rustは期限到来かつfailure_reasonがCOMPENSATION_DELETE_FAILEDまたはVOLUME_DELETE_FAILEDの場合に選び、メタデータがなければPENDINGへ更新し、後続の走査で削除する。旧 recovery.ts:224、333、514；Rust artifact_recovery.rs:12、145。
- COMMITTED：旧一括復旧の一覧対象外。直接retryCleanupすると変更なしで返す。Rustの定期復旧の選択対象外。旧 recovery.ts:51、333；Rust artifact_recovery.rs:12。
- COMPLETED：旧一括復旧の一覧対象外。直接retryCleanupすると変更なしで返す。Rustの定期復旧の選択対象外。旧 recovery.ts:51、333；Rust artifact_recovery.rs:12。

Rustの候補はさらに現行Restore Generationと既存Projectに属し、Project削除復旧中でないことが必要。処理時にロックと条件を再確認する。メタデータが存在してもSTAGINGの記録と一致しない場合や、PENDING／DELETE_FAILEDにメタデータがある場合は更新せず戻る。Rust artifact_recovery.rs:51、72、110。サービス構成でArtifact storageがある場合、またはローカル設定で復旧を有効にした場合にワーカーが起動する。main.rs:111、178、327。

旧版ではartifact-cleanup-repository.ts:72とartifact-repository.ts:265が操作を公開し、tests/integration/awop-09-08-artifact-storage.test.ts:622、1468、1511などが直接呼ぶ。指定範囲内の同名参照には製品の周期呼出元はない。これは指定範囲外や動的な別名呼出しまで不存在と証明するものではない。

## 変更Path

- なし

## 検証

- git rev-parse 26d9455 81a55d6; git show / git grep（指定読取範囲）: 固定Commitを確認し、両版の実装、起動箇所、旧版の公開箇所と試験呼出しを静的に照合した。gitは一時キャッシュを作成できない警告を出したが、対象の読取は成功した。
- 既存のdatabase-operation-audit.mdを参照: 既存比較は通常のArtifact登録ロールバック後、Rustの再走査による削除を報告している。今回、5状態それぞれの実測、時刻境界、failure_reason別、メタデータ不一致、競合時の挙動は実行・測定していない。

## Findings

- なし

## Follow-up

- Coordinatorは既存の同一スナップショット実測とこの静的比較を合わせ、対象条件ごとの機能の合否を判断する。

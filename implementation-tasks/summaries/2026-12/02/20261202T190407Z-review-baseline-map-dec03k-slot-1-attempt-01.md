# review-baseline-map-dec03k 実行Summary

- Task: review-baseline-map-dec03k
- Worker: slot-1
- Attempt: 6c76284b-b68e-46f1-a34b-2c82937158a9
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T19:04:07.189Z

## 実行結果

固定コミットの旧版 26d9455 と Rust 版 81a55d6、および指定されたローカル比較資料を照合した。既存 Map の親・統合先の循環は旧版の確定時スナップショット読取で拒否されるが、Rust 版は複製して確定する。参照不整合と任意の codeGraph 構成には、対応する実保存結果の比較が未確定の機能単位として残る。

## 変更Path

- なし

## 検証

- git rev-parse、git show、git grep、git diff --stat、および指定比較資料の読み取り: 両固定コミットを Control Plane 内で確認。対象の旧版3ファイルと主要な既存テストは両コミット間で差分なし。テストの再実行やDBへの接続は行っていない。

## Findings

- 報告（未検証）: 【baseline-draft-map-snapshot.ts：既存 Map の検証】readCurrentRepositoryMapSnapshots は確定対象を含む全 CURRENT Repository Code Graph を読み、版・Repository の状態とコミット、canonical node の所属、重複、親・統合先・edge 端点の同一版内存在を検査する。orderedSnapshotNodes は親と統合先を合わせてたどり、欠落や循環を invariant 違反にする（src/control-server/persistence/baseline-draft-map-snapshot.ts:242、269、323、342、357）。これは新しい草案の検査とは別の、保存済みデータの確定時検査である。比較資料 docs/migrations/rust/2026-11-30-parity/baseline-map-carry-forward.tsv:2 では非循環6条件とも旧版・Rust版で200、CONFIRMED、Map版2、確定証跡1件。一方、同資料:14 の循環7条件は旧版503で SUBMITTED・Map版1・証跡0件、Rust版200で循環を含む版2を保存する。実測は別 Repository の3ノードを専用DBに用意した範囲で、循環が通常操作から生じるかは未確認（baseline-draft-handover.md:24、31）。同じ7条件の再調査は不要。参照先欠落、canonical node の所属不一致、重複 edge、および確定対象自身の既存 Map に同じ異常がある場合の Rust の応答と保存結果は、この比較からは確定できない。
- 報告（未検証）: 【baseline-draft-map-transaction.ts：新規投影と既存版の公開】applyBaselineInTransaction は対象 Repository に既存版がない場合とある場合で binding の一致条件を分けるが、その前に全既存 snapshot を検査する（src/control-server/persistence/baseline-draft-map-transaction.ts:126）。既存版を SUPERSEDED にし、別 Repository のノード・edge を次版にコピーし、確定済み Evidence も引き継ぐ（同:205、217、399）。新しい草案は親を別途整列し、欠落・循環を拒否してから新規ノードを保存する（baseline-draft-map-projection.ts:151、baseline-draft-map-transaction.ts:291）。既存テストの通常経路は confirm の戻り草案が CONFIRMED、Map Root 1、CURRENT Map 1、Evidence 1 を確認し、複数 Repository の試験は次版のノード・edge・commit・digest の一致と旧版 SUPERSEDED を確認する（tests/integration/awop-08-04-baseline-draft-persistence.test.ts:1717、2068、2205、2291）。同ファイル:3599 の実DB試験は引継ぎ Evidence の存在・generation・再実行時の件数不変も確認する。これらは通常の関係に関する証拠であり、欠落参照を Rust が拒否するか、copy_edges が端点不在の edge を除外して保存するかの実測ではない（crates/awop-control-plane/src/baseline_map_publish.rs:138）。
- 報告（未検証）: 【baseline-draft-repository-transaction.ts：草案作成・確定の境界と任意構成】createBaselineDraftInTransaction は codeGraph があり baseMapVersionId がある場合だけ、同一 Repository・同一 commit の旧版から identityKey が一致するノードの表示名と責務を草案へ引き継ぐ（src/control-server/persistence/baseline-draft-repository-transaction.ts:74）。通常の作成・編集・確定は binding 照合と構造不変を確認し、確定は同一トランザクション内で Map 公開、履歴、監査を行い、戻り値は draft と history である（同:133、175、219、246、260；baseline-draft-repository-store.ts:65）。監査ポートは型上任意だが未設定では unavailable として保存を取り消す試験がある（同 transaction.ts:267、tests/integration/awop-08-04-baseline-draft-persistence.test.ts:2926）。比較資料 baseline-edit-and-binding.tsv および baseline-draft-handover.md:39 の編集59組・binding32組は判定比較であり、任意 codeGraph の旧表示値引継ぎの実保存比較ではない。baseline-draft-storage-inputs.tsv は旧保存入口93条件の判定で、引継ぎ後のDB行の比較ではない。未確定単位は、codeGraph の有無、既存版の有無、commit 一致・不一致、identity 一致・不一致および旧値 null を組み合わせた草案・履歴の保存値と Rust 側の対応である。

## Follow-up

- 保存済み Map の参照先欠落・所属不一致について、DB制約で作成可能な条件を切り分け、確定対象自身と別 Repository それぞれの旧版・Rust版の応答、ロールバック、保存行を比較する。
- 任意 codeGraph の表示名・責務引継ぎについて、既存証拠がない条件だけを対象に草案と履歴の実保存値を比較する。

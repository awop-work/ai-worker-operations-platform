# review-baseline-storage-units-dec02 実行Summary

- Task: review-baseline-storage-units-dec02
- Worker: slot-3
- Attempt: 4e1fca71-7e71-4bff-9316-f53995c50c55
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-02T13:56:33.484Z

## 実行結果

固定版の旧実装 26d9455 と Rust 実装 81a55d6 について、草案の保存・読取・確定を利用者操作ごとに照合した。7ファイルそれぞれの根拠と未判定条件を記録した。既存比較では通常の引継ぎ、競合、監査失敗時のロールバックを確認している一方、循環Mapの引継ぎと小文字アクションに差がある。

## 変更Path

- なし

## 検証

- baseline-draft-map-binding.ts: readCurrentBinding / assertBindingMatches（旧69、219行）: 草案確定時のBinding確認は Rust baseline_draft_edit.rs:139、322 を参照。baseline-draft-handover.md の既存比較では、任意Binding IDの省略と、確定前の対象コミット変更を確認し、後者は409、草案は提出済み、Evidenceは0件だった。個々のBinding失効条件すべての同等性は未判定。
- baseline-draft-map-projection.ts: assertContentMatchesSnapshot / assertDraftStructureUnchanged / orderedProjectionNodes（旧58、109、157行）: 草案編集と確定に関係する Rust baseline_draft_content.rs:425、535、544、および baseline_map_publish.rs:402 を照合。既存の baseline-draft-handover.md では通常編集から確定後のMap・Evidenceの保存を比較済み。未判定条件は、編集で構造変更された草案を確定しようとした場合の各フィールドの扱い。
- baseline-draft-map-snapshot.ts: orderedSnapshotNodes / readCurrentRepositoryMapSnapshots（旧242、269行）: 別リポジトリの現行Mapを引き継ぐ確定について Rust baseline_map_publish.rs:34、154 と baseline-map-carry-forward.tsv の既存比較を照合。循環のない6条件は応答・版・ノード関係・Evidence数が一致。2〜3ノードの循環7条件では旧版503に対しRustは200で循環を含む次版を保存した。通常操作でこの循環が発生するかは未判定。
- baseline-draft-map-transaction.ts: applyBaselineInTransaction / carryForwardMapSnapshot（旧126、399行）: 草案確定とMap公開は Rust baseline_draft_edit.rs:348、358、375、388 と baseline_map_publish.rs:402 を参照。既存比較では監査保存失敗時に草案は提出済み、Map・Evidenceは0件で、再試行は1回だけ確定。同じ版への同時確定も成功1件・競合1件だった。Map版上限時は旧内部整合性エラーとRust版競合の差がソース上で確認されているが、公開HTTP応答は未実測。
- baseline-draft-repository-input.ts: prepareCreate / prepareMutation / prepareRead（旧224、256、288行）: 草案の作成・編集・読取の入力は Rust runner_initial_analysis_draft.rs:120、browser_baseline_draft.rs:206、baseline_draft_edit.rs:246 を参照。baseline-draft-handover.md と同TSVの既存比較では理由の指定、Binding ID省略、古い版での編集を比較済み。未判定条件は不正な保存日時や識別子を含む内部入力の全パターン。
- baseline-draft-repository-mapping.ts: toDraftRecord / toHistoryRecord（旧94、172行）: 草案と履歴の読取・表示用変換は Rust browser_baseline_draft.rs:104、165、206、230 を参照。既存比較では確定後の再読でCONFIRMED、履歴4件、Map版1、Evidence1件を確認。未判定条件は破損した保存済み履歴や日時を読み出した場合の表示・拒否の一致。
- baseline-draft-repository-transaction.ts: createBaselineDraftInTransaction / mutateBaselineDraftInTransaction（旧74、133行）: 新規草案と履歴・監査の保存は Rust runner_initial_analysis_draft.rs:120、132、140、156、178、編集・提出・確定は baseline_draft_edit.rs:246、348、375、388 を参照。既存比較では版0取得、編集で1、提出で2、確定で3、再提出・再確定は409。旧APIの小文字submit/confirmは旧版で受理されるがRustは400。タスクID付き解析からの保存は別途欠落が記録され、同等性は未判定。

## Findings

- 報告（未検証）: 主要な比較根拠は docs/migrations/rust/2026-11-30-parity/baseline-draft-handover.md、baseline-draft-handover.tsv、baseline-map-carry-forward.tsv。既存結果の利用であり、今回の再実行ではない。
- 報告（未検証）: requirements/08-maps.md:140-142 は初期解析結果をBaseline Mapへ直接反映せずDraftとして保存する要件を示す。関数の存在だけを移植完了の根拠にはしていない。
- 報告（未検証）: 観測された差: 保存済みMapに複数ノードの循環がある場合、旧版は草案確定を拒否するがRust版は循環を引き継いで公開する。通常経路でそのデータが生じるかは確認されていない。
- 報告（未検証）: 観測された差: 直接APIの小文字submit/confirmは旧版で受理され、Rust版では400となる。既存比較におけるWebクライアントは大文字を送る。
- 報告（未検証）: 既存のWeb比較は要求生成から応答解釈までで、実画面の描画・クリックは含まない。

## Follow-up

- 循環Mapが通常操作または既存データに存在し得るかを確認し、草案確定時の扱いを判断する。
- 小文字アクションの既存API利用者への互換性要否を判断する。
- 未判定の構造変更、破損済み履歴、Binding失効条件が受入対象であれば、対応する旧版・Rust版の操作比較を追加する。

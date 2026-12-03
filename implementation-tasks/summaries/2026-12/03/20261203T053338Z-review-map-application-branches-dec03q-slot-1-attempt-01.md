# review-map-application-branches-dec03q 実行Summary

- Task: review-map-application-branches-dec03q
- Worker: slot-1
- Attempt: a713c419-61dc-4b04-b38b-73beec812007
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-03T05:33:38.768Z

## 実行結果

旧26d9455の対象2ファイルにある公開関数7件と、Rust 81a55d6の読取り・更新箇所を照合した。ソース上の対応と未確認の最小ケースを整理したが、各分岐を固定比較結果で実測確認するには至っていない。

## 変更Path

- なし

## 検証

- git show / git grep で固定commitの対象ソースと利用先を読取り、既存のparity表を参照: 読取りのみ。テストやDB操作は実行していない。gitは一時キャッシュを作成できない警告を出したが、指定commitのソースは取得できた。

## Findings

- 報告（未検証）: 観測・初回Baseline: 旧 src/control-server/persistence/initial-impact-baseline.ts:63 の persistInitialImpactBaseline は baseline-draft-map-transaction.ts:371 と固定テストから呼ばれる。Project・IMPACT・CURRENT・旧Root版で候補を読み、別Restore Generation、非ACTIVE Repository、現在commit不一致を拒否する（同:77–106）。対象外Repositoryは旧版をSUPERSEDEDにしてノード・辺・確認済み証跡を次版へ引き継ぎ、対象Repositoryは新Code Graphと共有Impactノード、提案、残存辺を使って次版を作る（同:139–233）。Rustは crates/awop-control-plane/src/baseline_map_publish.rs:34–96,154–195,423–493 と baseline_impact_publish.rs:15–72 で対応する。Rustも旧Root版のIMPACTのみを選び、別世代は選択後に拒否する。提案も対象の旧Impactもない場合は対象のImpact版を作らない。
- 報告（未検証）: 観測・初回Baselineの既存比較: docs/migrations/rust/2026-11-30-parity/baseline-map-carry-forward.tsv は別Repositoryの既存Mapが非循環の6条件では両版200、循環の7条件では旧503・Rust200と記録している。ただし、この表の循環対象は既存Code Graphの保存前検査であり、Impact辺の選別そのものの比較結果ではない。initial-impact-baseline.ts:49 の selectInitialImpactEdgesToCarryForward は同:227 と tests/unit/awop-04-13-initial-impact-baseline.test.ts:91 で使われ、両端が新版に存在し、同じ始点・終点・種類の提案がない辺だけを残す。Rustは新提案を先に挿入し、baseline_map_publish.rs:138–150 で両端存在を確認して同一キーの衝突を無視する。未確認の最小ケースは、旧辺1本について両端残存／片端削除／同じ関係を再提案の3条件を比較し、新版の辺と証跡IDを観測すること。
- 報告（未検証）: 観測・保存草案の読取り: 旧 map-change-set-impact-scope.ts:71 の parsePersistedMapChangeSetDraft は map-change-approval-reader.ts:653 と map-change-set-apply-repository.ts:446 で使用され、所定フィールドだけを投影して解析する。Rustの表示側 browser_dashboard_map_approval.rs:135–163 も所定フィールドを投影する一方、適用側 map_incremental_application_proof.rs:22–53 はサーバーのsnapshotフィールドだけを除いて検証する。未確認の最小ケースは、正当な保存草案に無関係なサーバーメタデータを1項目追加し、旧・Rustの表示と適用の受否を観測すること。入力構文自体の再審査はしていない。
- 報告（未検証）: 観測・変更範囲: 旧同:95 の changeSetImpactIdentityKeys は同:227 の selectChangeSetImpactScope から使われ、ノードのADDを含む新identityとRENAME旧identityを範囲に入れる。ノードがない場合だけADD以外の辺の両端を入れる。表示側 map-change-approval-reader.ts:933 と適用側 map-change-set-apply-repository.ts:650 はTask・Map版で読んだImpactをこの範囲で絞る。Rustの表示側 browser_dashboard_map_approval.rs:233–250,373–405、適用側 map_incremental_application_proof.rs:86–127,138–162,246–254 が対応する。追加ノードは範囲に入るが、通常は既存Impactがなく、削除ノードは既存identityで選ばれる。別Map版のImpactは両版のSQLで除外され、証跡はRestore Generationでも絞られる。未確認の最小ケースは、ノードADDとDELETE、RENAMEの新旧名、辺のみのADDとDELETE、範囲外Impactと別版Impactを各1件置き、選択されたIDと更新された行を比較すること。
- 報告（未検証）: 観測・現在identity: 旧同:142 の changeSetNodeCurrentIdentity は同:190 と map-change-set-apply-repository.ts:849 で使用され、RENAMEは旧path、それ以外は現identityを返す。Rustの表示側 browser_dashboard_map_approval.rs:222–230、適用判定 map_incremental_application_proof.rs:101–111 が対応する。未確認の最小ケースは旧名と新名の両方にImpactがあるRENAMEで、選択範囲と実際に変更対象として解決されたMap Node IDを比較すること。
- 報告（未検証）: 観測・結合の厳密性: 旧同:156 の changeSetNodeImpactBindingsMatch は表示側 map-change-approval-reader.ts:962 と適用側 map-change-set-apply-repository.ts:661 で使用される。対象版の全ノードに対応する一意な正規行と、ADD以外の各提案のID・identity・operation一致を検査し、ノード提案がある場合は余分な範囲内Impactも拒否する。Rust表示側は browser_dashboard_map_approval.rs:253–291,376–416 で正規行と結合を検査する。Rust適用側は map_incremental_application_proof.rs:259–273 でidentity・operationの集合を比較し、選択済みImpactは map_incremental_application_write.rs:118 でBASELINEに更新する。旧の全対象ノードの正規行検査とRust適用側の集合比較が同じ結果になるかは未確定。最小ケースは、変更対象以外の旧版ノード1件の正規所属または種類を不整合にし、他の前提を正常に保った適用の受否と更新行を比較すること。DB制約でその状態を作れない場合は、到達不能と区別して記録する。
- 報告（未検証）: 提案: 未確認ケースは既存の固定版・専用DB比較環境で旧版とRust版に同一の保存状態を与え、HTTP結果だけでなく新版のMap Version、Node、Edge、Evidence、Task Impactの対象行を照合する。map-approval-node-reasons.tsv のRENAME・DELETE条件は承認理由の比較であり、上記のDB範囲選択の実測根拠としては代用しない。

## Follow-up

- 未確認ケースについて既存の固定テストまたは比較表に該当行があるかを引き続き特定し、存在しなければ指定の最小入力と観測を実行可能な担当へ引き継ぐ。
- 引用された要件・ADR・正式Ticketの該当箇所は今回特定できていないため、仕様上の許容差や指摘の優先度は確定していない。

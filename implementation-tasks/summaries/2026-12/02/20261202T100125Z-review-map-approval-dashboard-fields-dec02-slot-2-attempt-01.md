# review-map-approval-dashboard-fields-dec02 実行Summary

- Task: review-map-approval-dashboard-fields-dec02
- Worker: slot-2
- Attempt: 3512c34a-98d1-456a-bed5-e84334c7c358
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-02T10:01:25.861Z

## 実行結果

固定ローカル版を静的に照合した。通常の承認表示では主要な出力キーと値の構成は共通だが、Evidence の対象行に新たな差を確認した。表示可否や警告の全条件は入力データと両実装の実行経路に依存するため、静的な照合だけでは全件の同等性を断定できない。

## 変更Path

- なし

## 検証

- ローカルソースの読み取り: status・承認者: 旧 serializeMapChangeApproval は status、kind、judgmentType、humanGateId、gateVersion、currentApproverDisplayName、awaitingCurrentUser を出力する。シリアライザー自体は6種類の status を受け付けるが、本番 reader の正規化対象は OPEN／RETURNED の承認候補で、名前と現在ユーザーの判定は project-dashboard-read-model-reader.ts:319 にある。Rust は browser_dashboard_map_approval.rs:57、:166、:539 で同じキーを構成し、OPEN／RETURNED、現在の Map Version、active membership、対象者などを条件にする。旧シリアライザーは不正な非 null projection を受けると task 全体を無効化する一方、reader が候補を作れない場合は mapChangeApproval が null になる。利用側は route-serialization.ts:339、:368 と browser_dashboard.rs:223、:335、:391。
- ローカルソースの読み取り: changeSet: 両版とも mapChangeSetId、projectId、taskId、baseMapVersionId、changes を出力する。changes は NODE の operation／identityKey／path、続いて EDGE の operation／sourceIdentityKey->targetIdentityKey／relationKind を category、operation、identifier、summary として出す。空または512件超、対象不一致や必要な公開文字列の不備では承認表示を作れない。根拠は route-serialization-map-change-approval.ts:64、:181、map-change-approval-reader.ts:420、:460、Rust browser_dashboard_map_approval.rs:135、:627。両版の安全な文字列判定は別実装なので、境界文字列の完全一致は未確認。
- ローカルソースの読み取り: 照合: 両版とも matching に status、gitDiff、verificationRecord、verifiedImpact、nodeIdentity を出力し、確認済みの nodeIdentity は MATCHED、未確認は UNCONFIRMED。通常の authoritative reader が生成する3つの boolean に対しては MATCHED／MISMATCHED の対応と、整合性不一致を検出する構造が対応する。旧シリアライザー自体は各項目に UNCONFIRMED も受け付ける。根拠は route-serialization-map-change-approval.ts:135、map-change-approval-reader.ts:629、:711、map-change-approval-evaluation.ts:72、Rust browser_dashboard_map_approval.rs:512、:547、:732。関連 DB 行や複数 impact の組み合わせまで同一かは実測が必要。
- ローカルソースの読み取り: evidence・警告: 両版とも evidence の各要素に evidenceId、kind、summary、status=CONFIRMED、reasons の各要素に code、summary を出す。reasonCode は先頭理由、requiresApproval は true、actions は APPROVE／REJECT／RETURN の固定順。正常な一致時の OPEN gate は REQUIRED、照合不一致は CONSISTENCY_MISMATCH、Node の未確認状態は対応する IDENTITY／MERGE／SPLIT の理由を示す。旧側は結果の evidence 参照を state の証跡に結び付け、Rust は独自に公開行を組み立てる。根拠は route-serialization-map-change-approval.ts:86、:111、:157、map-change-approval-reader.ts:351、:495、:508、map-change-approval-evaluation-input.ts:1370、Rust browser_dashboard_map_approval.rs:515、:559、:646。
- 既存の dashboard-integration-display.tsv の読み取り: 同 TSV は統合確認表示に関する既知の実測記録であり、Map 承認 projection の全項目を実測した証拠ではない。例えば projectId／taskId の null・空値、および一部日時形式の差が既記録としてある。今回テストは再実行していない。
- 静的照合の限界: 両版に同じ DB snapshot と viewer を与え、異なる Map Version の追加 CONFIRMED evidence、複数 impact、表示名の境界文字列、gate.reason.evidence の不一致を個別に比較する実測が必要。特に Rust は gate の evidence 参照も検査するため、旧経路で別の state evidence が優先される場合の表示可否は実測で確認したい。試験の再実行、環境変更、外部接続は契約上行っていない。

## Findings

- 報告（未検証）: Evidence の出力対象に差がある。旧 production reader は同一 project・task・restore generation の CONFIRMED な VERIFIED_IMPACT／INTEGRATION 行を Map Version で絞らず state evidence に渡し、その全行を評価結果経由で公開する（src/control-server/persistence/map-change-approval-reader.ts:1028、:1052、:1113、src/control-server/analysis/map-change-approval-evaluation-input.ts:1470、:722）。Rust の public_evidence は同じ候補行を current base Map Version に一致する行だけに絞って公開する（crates/awop-control-plane/src/browser_dashboard_map_approval.rs:417、:646）。したがって、正常な承認表示に必要な現行 Version の証跡に加え、同じ task に別 Version の確認済み証跡がある場合、旧出力にはその証跡が含まれ、Rust 出力には含まれない。これは静的なコード上の差であり、固定データによる実測は行っていない。

## Follow-up

- なし

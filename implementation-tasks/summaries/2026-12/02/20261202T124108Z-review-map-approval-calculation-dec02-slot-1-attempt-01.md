# review-map-approval-calculation-dec02 実行Summary

- Task: review-map-approval-calculation-dec02
- Worker: slot-1
- Attempt: b86bc72e-9d4c-461d-97ae-dd84f38f1655
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T12:41:08.765Z

## 実行結果

固定版の旧Control Plane 26d9455 とRust 81a55d6を読み取り専用で比較した。3ファイルそれぞれの判断は次のとおり。

【evaluation】① 旧 map-change-approval-evaluation.ts:72,96 は変更セット、Map版、Remote統合、証跡、整合性、Gateを評価し、版・Remote不成立なら RECALCULATION_REQUIRED、却下済みまたは証跡なしなら REJECTED、それ以外は APPROVAL_REQUIRED または AUTO_APPLY を返す。② 呼出元 map-change-approval.ts:209 はサーバー所有の状態を再読込する。caller projection は単独で自動適用を許可せず、承認済み例外は再読込後の全理由がGateの承認理由に含まれる必要がある。③ Rustの対応は単一関数ではなく、browser_dashboard_map_approval.rs:506 以降の表示計算と map_incremental_consistency.rs:428、map_incremental_application_proof.rs:294 の適用時検査に分かれる。前者は承認画面を構築し、後者は保存済み証跡を機械的に検査する。旧の UNCONFIRMED と再計算・拒否の結果オブジェクトに直接対応するRustの公開結果は、この範囲では確認できていない。

【approver】① 旧 map-change-approval-approver.ts:81 はGate状態と現在の承認者、担当者・依頼者・管理者、決裁可否と影響フラグを受け、SELECTED または不足フィールド付き MISSING を返す。担当者が決裁できない場合は管理者必須なら管理者、それ以外は依頼者へエスカレーションする。② evaluation-input.ts:1331 は影響からフラグを作り、MISSING をエラーに変換する。候補の承認者IDと役割は map-change-approval-reader.ts:595 で既存Gateと照合される。③ Rust browser_dashboard_map_approval.rs:166 の gate_matches は記録済み役割とユーザーの適格性を照合するが、旧の選出・MISSING・エスカレーション生成と同一の計算ではない。Rust側の同等な新規選出経路の有無は未確定。

【result】① 旧 map-change-approval-result.ts:37,76,101 は再計算、拒否、承認候補を構築し、理由、対象、証跡、版、整合性、承認者などを結果に載せる。候補生成時の approvalCreated は false で、人の承認やGate保存そのものではない。② 旧 map-change-approval-reader.ts:545,595,1174 は matching と approvalCandidate を表示照合に使い、明示的な永続化関数は候補をGate repositoryに渡す。一方、調査した src 内では recalculationRequest と approvalCreated の生成後の参照は見つからず、公開値であることと製品内での消費を区別する。③ Rust map_incremental_application_proof.rs:56,294 は既存Gateがすべて APPROVED かを検査し、計算結果に応じ適用を許可またはエラーにする。Decision の changed_files 等はこの呼出元では読み取られず、承認候補を人が承認した事実とは別である。map_incremental_application.rs:78 がこの検査を適用処理から呼ぶ。

観測範囲は指定された固定版と宣言済みのローカル資料・ソースに限る。既存比較資料 map-domain-comparisons.md は補助ノード項目の判定差を記録する一方、通常のRunner入口では該当項目が拒否され、過去保存データでの発生は未確認としている。差だけをもってファイル全体の合否や実欠陥とは判定しない。Rustの承認者選出の全経路と、旧の公開結果各値について全利用経路の対応を確定できなかったため partial とする。

## 変更Path

- なし

## 検証

- git show / git grep at 26d9455 and 81a55d6: 対象実装と確認した呼出元を静的に照合。テストやDB操作は実行していない。

## Findings

- なし

## Follow-up

- Rust側のGate新規作成・承認者選出の製品経路と、旧の再計算・拒否結果を外部へ返す経路を追加で照合する。

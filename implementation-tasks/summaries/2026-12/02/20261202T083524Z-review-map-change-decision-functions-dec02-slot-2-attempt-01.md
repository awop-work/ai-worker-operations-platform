# review-map-change-decision-functions-dec02 実行Summary

- Task: review-map-change-decision-functions-dec02
- Worker: slot-2
- Attempt: 64638094-2be1-4a9c-b86a-1681cbe9dee5
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-02T08:35:24.559Z

## 実行結果

固定版の旧 Control Plane 26d9455 と Rust 81a55d6、指定された比較記録を照合した。対象6関数の到達経路と結果生成を確認したが、既存の52行は別の増分整合性判定の比較であり、承認評価・承認者選定・結果全体の同値性を証明するものではない。未証明箇所と必要な比較操作を記録した。

## 変更Path

- なし

## 検証

- 固定版の git show / git grep と指定比較記録の読み取り: 旧版 26d9455 と Rust 版 81a55d6 の commit がローカルに存在することを確認。実行済み試験は再実行せず、外部接続も行っていない。
- map-decision-comparisons.tsv と source-behavior-index.tsv の照合: 52条件のうち48条件は判定・付加情報が一致し、別プロジェクトの4条件は旧 REJECT、Rust APPROVAL_CANDIDATE と記録済み。この表は incremental-consistency の比較であり、今回の3ファイルの承認結果や承認者を直接比較していない。既出の差として扱う。
- 対象3ファイルの export と固定版の src / tests の参照検索: 関数 export は評価2、承認者選定1、結果生成3。評価ファイルはさらに contract の定数18件と型14件を再公開し、承認者ファイルは型3件を公開する。定数・型は実行可能な追加の判定経路ではない。旧 caller projection の直接参照は固定版の試験にあり、製品側の直接呼出は確認できなかった。
- 旧製品の dashboard reader と Rust dashboard / incremental application の静的追跡: 旧 dashboard は project-dashboard-read-model-reader.ts:322 → map-change-approval-reader.ts:1140 → map-change-approval.ts:209 → authoritative evaluator に到達する。Rust dashboard は browser_dashboard.rs:335 → browser_dashboard_map_approval.rs:512-550 で既存 Gate の表示を生成する。Rust map_incremental_application.rs:62-93 は proof を確認して保存する公開関数だが、固定版 src 内でその呼出元は確認できず、通常運転からの到達を断定できない。

## Findings

- なし

## Follow-up

- evaluateMapChangeApproval: 旧 evaluation.ts:207 は caller projection を評価し、正常に見える投影でも整合性未確認の理由を補って自動適用を許可しない。旧試験からの参照は確認したが、対応する Rust 製品出力および直接比較行は未確認。必要なら同じ投影を旧関数と、対応が確認できた Rust 製品入口へ渡して結果を比較する。
- evaluateReloadedMapChangeApprovalState: 旧 evaluation.ts:218 はサーバー再読込状態を評価し、版・リモート不一致なら再計算、拒否済み Gate または証拠なしなら拒否、未承認の理由や OPEN / RETURNED なら承認候補、それ以外なら AUTO_APPLY を返す。旧 dashboard への到達は確認できる。Rust dashboard は既存 Gate の表示を作り、Rust の適用 proof は保存済み状態を検査するが、同一状態の結果比較は既存表にない。版、リモート、証拠、matching、Gate 状態と承認理由を揃えて両製品出力を比較する必要がある。
- selectMapChangeApprovalApprover: 旧 evaluation-input.ts:1314-1366、1552-1558 を経て承認候補生成時に呼ばれる。担当者が判断できない場合は要求者または管理者へエスカレーションし、必要 ID がなければ欠落を返す。Rust dashboard は保存済み承認者のロールやエスカレーションを検査・表示するが、同じ選定結果を生成する経路と比較行は未確認。担当者の可否、要求者・管理者の要否、既存 Gate と ID 欠落の組合せで製品出力を比較する必要がある。
- createMapChangeApprovalRecalculation: 旧 evaluation.ts:103-124 から到達し、再計算理由、再試行可否、最新または期待版を起点とする要求を生成する。Rust application の版・証拠検査は確認できるが、同じ結果形状や理由を比較した行はない。同じ旧・新の保存状態で外部に返る結果を比較する必要がある。
- createMapChangeApprovalRejection: 旧 evaluation.ts:129-139 から到達し、拒否済み Gate または証拠なしについて拒否理由と再試行不可の結果を生成する。Rust 側の対応する製品応答と比較行は未確認。両条件を同じ保存状態で各製品入口に与え、応答と副作用を比較する必要がある。
- createMapChangeApprovalCandidate: 旧 evaluation.ts:156-176 から選定済み承認者、理由、証拠、版、リモート統合、matching を含む候補を生成する。旧 dashboard reader に到達し、別途 map-change-approval-reader.ts:1174-1198 に候補保存用の公開関数があるが、その呼出元は固定版 src 内で確認できなかった。Rust dashboard の既存 Gate 表示と候補作成・保存は区別し、同一状態で理由の順序、承認者、エスカレーション、証拠と保存副作用を比較する必要がある。

# migration-source-verdict-035 実行Summary

- Task: migration-source-verdict-035
- Worker: slot-3
- Attempt: 50d4bcee-cb2f-4548-ad36-46d6bfff0f33
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:55:11.313Z

## 実行結果

固定版 26d9455 と 81a55d6 のソースを部分照合した。Rust 側には初期計画時の競合判定と仕様競合ゲート作成がある一方、旧版の全分岐、失敗時の副作用、通常起動までの接続を照合し切れていないため、全15件を保留とした。ファイル変更や外部接続は行っていない。

## 変更Path

- なし

## 検証

- git show 26d9455:<対象ファイル>、git show 81a55d6:<対象ファイル>、git grep 81a55d6: 固定版の主要関数と一部の呼出元を確認。全分岐と副作用の照合は未完了。テストは実行していない。

## Findings

- 報告（未検証）: 1 | 保留 | 旧:src/control-server/conflict/conflict-input.ts:781 | 配布:crates/awop-control-plane/src/conflict_snapshot_hash.rs:30、crates/awop-control-plane/src/request_initial_plan_conflict.rs:38 | 旧版は入力の検証と正規化、ハッシュ生成を提供する。Rust は読み取った入力をハッシュ化するが、不正フィールド、参照整合性、旧データの検証差には個別比較が必要。
- 報告（未検証）: 2 | 保留 | 旧:src/control-server/conflict/conflict-physical-overlap.ts:369 | 配布:crates/awop-control-plane/src/conflict_physical.rs:266、crates/awop-control-plane/src/request_initial_plan_conflict.rs:53 | Rust は初期計画で物理重複を評価し、peer が NO_CONFLICT 以外ならエラーにする。旧版のパス正規化、未知スコープ、証拠と全分岐の一致、および通常起動への経路全体は未確認。
- 報告（未検証）: 3 | 保留 | 旧:src/control-server/conflict/conflict-review-contract.ts:362 | 配布:crates/awop-control-plane/src の ConflictReview 関連を探索 | 旧版は Review 入力、結果、入力との対応を検証する。Rust の対応する入力・結果契約と実行時検証の証拠が必要。
- 報告（未検証）: 4 | 保留 | 旧:src/control-server/conflict/conflict-review-runner-recovery.ts:315 | 配布:crates/awop-control-plane/src の runner、recovery、conflict 関連を探索 | 旧版は Runner 選択、オフライン回復、再接続への結合と結果の適用可能性を扱う。Rust で各分岐が実行経路に接続されるか、古い結果の副作用を含めた証拠が必要。
- 報告（未検証）: 5 | 保留 | 旧:src/control-server/conflict/conflict-review-trigger.ts:100 | 配布:crates/awop-control-plane/src/request_initial_plan_conflict.rs:50 | 旧版は物理・意味判定などから Review 要否を決める。Rust の初期計画では不明または競合をエラーにするが、Review の起動・保留に対応する他経路と失敗時の状態変更は未確認。
- 報告（未検証）: 6 | 保留 | 旧:src/control-server/conflict/conflict-semantic-impact.ts:476 | 配布:crates/awop-control-plane/src/conflict_semantic.rs:224、crates/awop-control-plane/src/request_initial_plan_conflict.rs:54 | Rust は自己および peer の意味影響を評価し、不明や NO_CONFLICT 以外を拒否する。依存、証拠、未知理由など旧版の個別分岐と結果の一致は未確認。
- 報告（未検証）: 7 | 保留 | 旧:src/control-server/conflict/conflict-snapshot.ts:247 | 配布:crates/awop-control-plane/src/receipt_conflict_snapshot.rs:140、crates/awop-control-plane/src/request_initial_plan_conflict.rs:38 | 旧版はスナップショットの読取と比較を行う。Rust に現在状態の読取と初期計画時の入力読取はあるが、旧版の対象データ、比較項目、トランザクション境界の完全な対応は未確認。
- 報告（未検証）: 8 | 保留 | 旧:src/control-server/conflict/specification-conflict-decision.ts:459 | 配布:crates/awop-control-plane/src/request_specification_intent_question.rs:38、crates/awop-control-plane/src/request_specification_conflict_gate.rs:10 | 旧版は仕様変更、独立した競合、意図不明を分岐する。Rust に質問処理とゲート作成はあるが、各判定、stale 検出、エスカレーションの対応は未確認。
- 報告（未検証）: 9 | 保留 | 旧:src/control-server/conflict/specification-conflict-production-adapters.ts:171 | 配布:crates/awop-control-plane/src/request_specification_conflict_gate.rs:10 | 旧版は再承認、Task Review、管理者へのエスカレーション、質問の各ポートを構成する。Rust のゲート作成は Task と承認者を確認するが、各操作の永続化と失敗時の副作用を比較する必要がある。
- 報告（未検証）: 10 | 保留 | 旧:src/control-server/conflict/uncertainty-routing-contract.ts:325 | 配布:crates/awop-control-plane/src の uncertainty、conflict、supervisor 関連を探索 | 旧版は不確実性ルーティングと Supervisor Proposal を解析する。Rust の対応契約、不正入力の拒否、参照の結合検証について証拠が必要。
- 報告（未検証）: 11 | 保留 | 旧:src/control-server/conflict/uncertainty-routing.ts:80 | 配布:crates/awop-control-plane/src の uncertainty、conflict 関連を探索 | 旧版は不確実性の種類から副作用なしにルートを選び、未知の種類を拒否する。Rust の種類ごとのルートと Implementation の開始・再開制約の証拠が必要。
- 報告（未検証）: 12 | 保留 | 旧:src/control-server/gate/specification-conflict-gate-repository.ts:631 | 配布:crates/awop-control-plane/src/request_specification_conflict_gate.rs:23 | Rust は対象 Task と既存ゲートをロックし、曖昧な対象や不整合を拒否してゲートを挿入する。旧 Repository の解決、管理者処理、競合時の全 Mutation と監査の照合が必要。
- 報告（未検証）: 13 | 保留 | 旧:src/control-server/gate/specification-conflict-gate.ts:23 | 配布:crates/awop-control-plane/src/request_specification_conflict_gate.rs:93 | Rust はゲート理由を構築し、要求者または管理者の判断先を設定する。旧ゲートの全フィールド、承認者整合性、後続の解決処理との対応は未確認。
- 報告（未検証）: 14 | 保留 | 旧:src/control-server/persistence/conflict-decision-repository.ts:350 | 配布:crates/awop-control-plane/src/request_initial_plan_conflict.rs:80、crates/awop-control-plane/src/receipt_conflict_snapshot.rs:232 | Rust は初期計画の最終スナップショットから判定を保存し、receipt 側で現在状態を読む。旧 Repository の参照整合性、project scope、restore generation、既存データ読取と失敗時の取扱いは未確認。
- 報告（未検証）: 15 | 保留 | 旧:src/control-server/persistence/worker-task-proposal-reservation-reconciliation-domain.ts:240 | 配布:crates/awop-control-plane/src/claim_reservation.rs:170、crates/awop-control-plane/src の reservation、reconcile 関連を探索 | 旧版は予約行を検証し、サーバー観測から確定・解放などを判定する。Rust の claim reservation 保存は確認したが、提案予約の照合、handoff 不明・identity mismatch・release の処理との対応は未確認。

## Follow-up

- 各保留分岐について旧版と Rust の関数本体、呼出元、DB Mutation、失敗時の副作用を固定 SHA で引き続き照合する。
- 通常起動への接続と、試験またはライブラリだけの実装かどうかを各経路で確認する。
